import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const auth = useAuth();
  const isRegister = mode === 'register';
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const change = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // On success the user is set and PublicRoutes redirects to the dashboard.
      await auth[mode](isRegister ? values : { email: values.email, password: values.password });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const fields = error?.fields ?? {};
  return (
    <main className="auth">
      <h1>Placement Tracker</h1>
      <p className="lead">Every application, deadline and interview round of your placement season in one place.</p>
      <form onSubmit={submit} noValidate>
        {error && <p className="alert" role="alert">{error.message}</p>}
        {isRegister && (
          <Field label="Name" error={fields.name}>
            <input name="name" autoComplete="name" value={values.name} onChange={change} />
          </Field>
        )}
        <Field label="Email" error={fields.email}>
          <input name="email" type="email" autoComplete="email" value={values.email} onChange={change} />
        </Field>
        <Field label={isRegister ? 'Password (at least 8 characters)' : 'Password'} error={fields.password}>
          <input
            name="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={values.password}
            onChange={change}
          />
        </Field>
        <button type="submit" className="button" disabled={busy}>{isRegister ? 'Create account' : 'Log in'}</button>
      </form>
      <p>
        {isRegister ? 'Already have an account? ' : 'New here? '}
        <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
      </p>
    </main>
  );
}
