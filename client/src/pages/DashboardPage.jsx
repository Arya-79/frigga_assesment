import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import NextUp from '../components/NextUp.jsx';
import PipelineLine from '../components/PipelineLine.jsx';
import { describeDeadline, formatDay, STATUS_LABELS } from '../utils/format.js';

export default function DashboardPage() {
  // Filters live in the URL, so refresh, back and bookmarks keep them.
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'updated';

  const [search, setSearch] = useState(q);
  const [applications, setApplications] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const setParam = (key, value) =>
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });

  // Wait for a pause in typing before searching. params is a dependency so that
  // the timer never writes back a status that has since been changed.
  useEffect(() => {
    if (search.trim() === q) return undefined;
    const timer = setTimeout(() => setParam('q', search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search, q, params]);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/applications/stats', controller.signal).then(setStats).catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, []);

  // Aborting the previous request stops a slow, older reply replacing a newer one.
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ sort });
    if (status) query.set('status', status);
    if (q) query.set('q', q);
    api
      .get(`/applications?${query}`, controller.signal)
      .then((data) => {
        setApplications(data.applications);
        setError('');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => controller.abort();
  }, [status, q, sort]);

  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!applications || !stats) return <p className="page-message">Loading...</p>;

  if (stats.total === 0) {
    return (
      <div className="empty">
        <h1>Add your first application</h1>
        <p>Save a company you plan to apply to, then move it along as you hear back.</p>
        <Link to="/applications/new" className="button">Add application</Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{stats.total} {stats.total === 1 ? 'application' : 'applications'}</h1>
        <Link to="/applications/new" className="button">Add application</Link>
      </div>

      <PipelineLine counts={stats.byStatus} active={status} onSelect={(value) => setParam('status', value)} />

      <div className="columns">
        <section aria-label="Applications">
          <div className="toolbar">
            <input
              type="search"
              aria-label="Search company or role"
              placeholder="Search company or role"
              maxLength={80}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select aria-label="Sort by" value={sort} onChange={(e) => setParam('sort', e.target.value)}>
              <option value="updated">Recently updated</option>
              <option value="deadline">Deadline</option>
              <option value="company">Company</option>
            </select>
          </div>

          {applications.length === 0 && <p className="page-message">No applications match. Try another status or search.</p>}
          <ul className="application-list">
            {applications.map((item) => (
              <li key={item._id}>
                <Link to={`/applications/${item._id}`}>
                  <span className="application-main">
                    <strong>{item.company}</strong>
                    <span>{item.role}</span>
                  </span>
                  <span className="application-side">
                    <span className={`status status-${item.status}`}>{STATUS_LABELS[item.status]}</span>
                    {item.status === 'saved' && item.deadline && (
                      <span className="muted" title={formatDay(item.deadline)}>{describeDeadline(item.deadline)}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <NextUp deadlines={stats.upcomingDeadlines} rounds={stats.upcomingRounds} />
      </div>
    </>
  );
}
