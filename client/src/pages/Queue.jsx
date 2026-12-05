import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import ComplaintItem from '../components/ComplaintItem.jsx';
import { CATEGORY_LABEL, WARDS } from '../format.js';

export default function Queue() {
  const { user } = useAuth();
  const [f, setF] = useState({ status: 'active', category: '', ward: '', q: '', sort: 'priority', overdue: false });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    setPage(1);
  };

  useEffect(() => {
    const params = new URLSearchParams({ page, limit: 12, sort: f.sort });
    if (f.status) params.set('status', f.status);
    if (f.category) params.set('category', f.category);
    if (f.ward) params.set('ward', f.ward);
    if (f.q.trim()) params.set('q', f.q.trim());
    if (f.overdue) params.set('overdue', 'true');

    const t = setTimeout(() => {
      api.get(`/complaints?${params}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
    }, f.q ? 300 : 0);
    return () => clearTimeout(t);
  }, [f, page]);

  const isAdmin = user.role === 'admin';
  const scope = isAdmin
    ? 'Every complaint in the city.'
    : user.rank === 'head'
    ? `${CATEGORY_LABEL[user.department]} complaints escalated to you.`
    : `${CATEGORY_LABEL[user.department]} complaints in ward ${user.ward}.`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isAdmin ? 'All complaints' : 'My queue'}</h1>
          <p>{scope} Highest priority first.</p>
        </div>
      </div>

      <div className="filters">
        <input type="search" placeholder="Search title or address" value={f.q} onChange={set('q')} aria-label="Search" />
        <select value={f.status} onChange={set('status')} aria-label="Status">
          <option value="active">Needs action</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="">Any status</option>
        </select>
        {isAdmin && (
          <>
            <select value={f.category} onChange={set('category')} aria-label="Category">
              <option value="">All categories</option>
              {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={f.ward} onChange={set('ward')} aria-label="Ward">
              <option value="">All wards</option>
              {WARDS.map((w) => <option key={w} value={w}>Ward {w}</option>)}
            </select>
          </>
        )}
        <select value={f.sort} onChange={set('sort')} aria-label="Sort by">
          <option value="priority">Sort: priority</option>
          <option value="due">Sort: deadline</option>
          <option value="newest">Sort: newest</option>
          <option value="oldest">Sort: oldest</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <input type="checkbox" checked={f.overdue} onChange={set('overdue')} /> Past deadline only
        </label>
      </div>

      {error && <div className="error">{error}</div>}
      {data && (
        <>
          <div className="list">
            {data.items.length === 0 ? (
              <div className="empty"><p>Nothing matches these filters.</p></div>
            ) : (
              data.items.map((c) => <ComplaintItem key={c._id} c={c} showScore />)
            )}
          </div>
          <div className="pager">
            <span>{data.total} {data.total === 1 ? 'complaint' : 'complaints'}</span>
            <div>
              <button className="btn plain small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn plain small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
