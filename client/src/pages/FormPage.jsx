import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Field from '../components/Field.jsx';
import { SOURCE_LABELS } from '../utils/format.js';

const EMPTY = { company: '', role: '', source: 'campus', ctcLpa: '', deadline: '', jobUrl: '', notes: '' };

// Inputs need strings: '' for no value, and only the day part of a deadline.
const toForm = (a) => ({
  company: a.company,
  role: a.role,
  source: a.source,
  ctcLpa: a.ctcLpa ?? '',
  deadline: a.deadline?.slice(0, 10) ?? '',
  jobUrl: a.jobUrl,
  notes: a.notes,
});

// Handles both adding and editing: with an id in the URL it edits.
export default function FormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [values, setValues] = useState(id ? null : EMPTY);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    api
      .get(`/applications/${id}`, controller.signal)
      .then((data) => setValues(toForm(data.application)))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err);
      });
    return () => controller.abort();
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = { ...values, ctcLpa: values.ctcLpa === '' ? null : Number(values.ctcLpa) };
    try {
      const data = id ? await api.patch(`/applications/${id}`, body) : await api.post('/applications', body);
      navigate(`/applications/${data.application._id}`, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (!values) {
    return error ? <p className="alert" role="alert">{error.message}</p> : <p className="page-message">Loading...</p>;
  }

  const fields = error?.fields ?? {};
  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  return (
    <form className="application-form" onSubmit={submit} noValidate>
      <h1>{id ? 'Edit application' : 'Add application'}</h1>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <div className="form-grid">
        <Field label="Company" error={fields.company}><input {...bind('company')} maxLength={80} /></Field>
        <Field label="Role" error={fields.role}><input {...bind('role')} maxLength={80} /></Field>
        <Field label="Source" error={fields.source}>
          <select {...bind('source')}>
            {Object.entries(SOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="CTC in LPA (optional)" error={fields.ctcLpa}>
          <input {...bind('ctcLpa')} type="number" min="0" step="0.1" />
        </Field>
        <Field label="Apply by (optional)" error={fields.deadline}><input {...bind('deadline')} type="date" /></Field>
        <Field label="Job posting link (optional)" error={fields.jobUrl}>
          <input {...bind('jobUrl')} type="url" placeholder="https://" />
        </Field>
        <Field label="Notes (optional)" error={fields.notes} className="wide">
          <textarea {...bind('notes')} rows={4} maxLength={2000} />
        </Field>
      </div>
      <div className="actions">
        <button type="submit" className="button" disabled={busy}>{id ? 'Save changes' : 'Add application'}</button>
        <Link to={id ? `/applications/${id}` : '/'} className="button secondary">Cancel</Link>
      </div>
    </form>
  );
}
