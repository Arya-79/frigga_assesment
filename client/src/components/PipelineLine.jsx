import { EXITS, MAIN_LINE, STATUS_LABELS } from '../utils/format.js';

// The hiring pipeline drawn as a train line. Every stop is a filter button.
export default function PipelineLine({ counts, active, onSelect }) {
  const stop = (status) => (
    <li key={status}>
      <button
        type="button"
        className={`stop stop-${status}`}
        aria-pressed={active === status}
        onClick={() => onSelect(active === status ? '' : status)}
      >
        <span className="stop-count">{counts[status]}</span>
        <span className="stop-name">{STATUS_LABELS[status]}</span>
      </button>
    </li>
  );

  return (
    <nav className="pipeline" aria-label="Filter by status">
      <ol className="line">{MAIN_LINE.map(stop)}</ol>
      <ul className="exits">{EXITS.map(stop)}</ul>
    </nav>
  );
}
