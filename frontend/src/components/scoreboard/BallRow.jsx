// One delivery: over number, result badge and commentary.
// Used by BallFeed.jsx.
import { badge } from "../../utils/scoreMath.js";

const COLORS = { W: "bg-red-700 text-white", 4: "bg-blue-700 text-white", 6: "bg-purple-700 text-white" };

export default function BallRow({ ball }) {
  const label = badge(ball);
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="w-10 text-sm text-slate-600">{ball.over}.{ball.ballInOver}</span>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${COLORS[label] ?? "bg-slate-200"}`}>
        {label}
      </span>
      <p className="text-sm">{ball.commentary || `${ball.bowler} to ${ball.batter}`}</p>
    </li>
  );
}
