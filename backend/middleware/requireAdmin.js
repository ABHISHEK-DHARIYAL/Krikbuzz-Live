// Allows the request through only for users with the "admin" role.
// Used after auth.js on admin-only routes such as live scoring.

export function requireAdmin(req, res, next) {
  // req.user comes from a verified token, never from the request body
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}
