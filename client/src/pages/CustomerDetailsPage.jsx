import React, { useState, useEffect } from 'react';
import api from '../api/client';
import TransactionModal from '../components/TransactionModal';
import AuditModal from '../components/AuditModal';
import { useToast } from '../components/Toast';
import {
  formatCurrency,
  formatPhoneDisplay,
  formatDate,
  getBalanceBadge,
} from '../utils/formatters';
import { exportCustomerStatementPDF } from '../utils/pdfGenerator';
import {
  ArrowRight,
  PlusCircle,
  Download,
  Printer,
  Calendar,
  Building2,
  Phone,
  FileText,
  Edit2,
  Trash2,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';

export const CustomerDetailsPage = ({ customerId, onBack, onQuickReconcile }) => {
  const { addToast } = useToast();
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState(null);
  const [auditTx, setAuditTx] = useState(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  const fetchCustomerData = async () => {
    try {
      setLoading(true);
      const [custRes, txRes, setRes] = await Promise.all([
        api.getCustomerById(customerId),
        api.getTransactions(customerId, { startDate, endDate, type: typeFilter }),
        api.getSettings(),
      ]);

      if (custRes.success) setCustomer(custRes.data);
      if (txRes.success) setTransactions(txRes.data);
      if (setRes.success) setSettings(setRes.data);
    } catch (err) {
      addToast(err.message || 'خطأ في جلب بيانات العميل', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId) {
      fetchCustomerData();
    }
  }, [customerId, startDate, endDate, typeFilter]);

  const handleDeleteTransaction = async (tx) => {
    const reason = window.prompt('يرجى كتابة سبب حذف هذه المعاملة (إلزامي للتوثيق في سجل التدقيق):');
    if (reason === null) return;
    if (!reason.trim()) {
      addToast('سبب الحذف إلزامي لضمان النزاهة المالية والتدقيق', 'error');
      return;
    }

    try {
      await api.deleteTransaction(tx._id, reason);
      addToast('تم حذف المعاملة وتوثيق ذلك في سجل التدقيق', 'success');
      fetchCustomerData();
    } catch (err) {
      addToast(err.message || 'فشل حذف المعاملة', 'error');
    }
  };

  const handlePrintPDF = () => {
    if (!customer) return;
    exportCustomerStatementPDF(customer, transactions, settings);
  };

  const handleExportExcel = () => {
    window.open(`/api/customers/${customerId}/transactions/export-excel`, '_blank');
  };

  if (loading && !customer) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
        <RefreshCw className="spin" size={32} style={{ margin: '0 auto 12px' }} />
        <div>جاري تحميل بيانات كشف الحساب...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <p>العميل غير موجود</p>
        <button className="btn btn-secondary" onClick={onBack}>العودة للعملاء</button>
      </div>
    );
  }

  const badge = getBalanceBadge(customer.currentBalance);

  return (
    <div>
      {/* Top Header & Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowRight size={16} />
            <span>رجوع لقائمة العملاء</span>
          </button>

          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f2744' }}>
              كشف حساب: {customer.name}
            </h2>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              تاريخ فتح الحساب: {formatDate(customer.createdAt)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className="btn btn-teal"
            onClick={() => {
              setTxToEdit(null);
              setIsTxModalOpen(true);
            }}
          >
            <PlusCircle size={16} />
            <span>تسجيل معاملة مالية</span>
          </button>

          <button
            className="btn btn-whatsapp"
            onClick={() => onQuickReconcile(customer._id)}
          >
            <MessageSquare size={16} />
            <span>مطابقة عبر واتساب</span>
          </button>

          <button className="btn btn-secondary" onClick={handlePrintPDF}>
            <Printer size={16} />
            <span>طباعة / PDF</span>
          </button>

          <button className="btn btn-secondary" onClick={handleExportExcel}>
            <Download size={16} />
            <span>إكسل</span>
          </button>
        </div>
      </div>

      {/* Customer Info Card & Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 2fr',
          gap: '20px',
          marginBottom: '24px',
        }}
      >
        {/* Info */}
        <div className="card" style={{ padding: '20px' }}>
          <h4 style={{ fontSize: '15px', color: '#0f2744', marginBottom: '14px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
            بيانات الاتصال والحساب
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>رقم الواتساب:</span>
              <span dir="ltr" style={{ fontWeight: 600 }}>{formatPhoneDisplay(customer.rawPhone || customer.phone)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>الشركة أو المحل:</span>
              <strong>{customer.companyName || '-'}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>الرصيد الافتتاحي:</span>
              <span>{formatCurrency(customer.openingBalance)}</span>
            </div>

            {customer.notes && (
              <div style={{ marginTop: '6px', background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', fontSize: '12px' }}>
                <strong style={{ color: '#475569' }}>ملاحظات: </strong>
                {customer.notes}
              </div>
            )}
          </div>
        </div>

        {/* Financial Aggregates */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
          }}
        >
          <div className="stat-card" style={{ flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>إجمالي البضاعة (المشتريات)</div>
            <div style={{ fontSize: '19px', fontWeight: 800, color: '#dc2626' }}>
              {formatCurrency(customer.totalGoods)}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>يزيد من دين العميل</div>
          </div>

          <div className="stat-card" style={{ flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>إجمالي المدفوعات المسددة</div>
            <div style={{ fontSize: '19px', fontWeight: 800, color: '#059669' }}>
              {formatCurrency(customer.totalPayments)}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>يخصم من دين العميل</div>
          </div>

          <div
            className="stat-card"
            style={{
              flexDirection: 'column',
              justifyContent: 'center',
              backgroundColor: customer.currentBalance > 0 ? '#fef2f2' : customer.currentBalance < 0 ? '#ecfdf5' : '#ffffff',
              borderColor: customer.currentBalance > 0 ? '#fecaca' : customer.currentBalance < 0 ? '#a7f3d0' : '#e2e8f0',
            }}
          >
            <div style={{ fontSize: '12px', color: '#475569', marginBottom: '4px' }}>الرصيد النهائي المستحق</div>
            <div
              style={{
                fontSize: '22px',
                fontWeight: 800,
                color: customer.currentBalance > 0 ? '#b91c1c' : customer.currentBalance < 0 ? '#047857' : '#0f2744',
              }}
            >
              {formatCurrency(customer.currentBalance)}
            </div>
            <div style={{ marginTop: '4px' }}>
              <span className={`badge ${badge.className}`}>{badge.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Ledger Filters */}
      <div
        className="filter-bar"
        style={{
          background: '#ffffff',
          padding: '14px 20px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <span style={{ color: '#64748b' }}>من تاريخ:</span>
            <input
              type="date"
              className="form-control"
              style={{ width: '150px', padding: '6px 10px' }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <span style={{ color: '#64748b' }}>إلى تاريخ:</span>
            <input
              type="date"
              className="form-control"
              style={{ width: '150px', padding: '6px 10px' }}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <span style={{ color: '#64748b' }}>نوع المعاملة:</span>
            <select
              className="form-control"
              style={{ width: '150px', padding: '6px 10px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">جميع الحركات</option>
              <option value="SALE">بضاعة ومبيعات فقط</option>
              <option value="PAYMENT">دفعات مسددة فقط</option>
              <option value="ADJUSTMENT">تسويات أرصدة فقط</option>
            </select>
          </div>

          {(startDate || endDate || typeFilter) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setTypeFilter('');
              }}
            >
              إلغاء الفلاتر
            </button>
          )}
        </div>
      </div>

      {/* Transaction History Ledger */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="card-header">
          <div className="card-title">
            <FileText size={18} color="#0f2744" />
            <span>سجل المعاملات وكشف الحساب التراكمي ({transactions.length} حركة)</span>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '100px' }}>التاريخ</th>
                <th>نوع الحركة والبيان</th>
                <th style={{ color: '#dc2626' }}>مدين (بضاعة +)</th>
                <th style={{ color: '#059669' }}>دائن (دفعة -)</th>
                <th>الرصيد التراكمي بعد المعاملة</th>
                <th style={{ textAlign: 'center' }}>التدقيق والإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {/* Opening Balance Row */}
              <tr style={{ backgroundColor: '#f8fafc', fontWeight: 600 }}>
                <td>{formatDate(customer.createdAt)}</td>
                <td>
                  <strong>رصيد افتتاحي مسجل</strong>
                </td>
                <td style={{ color: '#dc2626' }}>
                  {customer.openingBalance > 0 ? formatCurrency(customer.openingBalance) : '-'}
                </td>
                <td style={{ color: '#059669' }}>
                  {customer.openingBalance < 0 ? formatCurrency(Math.abs(customer.openingBalance)) : '-'}
                </td>
                <td style={{ fontWeight: 800 }}>
                  {formatCurrency(customer.openingBalance)}
                </td>
                <td style={{ textAlign: 'center', color: '#94a3b8', fontSize: '11px' }}>
                  رصيد سابق
                </td>
              </tr>

              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                    لا توجد حركات مالية مطابقة للبحث
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  let isSale = tx.type === 'SALE';
                  let isPayment = tx.type === 'PAYMENT';
                  let isAdj = tx.type === 'ADJUSTMENT';

                  let debit = isSale ? tx.amount : isAdj && tx.adjustmentSign !== -1 ? tx.amount : null;
                  let credit = isPayment ? tx.amount : isAdj && tx.adjustmentSign === -1 ? tx.amount : null;

                  return (
                    <tr key={tx._id}>
                      <td>{formatDate(tx.date)}</td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {isSale && (
                            <span className="badge badge-debt">
                              <ArrowUpRight size={12} /> بضاعة
                            </span>
                          )}
                          {isPayment && (
                            <span className="badge badge-credit">
                              <ArrowDownLeft size={12} /> سداد ({tx.paymentMethod || 'نقدي'})
                            </span>
                          )}
                          {isAdj && (
                            <span className="badge badge-zero">
                              تسوية ({tx.adjustmentSign === -1 ? 'خصم وتخفيض' : 'إضافة وزيادة'})
                            </span>
                          )}
                          <span style={{ fontWeight: 600 }}>{tx.description || '-'}</span>
                        </div>

                        {tx.reasonForAdjustment && (
                          <div style={{ fontSize: '11px', color: '#b45309', marginTop: '2px' }}>
                            <strong>سبب التسوية: </strong> {tx.reasonForAdjustment}
                          </div>
                        )}
                      </td>

                      <td style={{ fontWeight: 700, color: '#dc2626' }}>
                        {debit ? formatCurrency(debit) : '-'}
                      </td>

                      <td style={{ fontWeight: 700, color: '#059669' }}>
                        {credit ? formatCurrency(credit) : '-'}
                      </td>

                      <td style={{ fontWeight: 800, fontSize: '14px' }}>
                        {tx.balanceAfter !== undefined ? formatCurrency(tx.balanceAfter) : '-'}
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <button
                            className="btn btn-secondary btn-icon"
                            title="عرض سجل التدقيق والتتبع"
                            onClick={() => {
                              setAuditTx(tx);
                              setIsAuditModalOpen(true);
                            }}
                          >
                            <History size={14} />
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title="تعديل المعاملة"
                            onClick={() => {
                              setTxToEdit(tx);
                              setIsTxModalOpen(true);
                            }}
                          >
                            <Edit2 size={14} />
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title="حذف المعاملة"
                            onClick={() => handleDeleteTransaction(tx)}
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        customerId={customer._id}
        transactionToEdit={txToEdit}
        onSuccess={fetchCustomerData}
      />

      {/* Audit History Modal */}
      <AuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        transaction={auditTx}
      />
    </div>
  );
};

export default CustomerDetailsPage;
