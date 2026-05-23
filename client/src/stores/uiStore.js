import { create } from 'zustand';

const useUiStore = create((set) => ({
  sidebarOpen: true,
  sidebarCollapsed: false,
  currentPage: '',
  breadcrumbs: [],
  globalSearch: '',

  toggleSidebar: () =>
    set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  setSidebarOpen: (open) =>
    set({ sidebarOpen: open }),

  collapseSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (collapsed) =>
    set({ sidebarCollapsed: collapsed }),

  setCurrentPage: (page) =>
    set({ currentPage: page }),

  setBreadcrumbs: (items) =>
    set({ breadcrumbs: items }),

  setGlobalSearch: (query) =>
    set({ globalSearch: query }),
}));

export default useUiStore;
