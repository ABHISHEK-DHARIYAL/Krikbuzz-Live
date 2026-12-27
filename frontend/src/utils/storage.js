// localStorage wrapper that never throws.
// Used for the cached scorecard, and later the login token.
export const storage = {
  get(key, fallback = null) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback; // blocked storage or bad JSON
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // full or blocked: the app works without the cache
    }
  },
};
