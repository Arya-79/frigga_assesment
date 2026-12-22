import { Link } from 'react-router-dom';
import { describeDeadline, formatDateTime } from '../utils/format.js';

export default function NextUp({ deadlines, rounds }) {
  return (
    <aside className="next-up">
      <h2>Interviews and tests</h2>
      {rounds.length === 0 && <p className="muted">Nothing scheduled.</p>}
      <ul>
        {rounds.map((round) => (
          <li key={`${round._id}-${round.title}-${round.scheduledAt}`}>
            <Link to={`/applications/${round._id}`}>{round.company}</Link>
            <span>{round.title}</span>
            <span className="muted">{formatDateTime(round.scheduledAt)}</span>
          </li>
        ))}
      </ul>

      <h2>Apply this week</h2>
      {deadlines.length === 0 && <p className="muted">No deadlines in the next 7 days.</p>}
      <ul>
        {deadlines.map((item) => (
          <li key={item._id}>
            <Link to={`/applications/${item._id}`}>{item.company}</Link>
            <span>{item.role}</span>
            <span className="due">{describeDeadline(item.deadline)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
