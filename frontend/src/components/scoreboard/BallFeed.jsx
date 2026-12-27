// Ball-by-ball list, newest first, with an empty state.
// Rendered below the scoreboard in App.jsx.
import BallRow from "./BallRow.jsx";

export default function BallFeed({ balls, loading }) {
  if (!balls.length) {
    return (
      <p role="status" className="p-4 text-center text-slate-600">
        {loading ? "Loading balls…" : "No balls bowled yet."}
      </p>
    );
  }
  return (
    <ul aria-label="Ball by ball" className="divide-y divide-slate-200">
      {[...balls].reverse().map((b) => <BallRow key={b.seq} ball={b} />)}
    </ul>
  );
}
