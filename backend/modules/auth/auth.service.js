// Hashes passwords, creates fan accounts and signs login tokens.
// Used by auth.controller.js and the demo seed.
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { User } from "../../models/User.js";

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

export const hashPassword = (password) => bcrypt.hash(password, 10);

// Compared against when the email is unknown, to even out response time
const dummyHash = bcrypt.hashSync("no-such-user", 10);

const signToken = ({ id, email, name, role }) =>
  jwt.sign({ email, name, role }, env.jwtSecret, {
    subject: id,
    expiresIn: "7d",
  });

// Build the response from safe fields only
function toSession(doc) {
  const user = { id: doc.id, email: doc.email, name: doc.name, role: doc.role };
  return { token: signToken(user), user };
}

export async function registerUser({ email, password, name }) {
  const passwordHash = await hashPassword(password);
  try {
    // Fields are listed one by one; role is always "fan"
    const doc = await User.create({ email, name, passwordHash, role: "fan" });
    return toSession(doc);
  } catch (error) {
    if (error.code === 11000) throw httpError(409, "Email already registered");
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const doc = await User.findOne({ email }).select("+passwordHash");
  const matches = await bcrypt.compare(password, doc?.passwordHash ?? dummyHash);

  // Same message for both cases, so emails cannot be probed here
  if (!doc || !matches) throw httpError(401, "Invalid email or password");
  return toSession(doc);
}
