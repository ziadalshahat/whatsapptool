import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailsPage from './pages/CustomerDetailsPage';
import ReconciliationPage from './pages/ReconciliationPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';
import './styles/index.css';
import './styles/reconciliation.css';

const MainApp = () => {
  const { isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [reconcileCustomerId, setReconcileCustomerId] = useState(null);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f2744',
          color: '#ffffff',
          fontFamily: 'Cairo, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            نظام إدارة أرصدة العملاء ومطابقة واتساب
          </div>
          <div style={{ fontSize: '13px', color: '#2dd4bf' }}>جاري التحميل...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // Navigation handlers
  const handleSelectCustomer = (id) => {
    setSelectedCustomerId(id);
    setActiveTab('customer-details');
  };

  const handleQuickReconcile = (id) => {
    setReconcileCustomerId(id);
    setActiveTab('reconciliation');
  };

  const handleTabChange = (tab) => {
    if (tab !== 'customer-details') {
      setSelectedCustomerId(null);
    }
    if (tab !== 'reconciliation') {
      setReconcileCustomerId(null);
    }
    setActiveTab(tab);
  };

  // Titles mapping
  const titles = {
    dashboard: { title: 'لوحة التحكم المالية', subtitle: 'نظرة شاملة ومؤشرات حية للأرصدة والمبيعات والتحصيلات' },
    customers: { title: 'إدارة العملاء والأرصدة', subtitle: 'قائمة العملاء وأرصدتهم الحالية وحركات الحساب' },
    'customer-details': { title: 'كشف حساب تفصيلي', subtitle: 'سجل الحركات المالية والمبيعات والدفعات والتسويات' },
    reconciliation: { title: 'مركز مطابقة أرصدة واتساب', subtitle: 'إرسال وتوثيق مطابقات الأرصدة عبر رابط واتساب المباشر' },
    history: { title: 'سجل مطابقات واتساب', subtitle: 'أرشيف وتوثيق العمليات السابقة وحالات التأكيد' },
    settings: { title: 'الإعدادات والنسخ الاحتياطي', subtitle: 'بيانات المؤسسة، القوالب، وتصدير واسترجاع البيانات' },
  };

  const currentTitle = titles[activeTab] || titles.dashboard;

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />

      <div className="main-wrapper">
        <Navbar
          title={currentTitle.title}
          subtitle={currentTitle.subtitle}
        />

        <main className="content-body">
          {activeTab === 'dashboard' && (
            <DashboardPage
              onNavigateToReconcile={() => setActiveTab('reconciliation')}
              onNavigateToCustomer={handleSelectCustomer}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersPage
              onSelectCustomer={handleSelectCustomer}
              onQuickReconcile={handleQuickReconcile}
            />
          )}

          {activeTab === 'customer-details' && (
            <CustomerDetailsPage
              customerId={selectedCustomerId}
              onBack={() => setActiveTab('customers')}
              onQuickReconcile={handleQuickReconcile}
            />
          )}

          {activeTab === 'reconciliation' && (
            <ReconciliationPage
              preselectedCustomerId={reconcileCustomerId}
            />
          )}

          {activeTab === 'history' && <HistoryPage />}

          {activeTab === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
