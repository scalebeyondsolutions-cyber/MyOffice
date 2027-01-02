import React, { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  PhoneCall,
  Settings,
  Smartphone,
  Target,
  UserCheck,
  Users,
  Wallet,
  CheckSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const MENU_ICONS = {
  'System settings': Settings,
  'HR & Payroll': Users,
  Task: CheckSquare,
  'Telecalling & Follow Up': PhoneCall,
  'Lead Management': Target,
  CRM: Building2,
  Attendance: Clock,
  Sales: CreditCard,
  Accounts: Wallet,
  'Employee Portal': UserCheck,
  'Mobile App': Smartphone,
};

const SUPERADMIN_MENUS = [
  { label: 'Organization', path: '/superadmin/organizations', icon: Building2 },
  { label: 'Company', path: '/superadmin/companies', icon: LayoutGrid },
  { label: 'Modules', path: '/superadmin/modules', icon: Settings },
];

export default function Layout({ children }) {
  const { user, appSettings, pages, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // By default sidebar is MINIMIZED on login
  const [collapsed, setCollapsed] = useState(true);
  // Sub-menus collapsed by default; expand when main menu is clicked
  const [expandedMenu, setExpandedMenu] = useState(null);

  const groupedMenus = useMemo(() => {
    const map = new Map();
    for (const p of pages) {
      // Mobile App menus belong exclusively to the mobile app, not the web portal
      if (p.main_menu === 'Mobile App') continue;
      if (!map.has(p.main_menu)) {
        map.set(p.main_menu, []);
      }
      map.get(p.main_menu).push(p);
    }
    return Array.from(map.entries());
  }, [pages]);

  const handleMainMenuClick = (menuName) => {
    if (collapsed) {
      setCollapsed(false);
      setExpandedMenu(menuName);
    } else {
      setExpandedMenu((prev) => (prev === menuName ? null : menuName));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const companyName = user?.is_superadmin
    ? 'MyOffice Superadmin'
    : appSettings?.company_name || 'MyOffice';

  const companyLogo = appSettings?.logo;
  const userAvatar = user?.profile_image;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!collapsed && <span className="sidebar-title">MyOffice</span>}
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Maximize Sidebar' : 'Minimize Sidebar'}
          >
            <Menu size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {user?.is_superadmin ? (
            SUPERADMIN_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <div className="menu-group" key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) => `menu-item-btn ${isActive ? 'active' : ''}`}
                    title={item.label}
                  >
                    <span className="menu-icon">
                      <Icon size={18} />
                    </span>
                    {!collapsed && <span className="menu-label">{item.label}</span>}
                  </NavLink>
                </div>
              );
            })
          ) : (
            groupedMenus.map(([menuName, subPages]) => {
              const Icon = MENU_ICONS[menuName] || LayoutGrid;
              const isOpen = expandedMenu === menuName;
              const hasActiveChild = subPages.some((sp) => location.pathname.startsWith(sp.route_path));

              return (
                <div className="menu-group" key={menuName}>
                  <button
                    type="button"
                    className={`menu-item-btn ${hasActiveChild ? 'active' : ''}`}
                    onClick={() => handleMainMenuClick(menuName)}
                    title={menuName}
                  >
                    <span className="menu-icon">
                      <Icon size={18} />
                    </span>
                    {!collapsed && (
                      <>
                        <span className="menu-label">{menuName}</span>
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </>
                    )}
                  </button>
                  {!collapsed && isOpen && (
                    <div className="submenu-list">
                      {subPages.map((sp) => (
                        <NavLink
                          key={sp.page_key}
                          to={sp.route_path}
                          className={({ isActive }) => `submenu-link ${isActive ? 'active' : ''}`}
                        >
                          {sp.sub_menu}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </aside>

      <div className={`main-area ${collapsed ? 'collapsed' : ''}`}>
        <header className="navbar">
          <div className="navbar-left">
            {companyLogo ? (
              <img src={companyLogo} alt="Logo" className="navbar-logo" />
            ) : (
              <div
                className="navbar-logo"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#2563eb',
                }}
              >
                M
              </div>
            )}
            <span className="navbar-company-name">{companyName}</span>
          </div>

          <div className="navbar-right">
            <div className="navbar-user">
              <span>{user?.full_name || user?.username}</span>
              {userAvatar ? (
                <img src={userAvatar} alt="Profile" className="navbar-avatar" />
              ) : (
                <div
                  className="navbar-avatar"
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#334155',
                  }}
                >
                  {(user?.full_name || user?.username || 'U')[0].toUpperCase()}
                </div>
              )}
            </div>

            <button
              className="nav-icon-btn"
              title="Notifications"
              onClick={() => navigate('/employee-portal/notification')}
            >
              <Bell size={17} />
            </button>
            <button
              className="nav-icon-btn"
              title="Settings"
              onClick={() => navigate('/account/settings')}
            >
              <Settings size={17} />
            </button>
            <button
              className="nav-icon-btn"
              title="Home"
              onClick={() => navigate(user?.landing_page_route || '/dashboard')}
            >
              <Home size={17} />
            </button>
            <button className="nav-icon-btn danger" title="Logout" onClick={handleLogout}>
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <main className="content-body">{children}</main>
      </div>
    </div>
  );
}
