import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { CATEGORY_LABEL, LEVEL_LABEL } from '../format.js';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats').then(setS).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!s) return null;

  const peak = Math.max(1, ...s.days.flatMap((d) => [d.created, d.resolved]));
  const wardPeak = Math.max(1, ...s.byWard.map((w) => w.active));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p>{s.total} complaints on record.</p>
        </div>
        <Link className="btn plain" to="/queue">Open the full list</Link>
      </div>

      <div className="figures">
        <div><strong>{s.status.open + s.status.in_progress}</strong><span>Still active</span></div>
        <div className={s.overdue ? 'bad' : ''}><strong>{s.overdue}</strong><span>Past deadline</span></div>
        <div><strong>{s.escalationRate}%</strong><span>Ever escalated</span></div>
        <div><strong>{s.avgResolutionHours === null ? 'None yet' : s.avgResolutionHours < 48 ? `${s.avgResolutionHours} hrs` : `${Math.round(s.avgResolutionHours / 24)} days`}</strong><span>Average time to resolve</span></div>
      </div>

      <div className="grid2">
        <section className="panel">
          <h2>Last 14 days</h2>
          <div className="days" role="img" aria-label="Complaints filed and resolved per day">
            {s.days.map((d) => (
              <div className="col" key={d.date} title={`${d.date}: ${d.created} filed, ${d.resolved} resolved`}>
                <div className="bars">
                  <i style={{ height: `${(d.created / peak) * 100}%` }} />
                  <i style={{ height: `${(d.resolved / peak) * 100}%` }} />
                </div>
                <small>{new Date(d.date).getDate()}</small>
              </div>
            ))}
          </div>
          <div className="key">
            <span><b style={{ background: 'var(--amber)' }} />Filed</span>
            <span><b style={{ background: 'var(--green)' }} />Resolved</span>
          </div>
        </section>

        <section className="panel">
          <h2>Active complaints by ward</h2>
          <table className="table" style={{ marginTop: '0.75rem' }}>
            <tbody>
              {s.byWard.map((w) => (
                <tr key={w.ward}>
                  <td>Ward {w.ward}</td>
                  <td className="bar-cell"><div className="bar" style={{ width: `${(w.active / wardPeak) * 100}%` }} /></td>
                  <td className="n">{w.active}</td>
                </tr>
              ))}
              {s.byWard.length === 0 && <tr><td>No active complaints.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      <div className="grid2">
        <section className="panel">
          <h2>By category</h2>
          <table className="table" style={{ marginTop: '0.75rem' }}>
            <thead>
              <tr><th>Category</th><th className="n">Active</th><th className="n">Escalated</th><th className="n">Total</th></tr>
            </thead>
            <tbody>
              {s.byCategory.map((c) => (
                <tr key={c.category}>
                  <td>{CATEGORY_LABEL[c.category]}</td>
                  <td className="n">{c.active}</td>
                  <td className="n">{c.escalated}</td>
                  <td className="n">{c.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel">
          <h2>Needs attention first</h2>
          <div style={{ marginTop: '0.5rem' }}>
            {s.top.map((c) => (
              <Link key={c._id} to={`/complaints/${c._id}`} style={{ display: 'block', padding: '0.5rem 0', borderBottom: '1px solid var(--line)', color: 'inherit', textDecoration: 'none' }}>
                <strong>{c.title}</strong>
                <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  {CATEGORY_LABEL[c.category]}, ward {c.ward}, with {LEVEL_LABEL[c.level].toLowerCase()}, score {c.priority}
                </div>
              </Link>
            ))}
            {s.top.length === 0 && <p style={{ color: 'var(--muted)' }}>Nothing pending.</p>}
          </div>
        </section>
      </div>
    </>
  );
}
