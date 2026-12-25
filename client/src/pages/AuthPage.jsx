import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Field from '../components/Field.jsx';

// Login and signup are nearly the same form, so one page handles both.
export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user, login, signup } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  // Also runs right after a successful login, and sends the user where they were going.
  if (user) {
    const home = user.role === 'admin' ? '/admin/orders' : '/';
    return <Navigate to={location.state?.from ?? home} replace />;
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSending(true);
    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (err) {
      setError(err);
      setSending(false);
    }
  }

  return (
    <section className="narrow">
      <h1>{isSignup ? 'Create your account' : 'Log in'}</h1>
      {/* noValidate: our own messages from the server are shown instead of the browser's. */}
      <form onSubmit={submit} noValidate className="panel">
        {isSignup && (
          <Field
            label="Name"
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={update}
            error={error?.errors.name}
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update}
          error={error?.errors.email}
        />
        <Field
          label={isSignup ? 'Password (8 or more characters)' : 'Password'}
          name="password"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          value={form.password}
          onChange={update}
          error={error?.errors.password}
        />
        {error && (
          <p role="alert" className="alert">
            {error.message}
          </p>
        )}
        <button type="submit" className="button" disabled={sending}>
          {sending ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p>
        {isSignup ? 'Already have an account? ' : 'New here? '}
        <Link to={isSignup ? '/login' : '/signup'} state={location.state}>
          {isSignup ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </section>
  );
}
