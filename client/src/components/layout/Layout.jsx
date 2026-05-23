import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import useUiStore from '../../stores/uiStore';
import './Layout.css';

function Layout() {
  const { sidebarCollapsed, sidebarOpen } = useUiStore();

  return (
    <div
      className={`layout ${sidebarCollapsed ? 'layout--collapsed' : ''} ${!sidebarOpen ? 'layout--sidebar-hidden' : ''}`}
      id="app-layout"
    >
      <Sidebar />
      <div className="layout__main">
        <Header />
        <main className="layout__content" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
