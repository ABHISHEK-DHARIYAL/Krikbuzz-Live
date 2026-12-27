// Keeps a WebSocket open, resuming from the last seq after drops.
// Used by useMatchState.js.
import { useEffect, useState } from "react";

export function useMatchSocket(matchId, sinceRef, onMessage) {
  const [status, setStatus] = useState("reconnecting");

  useEffect(() => {
    let socket, timer, delay = 1000, stopped = false;

    function connect() {
      const scheme = location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${scheme}://${location.host}/ws?matchId=${matchId}&since=${sinceRef.current}`);
      socket.onopen = () => {
        delay = 1000;
        setStatus("live");
      };
      socket.onmessage = (e) => onMessage(JSON.parse(e.data));
      socket.onclose = () => {
        if (stopped) return;
        setStatus(navigator.onLine ? "reconnecting" : "offline");
        timer = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 15000); // exponential backoff
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, [matchId, sinceRef, onMessage]);

  return status;
}
