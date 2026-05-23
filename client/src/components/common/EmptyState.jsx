import { Inbox } from 'lucide-react';
import './EmptyState.css';

function EmptyState({
  icon = <Inbox size={48} />,
  title = 'Nothing here yet',
  description = 'There are no items to display.',
  actionLabel,
  onAction,
  id = 'empty-state',
}) {
  return (
    <div className="empty-state" id={id}>
      <div className="empty-state__icon">{icon}</div>
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__description">{description}</p>
      {actionLabel && onAction && (
        <button
          className="btn btn--primary mt-4"
          onClick={onAction}
          id={`${id}-action`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
