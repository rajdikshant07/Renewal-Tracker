import { useEffect } from 'react';
import { AlertCircleIcon, TrashIcon } from './Icons.jsx';

export default function ConfirmModal({
  open,
  title,
  message,
  error = '',
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) {
        onCancel();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="modal-head">
          <span className="modal-icon" aria-hidden="true">
            <TrashIcon size={18} />
          </span>
          <div>
            <div className="modal-kicker">Destructive action</div>
            <h2 id="confirm-modal-title">{title}</h2>
            <p>{message}</p>
          </div>
        </div>

        {error && (
          <div className="alert alert-error modal-alert" role="alert">
            <div className="alert-body">
              <span className="alert-icon">
                <AlertCircleIcon size={15} />
              </span>
              <span className="alert-title">{error}</span>
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
