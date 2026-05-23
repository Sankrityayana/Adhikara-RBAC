import { AlertTriangle, Trash2, AlertCircle } from 'lucide-react';
import Modal from './Modal';
import './ConfirmDialog.css';

const variantConfig = {
  danger: {
    icon: <Trash2 size={24} />,
    color: 'danger',
    defaultTitle: 'Confirm Deletion',
    defaultConfirmText: 'Delete',
  },
  warning: {
    icon: <AlertTriangle size={24} />,
    color: 'warning',
    defaultTitle: 'Are you sure?',
    defaultConfirmText: 'Confirm',
  },
  info: {
    icon: <AlertCircle size={24} />,
    color: 'primary',
    defaultTitle: 'Confirm Action',
    defaultConfirmText: 'Confirm',
  },
};

function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  id = 'confirm-dialog',
}) {
  const config = variantConfig[variant] || variantConfig.danger;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title || config.defaultTitle}
      size="sm"
      id={id}
      footer={
        <>
          <button
            className="btn btn--secondary"
            onClick={onClose}
            disabled={loading}
            id={`${id}-cancel`}
          >
            {cancelText}
          </button>
          <button
            className={`btn btn--${config.color === 'primary' ? 'primary' : config.color}`}
            onClick={onConfirm}
            disabled={loading}
            id={`${id}-confirm`}
          >
            {loading ? 'Processing...' : confirmText || config.defaultConfirmText}
          </button>
        </>
      }
    >
      <div className="confirm-dialog__body">
        <div className={`confirm-dialog__icon confirm-dialog__icon--${config.color}`}>
          {config.icon}
        </div>
        <p className="confirm-dialog__message">{message}</p>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
