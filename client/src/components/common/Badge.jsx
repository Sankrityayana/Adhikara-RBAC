import './Badge.css';

const variantMap = {
  primary: 'badge--primary',
  success: 'badge--success',
  warning: 'badge--warning',
  danger: 'badge--danger',
  info: 'badge--info',
  neutral: 'badge--neutral',
};

function Badge({ children, variant = 'neutral', dot = false, className = '', id }) {
  return (
    <span
      className={`badge ${variantMap[variant] || variantMap.neutral} ${dot ? 'badge--dot' : ''} ${className}`}
      id={id}
    >
      {children}
    </span>
  );
}

export default Badge;
