import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

export function usePermission(resource, action) {
  const hasPermission = useAuthStore((state) => state.hasPermission);
  return hasPermission(resource, action);
}

export function useRequirePermission(resource, action) {
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const navigate = useNavigate();
  const allowed = hasPermission(resource, action);

  useEffect(() => {
    if (!allowed) {
      navigate('/dashboard', { replace: true });
    }
  }, [allowed, navigate]);

  return allowed;
}

export default usePermission;
