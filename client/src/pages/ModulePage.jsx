import React from 'react';
import { Construction } from 'lucide-react';

export default function ModulePage({ moduleName, title, description }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">
            {moduleName} · {description || `Manage ${title.toLowerCase()} records and workflows`}
          </p>
        </div>
      </div>

      <div className="card empty-state" style={{ padding: '56px 24px' }}>
        <Construction size={40} style={{ color: '#4f46e5', marginBottom: 12 }} />
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
          {title} Workspace
        </h3>
        <p style={{ maxWidth: 420, margin: '0 auto', fontSize: 13.5 }}>
          This module route is registered and protected by role-based access control. You can extend
          it with custom tables and workflows as needed.
        </p>
      </div>
    </div>
  );
}
