import React from 'react';
import { Database, Calendar } from 'lucide-react';

export const Navbar = ({ title, subtitle, storageMode }) => {
  const today = new Date().toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="topbar">
      <div className="page-title-box">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="topbar-actions">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            color: '#475569',
            backgroundColor: '#f1f5f9',
            padding: '6px 14px',
            borderRadius: '20px',
          }}
        >
          <Calendar size={14} color="#0d9488" />
          <span>{today}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11px',
            fontWeight: 600,
            padding: '5px 12px',
            borderRadius: '20px',
            backgroundColor: storageMode === 'mongodb' ? '#ecfdf5' : '#f0fdfa',
            color: storageMode === 'mongodb' ? '#047857' : '#0f766e',
            border: `1px solid ${storageMode === 'mongodb' ? '#a7f3d0' : '#ccfbf1'}`,
          }}
        >
          <Database size={13} />
          <span>{storageMode === 'mongodb' ? 'MongoDB متصل' : 'قاعدة بيانات محلية نشطة'}</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
