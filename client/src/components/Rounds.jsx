import { useState } from 'react';
import { api } from '../api/client.js';
import { formatDateTime, RESULT_LABELS } from '../utils/format.js';
import Field from './Field.jsx';

const EMPTY = { title: '', scheduledAt: '', notes: '' };

export default function Rounds({ application, canAdd, busy, run }) {
  const [draft, setDraft] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const base = `/applications/${application._id}/rounds`;
  const change = (e) => setDraft({ ...draft, [e.target.name]: e.target.value });

  async function add(e) {
    e.preventDefault();
    const when = new Date(draft.scheduledAt);
    if (Number.isNaN(when.getTime())) {
      setErrors({ scheduledAt: 'Enter a valid date and time' });
      return;
    }
    // The input holds local time; toISOString converts it to UTC for storage.
    const error = await run(() => api.post(base, { ...draft, scheduledAt: when.toISOString() }));
    setErrors(error?.fields ?? {});
    if (!error) setDraft(EMPTY);
  }

  const rounds = [...application.rounds].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  return (
    <section>
      <h2>Rounds</h2>
      {rounds.length === 0 && <p className="muted">No rounds yet.</p>}
      <ul className="rounds">
        {rounds.map((round) => (
          <li key={round._id}>
            <div>
              <strong>{round.title}</strong>
              <span className="muted">{formatDateTime(round.scheduledAt)}</span>
              {round.notes && <p>{round.notes}</p>}
            </div>
            <select
              aria-label={`Result of ${round.title}`}
              value={round.result}
              disabled={busy}
              onChange={(e) => run(() => api.patch(`${base}/${round._id}`, { result: e.target.value }))}
            >
              {Object.entries(RESULT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <button
              type="button"
              className="link-button"
              aria-label={`Remove ${round.title}`}
              disabled={busy}
              onClick={() => run(() => api.delete(`${base}/${round._id}`))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      {canAdd && (
        <form className="round-form" onSubmit={add} noValidate>
          <Field label="Round" error={errors.title}>
            <input name="title" value={draft.title} onChange={change} placeholder="Technical interview" maxLength={80} />
          </Field>
          <Field label="Date and time" error={errors.scheduledAt}>
            <input name="scheduledAt" type="datetime-local" value={draft.scheduledAt} onChange={change} />
          </Field>
          <Field label="Notes (optional)" error={errors.notes}>
            <input name="notes" value={draft.notes} onChange={change} maxLength={1000} />
          </Field>
          <button type="submit" className="button secondary" disabled={busy}>Add round</button>
        </form>
      )}
    </section>
  );
}
