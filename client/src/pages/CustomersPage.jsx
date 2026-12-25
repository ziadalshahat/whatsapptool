import React, { useState, useEffect } from 'react';
import api from '../api/client';
import CustomerModal from '../components/CustomerModal';
import ImportExcelModal from '../components/ImportExcelModal';
import { useToast } from '../components/Toast';
import {
  formatCurrency,
  formatPhoneDisplay,
  formatDate,
  getBalanceBadge,
} from '../utils/formatters';
import {
  UserPlus,
  Search,
  FileSpreadsheet,
  Download,
  Eye,
  Edit2,
  Archive,
  ArchiveRestore,
  Trash2,
  MessageSquare,
  RefreshCw,
  Building2,
  ExternalLink,
} from 'lucide-react';

export const CustomersPage = ({ onSelectCustomer, onQuickReconcile }) => {
  const { addToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, debt, credit, zero
  const [isArchivedView, setIsArchivedView] = useState(false);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const params = {
        search: search.trim(),
        isArchived: isArchivedView,
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const res = await api.getCustomers(params);
      if (res.success) {
        setCustomers(res.data);
      }
    } catch (err) {
      addToast(err.message || 'فشل جلب العملاء', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [statusFilter, isArchivedView]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCustomers();
  };

  const handleToggleArchive = async (customer) => {
    const actionName = customer.isArchived ? 'استعادة' : 'أرشفة';
    if (!window.confirm(`هل أنت متأكد من ${actionName} العميل "${customer.name}"؟`)) {
      return;
    }

    try {
      await api.toggleArchiveCustomer(customer._id, !customer.isArchived);
      addToast(`تم ${actionName} العميل بنجاح`, 'success');
      fetchCustomers();
    } catch (err) {
      addToast(err.message || 'فشلت العملية', 'error');
    }
  };

  const handleDelete = async (customer) => {
    if (
      !window.confirm(
        `تحذير: سيتم حذف العميل "${customer.name}" وكافة معاملاته وسجلاته نهائياً. هل أنت متأكد؟`
      )
    ) {
      return;
    }

    try {
      await api.deleteCustomer(customer._id);
      addToast('تم حذف العميل نهائياً', 'success');
      fetchCustomers();
    } catch (err) {
      addToast(err.message || 'فشل حذف العميل', 'error');
    }
  };

  const handleExportExcel = () => {
    window.open('/api/customers/export-excel', '_blank');
  };

  return (
    <div>
      {/* Action Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className="btn btn-teal"
            onClick={() => {
              setCustomerToEdit(null);
              setIsModalOpen(true);
            }}
          >
            <UserPlus size={16} />
            <span>إضافة عميل جديد</span>
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => setIsImportModalOpen(true)}
          >
            <FileSpreadsheet size={16} />
            <span>استيراد من إكسل</span>
          </button>

          <button className="btn btn-secondary" onClick={handleExportExcel}>
            <Download size={16} />
            <span>تصدير إكسل</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className={`btn btn-sm ${isArchivedView ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setIsArchivedView(!isArchivedView)}
          >
            {isArchivedView ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            <span>{isArchivedView ? 'عرض العملاء النشطين' : 'عرض الأرشيف'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="filter-bar">
        <form onSubmit={handleSearchSubmit} className="search-box">
          <input
            type="text"
            placeholder="بحث بالاسم أو رقم الهاتف أو الشركة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Search size={16} className="search-icon" />
        </form>

        <div className="filter-tabs">
          <button
            className={`filter-tab ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            الكل
          </button>
          <button
            className={`filter-tab ${statusFilter === 'debt' ? 'active' : ''}`}
            onClick={() => setStatusFilter('debt')}
          >
            مدينون فقط (عليهم مبالغ)
          </button>
          <button
            className={`filter-tab ${statusFilter === 'credit' ? 'active' : ''}`}
            onClick={() => setStatusFilter('credit')}
          >
            دائنون (لهم رصيد)
          </button>
          <button
            className={`filter-tab ${statusFilter === 'zero' ? 'active' : ''}`}
            onClick={() => setStatusFilter('zero')}
          >
            متزنون (صفر)
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>اسم العميل</th>
                <th>رقم الواتساب</th>
                <th>الشركة / المحل</th>
                <th>الرصيد الافتتاحي</th>
                <th>إجمالي المشتريات</th>
                <th>إجمالي المدفوعات</th>
                <th>الرصيد الحالي</th>
                <th>حالة الحساب</th>
                <th style={{ textAlign: 'center' }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                    <RefreshCw className="spin" size={20} style={{ margin: '0 auto 8px' }} />
                    <div>جاري تحميل بيانات العملاء...</div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '50px', color: '#94a3b8' }}>
                    لا يوجد عملاء يطابقون خيارات البحث الحالية
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const badge = getBalanceBadge(c.currentBalance);
                  return (
                    <tr key={c._id}>
                      <td>
                        <button
                          onClick={() => onSelectCustomer(c._id)}
                          style={{
                            background: 'transparent',
                            fontWeight: 700,
                            color: '#0f2744',
                            textAlign: 'right',
                            display: 'block',
                          }}
                        >
                          {c.name}
                        </button>
                        {c.notes && (
                          <div style={{ fontSize: '11px', color: '#64748b', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.notes}
                          </div>
                        )}
                      </td>

                      <td dir="ltr" style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                        {formatPhoneDisplay(c.rawPhone || c.phone)}
                      </td>

                      <td>
                        {c.companyName ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#475569' }}>
                            <Building2 size={13} />
                            {c.companyName}
                          </span>
                        ) : (
                          <span style={{ color: '#cbd5e1' }}>-</span>
                        )}
                      </td>

                      <td>{formatCurrency(c.openingBalance)}</td>
                      <td style={{ color: '#dc2626' }}>{formatCurrency(c.totalGoods)}</td>
                      <td style={{ color: '#059669' }}>{formatCurrency(c.totalPayments)}</td>

                      <td style={{ fontWeight: 800, fontSize: '14px' }}>
                        {formatCurrency(c.currentBalance)}
                      </td>

                      <td>
                        <span className={`badge ${badge.className}`}>{badge.label}</span>
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <button
                            className="btn btn-secondary btn-icon"
                            title="عرض كشف الحساب والمعاملات"
                            onClick={() => onSelectCustomer(c._id)}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title="مطابقة حساب العميل عبر واتساب"
                            onClick={() => onQuickReconcile(c._id)}
                            style={{ color: '#0d9488' }}
                          >
                            <MessageSquare size={15} />
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title="تعديل بيانات العميل"
                            onClick={() => {
                              setCustomerToEdit(c);
                              setIsModalOpen(true);
                            }}
                          >
                            <Edit2 size={15} />
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title={c.isArchived ? 'استعادة من الأرشيف' : 'أرشفة العميل'}
                            onClick={() => handleToggleArchive(c)}
                          >
                            {c.isArchived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                          </button>

                          <button
                            className="btn btn-secondary btn-icon"
                            title="حذف العميل نهائياً"
                            onClick={() => handleDelete(c)}
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={15} />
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

      {/* Customer Create / Edit Modal */}
      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        customerToEdit={customerToEdit}
        onSuccess={fetchCustomers}
      />

      {/* Excel Import Modal */}
      <ImportExcelModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={fetchCustomers}
      />
    </div>
  );
};

export default CustomersPage;
