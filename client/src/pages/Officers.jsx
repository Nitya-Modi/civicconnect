import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { CATEGORY_LABEL, WARDS } from '../format.js';

const blank = { name: '', email: '', password: '', department: 'water', rank: 'ward', ward: '1' };

export default function Officers() {
  const [officers, setOfficers] = useState([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/admin/officers').then((d) => setOfficers(d.officers)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...form };
      if (body.rank === 'head') delete body.ward;
      await api.post('/admin/officers', body);
      setForm(blank);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(o) {
    if (!confirm(`Remove ${o.name}? Complaints in their queue will wait for the next escalation.`)) return;
    await api.del(`/admin/officers/${o._id}`);
    load();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Officers</h1>
          <p>Ward officers handle new complaints. Department heads take over after a missed deadline.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="detail">
        <section className="panel">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Department</th><th>Role</th><th></th></tr>
            </thead>
            <tbody>
              {officers.map((o) => (
                <tr key={o._id}>
                  <td>{o.name}<div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{o.email}</div></td>
                  <td>{CATEGORY_LABEL[o.department]}</td>
                  <td>{o.rank === 'head' ? 'Department head' : `Ward ${o.ward}`}</td>
                  <td className="n"><button className="link-btn" onClick={() => remove(o)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <form className="panel" onSubmit={add}>
          <h2 style={{ marginBottom: '1rem' }}>Add an officer</h2>
          <div className="field"><label htmlFor="n">Name</label><input id="n" required value={form.name} onChange={set('name')} /></div>
          <div className="field"><label htmlFor="e">Email</label><input id="e" type="email" required value={form.email} onChange={set('email')} /></div>
          <div className="field"><label htmlFor="p">Temporary password</label><input id="p" type="password" minLength={6} required value={form.password} onChange={set('password')} /></div>
          <div className="field">
            <label htmlFor="d">Department</label>
            <select id="d" value={form.department} onChange={set('department')}>
              {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="r">Role</label>
            <select id="r" value={form.rank} onChange={set('rank')}>
              <option value="ward">Ward officer</option>
              <option value="head">Department head</option>
            </select>
          </div>
          {form.rank === 'ward' && (
            <div className="field">
              <label htmlFor="w">Ward</label>
              <select id="w" value={form.ward} onChange={set('ward')}>
                {WARDS.map((w) => <option key={w} value={w}>Ward {w}</option>)}
              </select>
            </div>
          )}
          <button className="btn" disabled={busy}>Add officer</button>
        </form>
      </div>
    </>
  );
}
