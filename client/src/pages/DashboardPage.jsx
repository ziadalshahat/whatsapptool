import React, { useState, useEffect } from 'react';
import api from '../api/client';
import StatCard from '../components/StatCard';
import { formatCurrency, formatDate, formatDateTime, formatPhoneDisplay, getBalanceBadge } from '../utils/formatters';
import {
  Users,
  TrendingUp,
  CreditCard,
  PackageCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';

export const DashboardPage = ({ onNavigateToReconcile, onNavigateToCustomer }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboard();
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading && !data) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
        <RefreshCw className="spin" size={32} style={{ margin: '0 auto 12px' }} />
        <div>جاري تحميل المؤشرات والبيانات المالية...</div>
      </div>
    );
  }

  const stats = data || {};
  const totalBalances = (stats.totalOutstanding || 0) + (stats.totalCustomerCredit || 0);
  const debtPercentage = totalBalances > 0 ? Math.round(((stats.totalOutstanding || 0) / totalBalances) * 100) : 0;

  return (
    <div>
      {/* Top Action Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f2744 0%, #1a365d 100%)',
          borderRadius: '14px',
          padding: '24px 28px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          boxShadow: '0 4px 15px rgba(15, 39, 68, 0.15)',
        }}
      >
        <div>
          <h2 style={{ fontSize: '20px', color: '#ffffff', marginBottom: '6px' }}>
            نظام مطابقة ومتابعة أرصدة العملاء
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8' }}>
            إجمالي الأرصدة القائمة المستحقة: <strong style={{ color: '#2dd4bf' }}>{formatCurrency(stats.totalOutstanding)}</strong> عبر {stats.inDebtCount || 0} عملاء مدينين
          </p>
        </div>

        <button
          className="btn btn-teal"
          onClick={onNavigateToReconcile}
          style={{ padding: '12px 20px', fontSize: '14px' }}
        >
          <ExternalLink size={16} />
          <span>بدء مطابقة واتساب الآن</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        <StatCard
          title="إجمالي العملاء"
          value={stats.totalCustomers || 0}
          subText={`${stats.inDebtCount || 0} مدين | ${stats.zeroCount || 0} متزن | ${stats.creditCount || 0} دائن`}
          icon={Users}
          theme="navy"
        />

        <StatCard
          title="إجمالي الأرصدة المستحقة (مديونية)"
          value={formatCurrency(stats.totalOutstanding)}
          subText="مبالغ مطلوب تحصيلها من العملاء"
          icon={AlertCircle}
          theme="red"
        />

        <StatCard
          title="إجمالي البضاعة والمبيعات"
          value={formatCurrency(stats.totalGoodsSold)}
          subText="إجمالي حركات التوريد المسجلة"
          icon={PackageCheck}
          theme="teal"
        />

        <StatCard
          title="إجمالي المدفوعات المستلمة"
          value={formatCurrency(stats.totalPaymentsReceived)}
          subText="مجموع السدادات والتحويلات النقدية"
          icon={CreditCard}
          theme="green"
        />
      </div>

      {/* Breakdown Bar & Ratios */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <div className="card-title">
            <TrendingUp size={18} color="#0d9488" />
            <span>توزيع أرصدة العملاء وحالات الحساب</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchDashboard}>
            <RefreshCw size={14} /> تحديث
          </button>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px' }}>
            <span>
              عملاء مدينون: <strong>{stats.inDebtCount || 0}</strong> ({formatCurrency(stats.totalOutstanding)})
            </span>
            <span>
              عملاء دائنون (لهم رصيد): <strong>{stats.creditCount || 0}</strong> ({formatCurrency(stats.totalCustomerCredit)})
            </span>
            <span>
              عملاء مصفّرون: <strong>{stats.zeroCount || 0}</strong>
            </span>
          </div>

          <div style={{ height: '10px', backgroundColor: '#e2e8f0', borderRadius: '5px', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${debtPercentage}%`, backgroundColor: '#dc2626' }} title="مدين" />
            <div style={{ width: `${100 - debtPercentage}%`, backgroundColor: '#059669' }} title="دائن أو متزن" />
          </div>
        </div>
      </div>

      {/* Two Columns: Recent Transactions & Recent Reconciliations */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '24px' }}>
        {/* Recent Financial Transactions */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <PackageCheck size={18} color="#0f2744" />
              <span>آخر الحركات والمعاملات المالية</span>
            </div>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>النوع</th>
                  <th>المبلغ</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {(!stats.recentTransactions || stats.recentTransactions.length === 0) ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                      لا توجد معاملات مسجلة بعد
                    </td>
                  </tr>
                ) : (
                  stats.recentTransactions.map((tx) => (
                    <tr
                      key={tx._id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onNavigateToCustomer(tx.customerId._id || tx.customerId)}
                    >
                      <td>
                        <strong>{tx.customerName}</strong>
                      </td>
                      <td>
                        {tx.type === 'SALE' && (
                          <span className="badge badge-debt">
                            <ArrowUpRight size={12} /> بضاعة
                          </span>
                        )}
                        {tx.type === 'PAYMENT' && (
                          <span className="badge badge-credit">
                            <ArrowDownLeft size={12} /> دفعة
                          </span>
                        )}
                        {tx.type === 'ADJUSTMENT' && (
                          <span className="badge badge-zero">
                            تسوية
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {formatCurrency(tx.amount)}
                      </td>
                      <td style={{ fontSize: '11px', color: '#64748b' }}>
                        {formatDate(tx.date)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent WhatsApp Reconciliations */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <CheckCircle2 size={18} color="#0d9488" />
              <span>آخر عمليات مطابقة واتساب</span>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={onNavigateToReconcile}
            >
              عرض الكل
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>الرصيد المطابق</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {(!stats.recentReconciliations || stats.recentReconciliations.length === 0) ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                      لا توجد مطابقات حديثة
                    </td>
                  </tr>
                ) : (
                  stats.recentReconciliations.map((rec) => (
                    <tr key={rec._id}>
                      <td>
                        <div>
                          <strong>{rec.customerName}</strong>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }} dir="ltr">
                          {formatPhoneDisplay(rec.phone)}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {formatCurrency(rec.balanceAtTime)}
                      </td>
                      <td>
                        {rec.status === 'CONFIRMED' && (
                          <span className="badge status-confirmed">تم الإرسال</span>
                        )}
                        {rec.status === 'OPENED' && (
                          <span className="badge status-opened">فتح واتساب</span>
                        )}
                        {rec.status === 'PENDING' && (
                          <span className="badge status-pending">انتظار</span>
                        )}
                        {rec.status === 'SKIPPED' && (
                          <span className="badge status-skipped">تخطي</span>
                        )}
                      </td>
                      <td style={{ fontSize: '11px', color: '#64748b' }}>
                        {formatDateTime(rec.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
