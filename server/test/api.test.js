const { beforeAll, beforeEach, afterAll } = require("@jest/globals");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const request = require("supertest");
const pool = require("../config/db");
const { todayInAppTimeZone, SLOTS } = require("../utils/readingValidation");
const { reportDates } = require("../controllers/reportsController");

process.env.JWT_SECRET = "test-only-secret-not-for-real-users-123456789";
const { app } = require("../server");

let users;
let readings;
let nextUserId;
let nextReadingId;
const originalQuery = pool.query;
const originalConnect = pool.connect;

function sqlText(sql) { return sql.replace(/\s+/g, " ").trim().toUpperCase(); }
function dbError(code) { const error = new Error("mock database error"); error.code = code; return error; }

async function fakeQuery(sql, params = []) {
  const text = sqlText(sql);
  if (text === "SELECT NOW()") return { rows: [{ now: new Date() }] };
  if (text.includes("FROM USERS WHERE LOWER(EMAIL)")) return { rows: users.filter((user) => user.email.toLowerCase() === params[0].toLowerCase()).map((user) => ({ ...user })) };
  if (text.startsWith("INSERT INTO USERS")) {
    if (users.some((user) => user.email === params[1])) throw dbError("23505");
    const user = { id: nextUserId++, name: params[0], email: params[1], password_hash: params[2] };
    users.push(user);
    return { rows: [{ id: user.id, name: user.name, email: user.email }] };
  }
  if (text.startsWith("SELECT ID, USER_ID, READING_DATE::TEXT AS READING_DATE, SLOT, VALUE, CREATED_AT, COUNT(*) OVER()")) {
    const rows = readings.filter((row) => row.user_id === params[0] && row.reading_date >= params[1] && row.reading_date <= params[2]).sort((a, b) => b.reading_date.localeCompare(a.reading_date));
    const values = rows.map((row) => row.value);
    return { rows: rows.map((row) => ({ ...row, total: rows.length, highest: Math.max(...values), lowest: Math.min(...values), average: (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) })) };
  }
  if (text.startsWith("SELECT ID, USER_ID, READING_DATE::TEXT AS READING_DATE, SLOT, VALUE, CREATED_AT FROM READINGS WHERE USER_ID = $1 ORDER")) return { rows: readings.filter((row) => row.user_id === params[0]).sort((a, b) => b.reading_date.localeCompare(a.reading_date)).map((row) => ({ ...row })) };
  if (text.startsWith("DELETE FROM READINGS")) {
    const index = readings.findIndex((row) => row.id === params[0] && row.user_id === params[1]);
    if (index < 0) return { rows: [] };
    return { rows: [{ id: readings.splice(index, 1)[0].id }] };
  }
  throw new Error("Unmocked direct SQL in API test: " + text.slice(0, 100));
}

async function fakeClientQuery(sql, params = []) {
  const text = sqlText(sql);
  if (["BEGIN", "COMMIT", "ROLLBACK"].includes(text)) return { rows: [] };
  if (text.startsWith("SELECT PG_ADVISORY_XACT_LOCK")) return { rows: [{ pg_advisory_xact_lock: null }] };
  if (text.startsWith("SELECT ID FROM USERS WHERE LOWER(EMAIL) = $1")) return { rows: users.filter((user) => user.email.toLowerCase() === params[0]).map(({ id }) => ({ id })) };
  if (text.startsWith("INSERT INTO USERS")) {
    if (users.some((user) => user.email.toLowerCase() === params[1].toLowerCase())) throw dbError("23505");
    const user = { id: nextUserId++, name: params[0], email: params[1], password_hash: params[2] };
    users.push(user);
    return { rows: [{ id: user.id, name: user.name, email: user.email }] };
  }
  if (text.startsWith("SELECT COUNT(*)::INT AS TOTAL FROM READINGS")) {
    const matches = readings.filter((row) => row.user_id === params[0] && row.reading_date === params[1] && (!text.includes("ID <> $3") || row.id !== params[2]));
    return { rows: [{ total: matches.length }] };
  }
  if (text.startsWith("SELECT ID FROM READINGS WHERE ID = $1 AND USER_ID = $2 FOR UPDATE")) return { rows: readings.filter((row) => row.id === params[0] && row.user_id === params[1]).map(({ id }) => ({ id })) };
  if (text.startsWith("SELECT ID FROM READINGS WHERE USER_ID = $1 AND READING_DATE = $2 AND SLOT = $3 AND ID <> $4")) return { rows: readings.filter((row) => row.user_id === params[0] && row.reading_date === params[1] && row.slot === params[2] && row.id !== params[3]).map(({ id }) => ({ id })) };
  if (text.startsWith("SELECT ID FROM READINGS WHERE USER_ID = $1 AND READING_DATE = $2 AND SLOT = $3")) return { rows: readings.filter((row) => row.user_id === params[0] && row.reading_date === params[1] && row.slot === params[2]).map(({ id }) => ({ id })) };
  if (text.startsWith("INSERT INTO READINGS")) {
    if (readings.some((row) => row.user_id === params[0] && row.reading_date === params[1] && row.slot === params[2])) throw dbError("23505");
    const row = { id: nextReadingId++, user_id: params[0], reading_date: params[1], slot: params[2], value: params[3], created_at: new Date().toISOString() };
    readings.push(row);
    return { rows: [{ ...row }] };
  }
  if (text.startsWith("UPDATE READINGS SET")) {
    const row = readings.find((item) => item.id === params[3] && item.user_id === params[4]);
    if (!row) return { rows: [] };
    if (readings.some((item) => item.id !== row.id && item.user_id === params[4] && item.reading_date === params[0] && item.slot === params[1])) throw dbError("23505");
    Object.assign(row, { reading_date: params[0], slot: params[1], value: params[2] });
    return { rows: [{ ...row }] };
  }
  throw new Error("Unmocked client SQL in API test: " + text.slice(0, 100));
}

async function json(path, { method = "GET", body, token } = {}) {
  let call = request(app)[method.toLowerCase()](path);
  if (token) call = call.set("Authorization", `Bearer ${token}`);
  if (body) call = call.send(body);
  const response = await call;
  return { status: response.status, body: response.body };
}

async function loginToken(email = "reader@example.test", password = "GoodPassword123") {
  const response = await json("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(response.status, 200);
  return response.body.token;
}

function dateOffset(days) {
  const [year, month, day] = todayInAppTimeZone().split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

beforeAll(async () => {
  const passwordHash = await bcrypt.hash("GoodPassword123", 4);
  process.env.JWT_SECRET = "test-only-secret-not-for-real-users-123456789";
  users = [{ id: 1, name: "Test Reader", email: "reader@example.test", password_hash: passwordHash }];
  pool.query = fakeQuery;
  pool.connect = async () => ({ query: fakeClientQuery, release() {} });
});

beforeEach(() => {
  users = [{ id: 1, name: "Test Reader", email: "reader@example.test", password_hash: bcrypt.hashSync("GoodPassword123", 4) }];
  readings = [];
  nextUserId = 2;
  nextReadingId = 1;
});

afterAll(() => {
  pool.query = originalQuery;
  pool.connect = originalConnect;
});

const validReading = (slot = SLOTS[0], value = 110, date = todayInAppTimeZone()) => ({ reading_date: date, slot, value });

test("1. registration succeeds, hashes password, and omits password hash", async () => {
  const result = await json("/api/auth/register", { method: "POST", body: { name: "New Reader", email: "new@example.test", password: "password123" } });
  assert.equal(result.status, 201);
  assert.ok(result.body.token);
  assert.equal(result.body.user.email, "new@example.test");
  assert.equal("password_hash" in result.body.user, false);
  assert.notEqual(users.find((user) => user.email === "new@example.test").password_hash, "password123");
});

test("2. duplicate email registration is rejected", async () => {
  const result = await json("/api/auth/register", { method: "POST", body: { name: "Again", email: "READER@example.test", password: "password123" } });
  assert.equal(result.status, 409);
});

test("3. login succeeds", async () => {
  assert.ok(await loginToken());
});

test("4. invalid login credentials fail", async () => {
  const invalid = await json("/api/auth/login", { method: "POST", body: { email: "reader@example.test", password: "wrong-password" } });
  assert.equal(invalid.status, 401);
  assert.equal("password_hash" in invalid.body, false);
});

test("5. protected readings reject requests without a token", async () => {
  assert.equal((await json("/api/readings")).status, 401);
  assert.equal((await json("/api/readings", { token: "not-a-jwt" })).status, 401);
});

test("6. reading creation succeeds with authenticated ownership", async () => {
  const result = await json("/api/readings", { method: "POST", token: await loginToken(), body: validReading() });
  assert.equal(result.status, 201);
  assert.equal(result.body.user_id, 1);
});

test("7. missing glucose value gets the required validation error", async () => {
  const result = await json("/api/readings", { method: "POST", token: await loginToken(), body: { reading_date: todayInAppTimeZone(), slot: SLOTS[0] } });
  assert.equal(result.status, 400);
  assert.equal(result.body.message, "Please enter a glucose value.");
});

test("8. values below 40 are rejected", async () => {
  const result = await json("/api/readings", { method: "POST", token: await loginToken(), body: validReading(SLOTS[0], 39) });
  assert.equal(result.status, 400);
  assert.equal(result.body.message, "Value must be between 40 and 600 mg/dl.");
});

test("9. values above 600 are rejected", async () => {
  const result = await json("/api/readings", { method: "POST", token: await loginToken(), body: validReading(SLOTS[0], 601) });
  assert.equal(result.status, 400);
});

test("10. duplicate slot on the same day is rejected", async () => {
  const token = await loginToken();
  assert.equal((await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[2]) })).status, 201);
  const result = await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[2]) });
  assert.equal(result.status, 409);
  assert.equal(result.body.message, "You already have an After lunch reading for this date.");
});

test("11. maximum four readings per day is enforced", async () => {
  const token = await loginToken();
  for (const slot of SLOTS) assert.equal((await json("/api/readings", { method: "POST", token, body: validReading(slot) })).status, 201);
  const result = await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0]) });
  assert.equal(result.status, 400);
  assert.equal(result.body.message, "You can add only 4 readings per day.");
});

test("concurrent requests cannot create duplicate slots or exceed the four-slot daily limit", async () => {
  const token = await loginToken();
  const results = await Promise.all(SLOTS.map((slot) => json("/api/readings", { method: "POST", token, body: validReading(slot) })));
  assert.equal(results.filter((result) => result.status === 201).length, 4);
  const duplicateRace = await Promise.all([
    json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 120, dateOffset(-1)) }),
    json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 121, dateOffset(-1)) }),
  ]);
  assert.deepEqual(duplicateRace.map((result) => result.status).sort(), [201, 409]);
});

test("12. future reading dates are rejected", async () => {
  const result = await json("/api/readings", { method: "POST", token: await loginToken(), body: validReading(SLOTS[0], 110, dateOffset(1)) });
  assert.equal(result.status, 400);
  assert.equal(result.body.message, "Date cannot be in the future.");
});

test("invalid calendar dates and slots are rejected", async () => {
  const token = await loginToken();
  const invalidDate = await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 100, "2026-02-30") });
  assert.equal(invalidDate.status, 400);
  const invalidSlot = await json("/api/readings", { method: "POST", token, body: validReading("before_breakfast") });
  assert.equal(invalidSlot.status, 400);
});

test("13. valid existing reading updates without counting itself", async () => {
  const token = await loginToken();
  const created = await json("/api/readings", { method: "POST", token, body: validReading() });
  const updated = await json(`/api/readings/${created.body.id}`, { method: "PUT", token, body: validReading(SLOTS[0], 123) });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.value, 123);
});

test("14. reading deletion succeeds", async () => {
  const token = await loginToken();
  const created = await json("/api/readings", { method: "POST", token, body: validReading() });
  assert.equal((await json(`/api/readings/${created.body.id}`, { method: "DELETE", token })).status, 200);
});

test("15. another account cannot see or update a user's reading", async () => {
  const readerToken = await loginToken();
  const created = await json("/api/readings", { method: "POST", token: readerToken, body: validReading() });
  const other = await json("/api/auth/register", { method: "POST", body: { name: "Other", email: "other@example.test", password: "password123" } });
  const otherReadings = await json("/api/readings", { token: other.body.token });
  assert.equal(otherReadings.body.length, 0);
  const update = await json(`/api/readings/${created.body.id}`, { method: "PUT", token: other.body.token, body: validReading(SLOTS[0], 150) });
  assert.equal(update.status, 404);
});

test("16. daily report returns correct statistics", async () => {
  const token = await loginToken();
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 100) });
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[1], 201) });
  const report = await json(`/api/reports/daily?date=${todayInAppTimeZone()}`, { token });
  assert.deepEqual(report.body.statistics, { highest: 201, lowest: 100, average: 150.5, total: 2 });
  assert.equal(report.body.readings.length, 2);
});

test("17. month-to-date report uses first of selected month through selected date", async () => {
  const token = await loginToken();
  const [year, month] = todayInAppTimeZone().split("-").map(Number);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 100, start) });
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[1], 200) });
  const report = await json(`/api/reports/month-to-date?date=${todayInAppTimeZone()}`, { token });
  assert.equal(report.body.range.startDate, start);
  assert.equal(report.body.range.endDate, todayInAppTimeZone());
  assert.equal(report.body.statistics.total, 2);
});

test("18. previous monthly report endpoint handles year boundaries and month length", async () => {
  assert.deepEqual(reportDates("previous-month", "2026-01-15"), { startDate: "2025-12-01", endDate: "2025-12-31" });
  assert.deepEqual(reportDates("previous-month", "2026-03-31"), { startDate: "2026-02-01", endDate: "2026-02-28" });
  const token = await loginToken();
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[0], 90, "2025-12-01") });
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[1], 210, "2025-12-31") });
  await json("/api/readings", { method: "POST", token, body: validReading(SLOTS[2], 600, "2026-01-01") });
  const report = await json("/api/reports/previous-month?date=2026-01-15", { token });
  assert.deepEqual(report.body.range, { startDate: "2025-12-01", endDate: "2025-12-31" });
  assert.equal(report.body.statistics.total, 2);
  assert.equal(report.body.statistics.average, 150);
});

test("19. empty report is explicit and has no misleading statistics", async () => {
  const report = await json(`/api/reports/daily?date=${todayInAppTimeZone()}`, { token: await loginToken() });
  assert.equal(report.body.empty, true);
  assert.equal(report.body.statistics, null);
  assert.deepEqual(report.body.readings, []);
});
