import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function Layout() {
  // By default sidebar is in minimised state
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  return (
    <div className="app-shell">
      <Navbar />
      <div className="app-body">
        <Sidebar expanded={sidebarExpanded} onToggle={setSidebarExpanded} />
        <main className={`main-content ${sidebarExpanded ? 'sidebar-expanded' : ''}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
