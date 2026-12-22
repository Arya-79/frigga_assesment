import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Rounds from '../components/Rounds.jsx';
import { formatDate, formatDay, SOURCE_LABELS, STATUS_LABELS } from '../utils/format.js';

export default function ApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get(`/applications/${id}`, controller.signal)
      .then((data) => setApplication(data.application))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => controller.abort();
  }, [id]);

  // Runs one change and shows the server's copy afterwards. Returns the error, if any.
  async function run(action) {
    setBusy(true);
    setError('');
    try {
      const data = await action();
      setApplication(data.application);
      return null;
    } catch (err) {
      setError(err.message);
      return err;
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${application.company}? This cannot be undone.`)) return;
    try {
      await api.delete(`/applications/${id}`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!application) {
    return error
      ? <p className="alert" role="alert">{error}. <Link to="/">Back to all applications</Link></p>
      : <p className="page-message">Loading...</p>;
  }

  const { nextStatuses } = application;
  return (
    <>
      <Link to="/" className="back">All applications</Link>
      <div className="page-head">
        <div>
          <h1>{application.company}</h1>
          <p className="lead">{application.role}</p>
        </div>
        <div className="actions">
          <Link to={`/applications/${id}/edit`} className="button secondary">Edit</Link>
          <button type="button" className="button danger" onClick={remove}>Delete</button>
        </div>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}

      <ol className="line journey" aria-label="Status history">
        {application.history.map((step, i) => (
          <li key={step.at + step.status}>
            <span className={`stop stop-${step.status} ${i === application.history.length - 1 ? 'current' : ''}`}>
              <span className="stop-count" aria-hidden="true" />
              <span className="stop-name">{STATUS_LABELS[step.status]}</span>
              <span className="muted">{formatDate(step.at)}</span>
            </span>
          </li>
        ))}
      </ol>

      {nextStatuses.length > 0 && (
        <div className="moves">
          <span>Move to</span>
          {nextStatuses.map((status) => (
            <button
              key={status}
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => run(() => api.patch(`/applications/${id}/status`, { status }))}
            >
              {STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      )}

      <div className="columns">
        <Rounds application={application} canAdd={nextStatuses.length > 0} busy={busy} run={run} />
        <aside>
          <h2>Details</h2>
          <dl>
            <dt>Source</dt>
            <dd>{SOURCE_LABELS[application.source]}</dd>
            <dt>CTC</dt>
            <dd>{application.ctcLpa === null ? 'Not set' : `₹${application.ctcLpa} LPA`}</dd>
            <dt>Deadline</dt>
            <dd>{application.deadline ? formatDay(application.deadline) : 'Not set'}</dd>
            {application.jobUrl && (
              <>
                <dt>Posting</dt>
                <dd><a href={application.jobUrl} target="_blank" rel="noreferrer">Open job posting</a></dd>
              </>
            )}
          </dl>
          {application.notes && (
            <>
              <h2>Notes</h2>
              <p className="notes">{application.notes}</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
