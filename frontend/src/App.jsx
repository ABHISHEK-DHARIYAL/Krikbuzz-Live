// Page layout: title, connection status, scoreboard and feed.
// Rendered by main.jsx.
import BallFeed from "./components/scoreboard/BallFeed.jsx";
import Scoreboard from "./components/scoreboard/Scoreboard.jsx";
import { useMatchState } from "./hooks/useMatchState.js";

const LABELS = { live: "● Live", reconnecting: "Reconnecting…", offline: "Offline: showing saved score" };

export default function App() {
  const { balls, match, status } = useMatchState("demo");

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">
          {match ? `${match.teamA} v ${match.teamB}` : "Krikbuzz Live"}
        </h1>
        <span role="status" className="text-sm">{LABELS[status]}</span>
      </header>
      <Scoreboard balls={balls} match={match} />
      <BallFeed balls={balls} loading={status !== "offline" && !match} />
    </main>
  );
}
