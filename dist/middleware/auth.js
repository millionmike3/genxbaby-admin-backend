"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = requireAdmin;
const jose_1 = require("jose");
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_ISSUER = process.env.JWT_ISSUER || "genxbaby-auth";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "genxbaby-frontend";
const ALLOWED_ROLES = new Set(["ADMIN", "OWNER"]);
async function requireAdmin(req, res, next) {
    try {
        if (!JWT_SECRET || JWT_SECRET.length < 32) {
            console.error("ADMIN AUTH ERROR: JWT_SECRET is missing or invalid");
            return res.status(503).json({ error: "Authentication service misconfigured" });
        }
        const authorization = req.headers.authorization;
        const bearerToken = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
        const cookieToken = req.headers.cookie
            ?.split(";")
            .map((cookie) => cookie.trim())
            .find((cookie) => cookie.startsWith("auth_token="))
            ?.slice("auth_token=".length);
        const token = bearerToken || cookieToken;
        if (!token) {
            return res.status(401).json({ error: "Access token required" });
        }
        const verified = await (0, jose_1.jwtVerify)(token, new TextEncoder().encode(JWT_SECRET), {
            algorithms: ["HS256"],
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE
        });
        const payload = verified.payload;
        const userId = Number(payload.sub);
        const role = typeof payload.role === "string" ? payload.role.toUpperCase() : "";
        if (payload.typ !== "access" ||
            !Number.isSafeInteger(userId) ||
            userId <= 0 ||
            !ALLOWED_ROLES.has(role)) {
            return res.status(403).json({ error: "Forbidden" });
        }
        req.adminId = userId;
        req.adminRole = role;
        return next();
    }
    catch (error) {
        console.error("ADMIN AUTH ERROR:", error instanceof Error ? error.message : "Token verification failed");
        return res.status(401).json({ error: "Invalid or expired access token" });
    }
}
