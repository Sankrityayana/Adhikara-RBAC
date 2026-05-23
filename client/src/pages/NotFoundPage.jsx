import { Link } from 'react-router-dom';
import { Shield, Home } from 'lucide-react';
import './NotFoundPage.css';

export default function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="floating-shapes">
        <div className="shape shape-1" />
        <div className="shape shape-2" />
        <div className="shape shape-3" />
      </div>
      <div className="not-found-content">
        <div className="not-found-icon">
          <Shield size={48} />
        </div>
        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">Page Not Found</h2>
        <p className="not-found-desc">
          The page you're looking for doesn't exist or you don't have permission to access it.
        </p>
        <Link to="/dashboard" className="btn btn-primary not-found-btn">
          <Home size={18} /> Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
