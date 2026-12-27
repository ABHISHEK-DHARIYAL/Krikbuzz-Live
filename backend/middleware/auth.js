// Verifies the Bearer JWT and attaches the signed-in user to req.user.
// Used in front of every route that requires a logged-in user.
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const unauthorized = (res) =>
  res.status(401).json({ error: "Missing or invalid token" });

export function auth(req, res, next) {
  // Expected header: "Authorization: Bearer <token>"
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return unauthorized(res);

  try {
    // Pin the algorithm so the token cannot choose its own
    const { sub, email, name, role } = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });
    if (!sub || !role) return unauthorized(res);

    req.user = { id: sub, email, name, role };
    next();
  } catch {
    unauthorized(res); // bad signature, malformed or expired
  }
}
