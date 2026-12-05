import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ComplaintItem from '../components/ComplaintItem.jsx';

export default function MyComplaints() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/complaints?sort=newest&limit=50')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My complaints</h1>
          <p>Everything you filed or joined.</p>
        </div>
        <Link className="btn" to="/new">File a complaint</Link>
      </div>
      {error && <div className="error">{error}</div>}
      {data && (
        <div className="list">
          {data.items.length === 0 ? (
            <div className="empty">
              <p>You have not reported anything yet.</p>
              <Link to="/new">File your first complaint</Link>
            </div>
          ) : (
            data.items.map((c) => <ComplaintItem key={c._id} c={c} />)
          )}
        </div>
      )}
    </>
  );
}
