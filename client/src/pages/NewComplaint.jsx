import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { CATEGORY_LABEL, WARDS, timeAgo } from '../format.js';

const blank = { title: '', description: '', category: 'road', ward: '1', address: '' };

export default function NewComplaint() {
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [image, setImage] = useState(null);
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function send(mergeInto) {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (mergeInto) fd.append('mergeInto', mergeInto);
    if (image) fd.append('image', image);
    const { complaint } = await api.upload('/complaints', fd);
    navigate(`/complaints/${complaint._id}`);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { matches } = await api.post('/complaints/similar', { ...form, ward: Number(form.ward) });
      if (matches.length) setMatches(matches);
      else await send();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function choose(id) {
    setBusy(true);
    setError('');
    try {
      await send(id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-head">
        <div>
          <h1>File a complaint</h1>
          <p>Describe the problem and where it is. The more specific you are, the faster it gets fixed.</p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {matches ? (
        <div className="panel">
          <h2>Is this already reported?</h2>
          <p style={{ color: 'var(--muted)', marginTop: '0.25rem' }}>
            We found open complaints in ward {form.ward} that look similar. Adding your report to an existing one raises its priority.
          </p>
          {matches.map((m) => (
            <div className="match" key={m._id}>
              <div>
                <strong>{m.title}</strong>
                <small>{m.address}, reported {timeAgo(m.createdAt)}, {m.reportCount} {m.reportCount === 1 ? 'report' : 'reports'}</small>
              </div>
              <button className="btn small" disabled={busy} onClick={() => choose(m._id)}>Same issue</button>
            </div>
          ))}
          <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem' }}>
            <button className="btn plain" disabled={busy} onClick={() => choose()}>None of these, file separately</button>
            <button className="link-btn" onClick={() => setMatches(null)}>Edit my complaint</button>
          </div>
        </div>
      ) : (
        <form className="panel" onSubmit={submit}>
          <div className="field">
            <label htmlFor="title">Short title</label>
            <input id="title" required minLength={5} maxLength={120} value={form.title} onChange={set('title')} placeholder="Pothole near the vegetable market" />
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="category">Category</label>
              <select id="category" value={form.category} onChange={set('category')}>
                {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ward">Ward</label>
              <select id="ward" value={form.ward} onChange={set('ward')}>
                {WARDS.map((w) => (
                  <option key={w} value={w}>Ward {w}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="address">Address or landmark</label>
            <input id="address" required minLength={5} value={form.address} onChange={set('address')} />
          </div>
          <div className="field">
            <label htmlFor="description">What is wrong?</label>
            <textarea id="description" required minLength={15} maxLength={2000} value={form.description} onChange={set('description')} />
            <small>Say how long it has been like this and who it affects.</small>
          </div>
          <div className="field">
            <label htmlFor="image">Photo</label>
            <input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImage(e.target.files[0] || null)} />
            <small>Optional. JPG, PNG or WebP, up to 4 MB.</small>
          </div>
          <button className="btn" disabled={busy}>{busy ? 'Checking...' : 'Submit complaint'}</button>
        </form>
      )}
    </div>
  );
}
