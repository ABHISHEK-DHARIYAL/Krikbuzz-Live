// Calls for match data.
// Used by useMatchState.js.
import { request } from "./client.js";

export const getMatches = () => request("/api/matches");
