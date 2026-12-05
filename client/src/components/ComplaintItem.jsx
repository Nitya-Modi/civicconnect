import { Link } from 'react-router-dom';
import { CATEGORY_LABEL, STATUS_LABEL, dueText, timeAgo } from '../format.js';

export default function ComplaintItem({ c, showScore }) {
  const due = dueText(c.dueAt, c.status);
  return (
    <Link to={`/complaints/${c._id}`} className={`item s-${c.status} ${due?.late ? 'late' : ''}`}>
      <div>
        <div className="item-title">{c.title}</div>
        <div className="item-meta">
          <span>{CATEGORY_LABEL[c.category]}</span>
          <span>Ward {c.ward}</span>
          <span>{c.address}</span>
          {c.reporterCount > 1 && <span>{c.reporterCount} people reported this</span>}
        </div>
      </div>
      <div className="item-side">
        <span>{STATUS_LABEL[c.status]}</span>
        {due && <span className={due.late ? 'late-text' : ''}>{due.text}</span>}
        {showScore && c.status !== 'resolved' && (
          <span className={`score ${c.priority >= 80 ? 'hot' : ''}`} title="Priority score">
            {c.priority}
          </span>
        )}
        {!showScore && <span>{timeAgo(c.createdAt)}</span>}
      </div>
    </Link>
  );
}
