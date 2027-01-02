import React from 'react';
import { Construction } from 'lucide-react';

export default function PlaceholderPage({ mainMenu, subMenu }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{subMenu}</h1>
          <p className="page-subtitle">{mainMenu}</p>
        </div>
      </div>
      <div className="card">
        <div className="card-body empty-state">
          <Construction size={38} style={{ color: 'var(--primary)', marginBottom: 12 }} />
          <h3 style={{ color: 'var(--text)', marginBottom: 6 }}>{subMenu} Module</h3>
          <p style={{ fontSize: 13 }}>
            This page is registered in the RBAC menu and ready for detailed feature implementation.
          </p>
        </div>
      </div>
    </div>
  );
}
