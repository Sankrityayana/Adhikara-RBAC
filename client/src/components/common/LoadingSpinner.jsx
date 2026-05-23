import { Shield } from 'lucide-react';
import './LoadingSpinner.css';

function LoadingSpinner({ size = 'md', text = 'Loading...', fullPage = false, id = 'loading-spinner' }) {
  const sizeMap = { sm: 24, md: 40, lg: 56 };
  const iconSize = sizeMap[size] || sizeMap.md;

  const content = (
    <div className={`loading-spinner loading-spinner--${size}`} id={id}>
      <div className="loading-spinner__ring">
        <Shield size={iconSize} className="loading-spinner__icon" />
      </div>
      {text && <p className="loading-spinner__text">{text}</p>}
    </div>
  );

  if (fullPage) {
    return <div className="loading-spinner__fullpage">{content}</div>;
  }

  return content;
}

export default LoadingSpinner;
