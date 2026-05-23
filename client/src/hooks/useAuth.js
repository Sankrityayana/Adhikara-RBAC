import useAuthStore from '../stores/authStore';

export function useAuth() {
  const store = useAuthStore();

  const isAdmin = store.user?.role === 'admin' || store.user?.role === 'super_admin' || store.user?.isSuperAdmin;
  const isSuperAdmin = store.user?.role === 'super_admin' || store.user?.isSuperAdmin;

  return {
    ...store,
    isAdmin,
    isSuperAdmin,
  };
}

export default useAuth;
