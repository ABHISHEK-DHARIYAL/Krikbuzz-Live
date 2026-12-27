// Holds the current innings: merges live events and caches them.
// Used by App.jsx.
import { useCallback, useEffect, useRef, useState } from "react";
import { getMatches } from "../api/matchApi.js";
import { storage } from "../utils/storage.js";
import { useMatchSocket } from "./useMatchSocket.js";

function merge(balls, m) {
  if (m.type === "commentary") {
    return balls.map((b) => (b.seq === m.seq ? { ...b, commentary: m.commentary } : b));
  }
  const last = balls.at(-1);
  if (last && m.seq <= last.seq) return balls; // duplicate
  // A new innings starts a fresh list
  return last && last.innings !== m.innings ? [m] : [...balls, m];
}

export function useMatchState(matchId) {
  const [balls, setBalls] = useState(() => storage.get("balls", []));
  const [match, setMatch] = useState(() => storage.get("match"));
  const sinceRef = useRef(balls.at(-1)?.seq ?? 0);

  const refresh = useCallback(async () => {
    const { ok, data } = await getMatches();
    const found = ok && data.matches.find((m) => m.matchId === matchId);
    if (found) setMatch(found);
  }, [matchId]);

  const onMessage = useCallback((m) => {
    if (m.type === "ball") sinceRef.current = Math.max(sinceRef.current, m.seq);
    if (m.type === "ball" || m.type === "commentary") setBalls((list) => merge(list, m));
    if (m.type === "innings_summary") refresh();
  }, [refresh]);

  const status = useMatchSocket(matchId, sinceRef, onMessage);

  useEffect(() => { refresh(); }, [refresh, status]);
  useEffect(() => {
    storage.set("balls", balls);
    storage.set("match", match);
  }, [balls, match]);

  return { balls, match, status };
}
