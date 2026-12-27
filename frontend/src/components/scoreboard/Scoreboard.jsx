// Score, overs, run rate, last six balls and innings highlights.
// Rendered at the top of App.jsx.
import { badge, scoreOf } from "../../utils/scoreMath.js";

export default function Scoreboard({ balls, match }) {
  const { runs, wickets, overs, runRate } = scoreOf(balls);
  const highlights = match?.summaryHighlights ?? [];

  return (
    <section aria-label="Scoreboard" className="rounded-xl bg-emerald-900 p-4 text-white">
      <div aria-live="polite" aria-atomic="true">
        <p className="text-4xl font-bold">{runs}/{wickets}</p>
        <p>Overs {overs} · Run rate {runRate}</p>
      </div>
      <ol aria-label="Last six balls" className="mt-3 flex gap-2">
        {balls.slice(-6).map((b) => (
          <li key={b.seq} className="grid size-9 place-items-center rounded-full bg-white/15 text-sm">
            {badge(b)}
          </li>
        ))}
      </ol>
      {highlights.length > 0 && (
        <ul aria-label="Innings highlights" className="mt-3 list-disc pl-5 text-sm">
          {highlights.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </section>
  );
}
