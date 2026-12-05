import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'citizen' ? '/my' : '/queue');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div>
        <span className="nameplate">CivicConnect</span>
        <h1>Report a civic problem and see who is handling it</h1>
        <ol className="steps" style={{ marginTop: '1.25rem' }}>
          <li><strong>You file it.</strong> Pick a category, ward and address. Add a photo if you have one.</li>
          <li><strong>The ward officer gets it.</strong> If the same issue is already reported, you join it instead of starting a new one.</li>
          <li><strong>A deadline runs.</strong> If it is missed, the complaint moves up to the department head, then the admin.</li>
        </ol>
      </div>
      <form className="panel" onSubmit={submit}>
        <h2 style={{ marginBottom: '1rem' }}>Log in</h2>
        {error && <div className="error">{error}</div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" required value={form.password} onChange={set('password')} />
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <p style={{ marginTop: '1rem' }}>
          New here? <Link to="/register">Create a citizen account</Link>
        </p>
      </form>
    </div>
  );
}
