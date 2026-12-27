// Fetch wrapper that adds the token and returns status with JSON.
// Used by every file in src/api.
import { storage } from "../utils/storage.js";

export async function request(path, { method = "GET", body } = {}) {
  const token = storage.get("token");
  try {
    const res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, status: 0, data: { error: "Network unavailable" } };
  }
}
