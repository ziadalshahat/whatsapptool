import React from 'react';
import {
  LayoutDashboard,
  Users,
  MessageSquareText,
  History,
  Settings,
  LogOut,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar = ({ activeTab, onTabChange }) => {
  const { user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'customers', label: 'العملاء والأرصدة', icon: Users },
    {
      id: 'reconciliation',
      label: 'مطابقة أرصدة واتساب',
      icon: MessageSquareText,
      badge: 'الرئيسية',
    },
    { id: 'history', label: 'سجل المطابقات', icon: History },
    { id: 'settings', label: 'الإعدادات والنسخ', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-icon-wrapper">
          <Landmark size={24} />
        </div>
        <div className="brand-info">
          <h1>مطابقة الأرصدة</h1>
          <p>WhatsApp Reconciliation</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`nav-link ${isActive ? 'active' : ''}`}
              onClick={() => onTabChange(item.id)}
            >
              <Icon size={18} />
              <span style={{ flex: 1, textAlign: 'right' }}>{item.label}</span>
              {item.badge && (
                <span
                  style={{
                    backgroundColor: 'rgba(13, 148, 136, 0.2)',
                    color: '#2dd4bf',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '10px',
                    fontWeight: 700,
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-badge">
          <div className="user-profile">
            <div className="user-avatar">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="user-name">{user?.name || 'مدير النظام'}</div>
              <div className="user-role">مشرف عام</div>
            </div>
          </div>
          <button
            className="btn-logout"
            onClick={logout}
            title="تسجيل الخروج"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
