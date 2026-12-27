// Validates signup and login input and returns { token, user }.
// Used by auth.routes.js as the request handlers.
import { loginUser, registerUser } from "./auth.service.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const badRequest = (res, error) => res.status(400).json({ error });

// Non-strings become "", which also blocks query objects like { $ne: null }
const text = (value) => (typeof value === "string" ? value : "");

export async function signup(req, res) {
  // Only these three fields are read; any "role" sent is ignored
  const body = req.body ?? {};
  const email = text(body.email).trim().toLowerCase();
  const name = text(body.name).trim();
  const password = text(body.password);

  if (!EMAIL_PATTERN.test(email)) return badRequest(res, "Valid email required");
  if (!name || name.length > 40) {
    return badRequest(res, "Name must be 1-40 characters");
  }
  // bcrypt silently ignores everything past 72 bytes
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return badRequest(res, "Password must be 8-72 characters");
  }

  res.status(201).json(await registerUser({ email, password, name }));
}

export async function login(req, res) {
  const body = req.body ?? {};
  const email = text(body.email).trim().toLowerCase();
  const password = text(body.password);

  if (!email || !password) {
    return badRequest(res, "Email and password required");
  }

  // Express 5 forwards rejected promises to errorHandler
  res.json(await loginUser({ email, password }));
}
