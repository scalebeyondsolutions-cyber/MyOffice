import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function DynamicIcon({ name, size = 18 }) {
  const Icon = (name && Icons[name]) || Icons.Circle;
  return <Icon size={size} />;
}

export default function Sidebar({ expanded, onToggle }) {
  const { menus } = useAuth();
  const location = useLocation();
  // Submenus are minimised (collapsed) by default
  const [openMenuId, setOpenMenuId] = useState(null);

  const handleMainClick = (menuId) => {
    if (!expanded) {
      onToggle(true);
      setOpenMenuId(menuId);
      return;
    }
    setOpenMenuId((prev) => (prev === menuId ? null : menuId));
  };

  return (
    <aside className={`sidebar ${expanded ? 'expanded' : ''}`}>
      <div className="sidebar-toggle-bar">
        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={() => onToggle(!expanded)}
          title={expanded ? 'Minimise Sidebar' : 'Maximise Sidebar'}
          aria-label={expanded ? 'Minimise Sidebar' : 'Maximise Sidebar'}
        >
          {expanded ? <Icons.PanelLeftClose size={18} /> : <Icons.PanelLeftOpen size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {menus.map((main) => {
          const isOpen = expanded && openMenuId === main.id;
          const hasActiveChild = main.children?.some((sub) =>
            location.pathname.startsWith(sub.path)
          );

          return (
            <div key={main.id} className="sidebar-group">
              <button
                type="button"
                className={`sidebar-main-btn ${hasActiveChild ? 'active' : ''}`}
                onClick={() => handleMainClick(main.id)}
                title={!expanded ? main.name : undefined}
              >
                <DynamicIcon name={main.icon} size={18} />
                {expanded && (
                  <>
                    <span className="sidebar-main-label">{main.name}</span>
                    {main.children?.length > 0 &&
                      (isOpen ? (
                        <Icons.ChevronDown size={15} />
                      ) : (
                        <Icons.ChevronRight size={15} />
                      ))}
                  </>
                )}
              </button>

              {isOpen && main.children?.length > 0 && (
                <div className="sidebar-submenu">
                  {main.children.map((sub) => (
                    <NavLink
                      key={sub.id}
                      to={sub.path}
                      className={({ isActive }) =>
                        `sidebar-sub-link ${isActive ? 'active' : ''}`
                      }
                    >
                      <DynamicIcon name={sub.icon} size={14} />
                      <span>{sub.name}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
