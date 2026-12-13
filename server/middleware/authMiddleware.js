const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");
    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Authentication required" });
    }

    try {
        if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (!Number.isInteger(payload.userId) || payload.userId <= 0) throw new Error("Invalid token subject");
        req.user = { id: payload.userId };
        return next();
    } catch {
        return res.status(401).json({ message: "Your session is invalid or has expired. Please sign in again." });
    }
}

module.exports = { requireAuth };
