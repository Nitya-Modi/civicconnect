import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import {
  CATEGORY_LABEL, LEVEL_LABEL, STATUS_LABEL, dueText, fullDate,
} from '../format.js';

const ACTION_LABEL = {
  filed: 'Complaint filed',
  also_reported: 'Another resident reported this',
  started: 'Work started',
  resolved: 'Marked resolved',
  escalated: 'Escalated',
  reopened: 'Reopened by citizen',
};

export default function Complaint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get(`/complaints/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      setNote('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) return <div className="error">{error}</div>;
  if (!data) return null;

  const { complaint: c, canAct, canReopen } = data;
  const due = dueText(c.dueAt, c.status);

  return (
    <>
      <p style={{ marginBottom: '0.75rem' }}>
        <button className="link-btn" onClick={() => navigate(-1)}>Back</button>
      </p>
      {error && <div className="error">{error}</div>}
      <div className="detail">
        <section className="panel">
          <h1>{c.title}</h1>
          <dl className="facts">
            <dt>Status</dt>
            <dd>{STATUS_LABEL[c.status]}{due && <span className={due.late ? 'late-text' : ''}>, {due.text}</span>}</dd>
            <dt>Category</dt>
            <dd>{CATEGORY_LABEL[c.category]}</dd>
            <dt>Location</dt>
            <dd>{c.address}, ward {c.ward}</dd>
            <dt>Filed by</dt>
            <dd>{c.createdBy.name}, {fullDate(c.createdAt)}</dd>
            <dt>Reports</dt>
            <dd>{c.reporterCount} {c.reporterCount === 1 ? 'resident' : 'residents'}</dd>
            {c.status !== 'resolved' && (
              <>
                <dt>Priority score</dt>
                <dd>{c.priority}</dd>
              </>
            )}
          </dl>
          <p className="desc">{c.description}</p>
          {c.image && <img className="photo" src={c.image} alt="Attached by the citizen" />}

          <h2 style={{ margin: '1.75rem 0 1rem' }}>History</h2>
          <ul className="timeline">
            {c.timeline.map((t, i) => (
              <li key={i} className={`t-${t.action}`}>
                <div><strong>{ACTION_LABEL[t.action] || t.action}</strong> by {t.byName}</div>
                <div className="when">{fullDate(t.at)}</div>
                {t.note && <div className="note">{t.note}</div>}
              </li>
            ))}
          </ul>
        </section>

        <aside className="panel">
          <h2>Who is responsible</h2>
          <div className="chain" aria-label="Escalation level">
            {LEVEL_LABEL.map((l, i) => (
              <span key={l} className={i === c.level ? 'here' : i < c.level ? 'past' : ''}>{l}</span>
            ))}
          </div>
          {c.status !== 'resolved' && (
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '0.6rem' }}>
              If the deadline passes, this moves to the next level.
            </p>
          )}

          {canAct && c.status !== 'resolved' && (
            <div style={{ marginTop: '1.25rem' }}>
              <div className="field">
                <label htmlFor="note">Note for the citizen</label>
                <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 80 }} />
                <small>Required when resolving.</small>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {c.status === 'open' && (
                  <button className="btn plain" disabled={busy} onClick={() => run(() => api.patch(`/complaints/${id}/status`, { status: 'in_progress', note: note || undefined }))}>
                    Start work
                  </button>
                )}
                <button className="btn" disabled={busy} onClick={() => run(() => api.patch(`/complaints/${id}/status`, { status: 'resolved', note }))}>
                  Mark resolved
                </button>
              </div>
            </div>
          )}

          {canReopen && (
            <div style={{ marginTop: '1.25rem' }}>
              <div className="field">
                <label htmlFor="reason">Not fixed properly?</label>
                <textarea id="reason" value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 80 }} />
                <small>You can reopen within 7 days. It goes to the next level.</small>
              </div>
              <button className="btn plain" disabled={busy} onClick={() => run(() => api.post(`/complaints/${id}/reopen`, { reason: note }))}>
                Reopen complaint
              </button>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
