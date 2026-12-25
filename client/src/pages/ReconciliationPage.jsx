import React, { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import ReconciliationSenderModal from '../components/ReconciliationSenderModal';
import { useToast } from '../components/Toast';
import {
  formatCurrency,
  formatPhoneDisplay,
  getBalanceBadge,
} from '../utils/formatters';
import {
  MessageSquareText,
  Send,
  CheckSquare,
  Square,
  Search,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Eye,
  Info,
  CheckCircle,
  HelpCircle,
  Clock,
} from 'lucide-react';

export const ReconciliationPage = ({ preselectedCustomerId }) => {
  const { addToast } = useToast();
  const textareaRef = useRef(null);

  const [customers, setCustomers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('debt'); // default to 'debt' as those are usually reconciled
  const [settings, setSettings] = useState({});

  // Template State
  const defaultArabicTemplate = `السلام عليكم أستاذ {customer_name}،

نرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا.

رصيد حسابكم الحالي: {balance} جنيه.

برجاء مراجعة الحساب وإبلاغنا في حالة وجود أي اختلاف.

شاكرين حسن تعاونكم.`;

  const [template, setTemplate] = useState(defaultArabicTemplate);
  const [previewCustomer, setPreviewCustomer] = useState(null);

  // Sequential Sender Modal State
  const [isSenderOpen, setIsSenderOpen] = useState(false);
  const [preparedItems, setPreparedItems] = useState([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [custRes, setRes] = await Promise.all([
        api.getCustomers({ search: search.trim(), isArchived: false }),
        api.getSettings(),
      ]);

      if (custRes.success) {
        setCustomers(custRes.data);
        if (preselectedCustomerId) {
          setSelectedIds([preselectedCustomerId]);
          const found = custRes.data.find((c) => c._id === preselectedCustomerId);
          if (found) setPreviewCustomer(found);
        } else if (custRes.data.length > 0) {
          // Default preview first customer
          setPreviewCustomer(custRes.data[0]);
        }
      }

      if (setRes.success && setRes.data) {
        setSettings(setRes.data);
        if (setRes.data.defaultTemplate) {
          setTemplate(setRes.data.defaultTemplate);
        }
      }
    } catch (err) {
      addToast(err.message || 'فشل جلب البيانات', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  // Filtered customers based on balanceFilter tab
  const filteredCustomers = customers.filter((c) => {
    if (balanceFilter === 'debt') return c.currentBalance > 0;
    if (balanceFilter === 'credit') return c.currentBalance < 0;
    if (balanceFilter === 'zero') return c.currentBalance === 0;
    return true; // 'all'
  });

  // Selection handlers
  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => {
      const isSelected = prev.includes(id);
      const newSel = isSelected ? prev.filter((item) => item !== id) : [...prev, id];
      // Update preview
      const target = customers.find((c) => c._id === id);
      if (target) setPreviewCustomer(target);
      return newSel;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c._id));
      if (filteredCustomers.length > 0) {
        setPreviewCustomer(filteredCustomers[0]);
      }
    }
  };

  // Variable insertion into template
  const insertVariable = (varName) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = template;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);

    setTemplate(before + varName + after);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + varName.length, start + varName.length);
    }, 50);
  };

  // Compile preview message
  const compilePreviewMessage = (cust) => {
    if (!cust) return 'يرجى اختيار عميل لعرض المعاينة المباشرة';

    const formattedBal = Number(cust.currentBalance || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const dateStr = new Date().toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    return template
      .replace(/\{customer_name\}/g, cust.name)
      .replace(/\{balance\}/g, formattedBal)
      .replace(/\{company_name\}/g, settings.companyName || 'مؤسسة التجارة والخدمات')
      .replace(/\{date\}/g, dateStr);
  };

  // Launch Sequential Sender
  const handleStartSequentialReconciliation = async () => {
    if (selectedIds.length === 0) {
      addToast('يرجى اختيار عميل واحد على الأقل للمطابقة', 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.prepareReconciliation(selectedIds, template);
      if (res.success && res.data.length > 0) {
        setPreparedItems(res.data);
        setIsSenderOpen(true);
      }
    } catch (err) {
      addToast(err.message || 'فشل إعداد رسائل المطابقة', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Single Quick Send
  const handleSingleReconcile = async (customer) => {
    try {
      const res = await api.prepareReconciliation([customer._id], template);
      if (res.success && res.data.length > 0) {
        setPreparedItems(res.data);
        setIsSenderOpen(true);
      }
    } catch (err) {
      addToast(err.message || 'خطأ في فتح مطابقة العميل', 'error');
    }
  };

  // Selected totals
  const selectedCustomers = customers.filter((c) => selectedIds.includes(c._id));
  const selectedTotalBalance = selectedCustomers.reduce(
    (sum, c) => sum + Number(c.currentBalance || 0),
    0
  );

  return (
    <div>
      {/* Top Description Alert */}
      <div
        style={{
          background: '#f0fdfa',
          border: '1px solid #ccfbf1',
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: '#0d9488',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MessageSquareText size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', color: '#0f766e', fontWeight: 700 }}>
              مركز مطابقة حسابات العملاء عبر واتساب (WhatsApp Click-to-Chat)
            </h3>
            <p style={{ fontSize: '12px', color: '#134e4a', margin: 0 }}>
              توليد رسائل مطابقة مخصصة برابط واتساب المباشر والتأكيد اليدوي لضمان صحة الأرصدة
            </p>
          </div>
        </div>

        <div style={{ fontSize: '12px', color: '#0f766e', fontWeight: 600 }}>
          نظام الإرسال: رابط مباشر wa.me (لا يتطلب WhatsApp Business API)
        </div>
      </div>

      {/* Selected Action Bar */}
      {selectedIds.length > 0 && (
        <div className="selection-bar">
          <div className="selection-metrics">
            <div className="sel-metric">
              <span className="sel-label">العملاء المختارون:</span>
              <span className="sel-val highlight">
                {selectedIds.length} من أصل {filteredCustomers.length}
              </span>
            </div>

            <div className="sel-metric">
              <span className="sel-label">إجمالي رصيد المحددين:</span>
              <span className="sel-val">{formatCurrency(selectedTotalBalance)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedIds([])}
              style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.3)' }}
            >
              إلغاء التحديد
            </button>

            <button
              className="btn btn-teal"
              onClick={handleStartSequentialReconciliation}
              style={{ padding: '10px 20px', fontSize: '14px', fontWeight: 700 }}
            >
              <Send size={16} />
              <span>بدء معالج المطابقة المتسلسل ({selectedIds.length} عميل)</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Grid: Left = Table & Filter, Right = Template & Preview */}
      <div className="reconcile-grid">
        {/* Left Column: Customers Table */}
        <div>
          {/* Filter & Search */}
          <div className="filter-bar">
            <div className="search-box">
              <input
                type="text"
                placeholder="تصفية العملاء بالاسم أو الهاتف أو الشركة..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search size={16} className="search-icon" />
            </div>

            <div className="filter-tabs">
              <button
                className={`filter-tab ${balanceFilter === 'debt' ? 'active' : ''}`}
                onClick={() => setBalanceFilter('debt')}
              >
                مدينون فقط (عليهم مبالغ)
              </button>
              <button
                className={`filter-tab ${balanceFilter === 'all' ? 'active' : ''}`}
                onClick={() => setBalanceFilter('all')}
              >
                كافة العملاء
              </button>
              <button
                className={`filter-tab ${balanceFilter === 'credit' ? 'active' : ''}`}
                onClick={() => setBalanceFilter('credit')}
              >
                دائنون
              </button>
              <button
                className={`filter-tab ${balanceFilter === 'zero' ? 'active' : ''}`}
                onClick={() => setBalanceFilter('zero')}
              >
                متزنون (صفر)
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={handleSelectAll}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  {selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0 ? (
                    <>
                      <CheckSquare size={16} color="#0d9488" />
                      <span>إلغاء تحديد الكل</span>
                    </>
                  ) : (
                    <>
                      <Square size={16} />
                      <span>تحديد الكل ({filteredCustomers.length})</span>
                    </>
                  )}
                </button>
              </div>

              <div style={{ fontSize: '13px', color: '#64748b' }}>
                انقر على أي صف لمعاينة الرسالة الخاصة بالعميل
              </div>
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>اختيار</th>
                    <th>اسم العميل</th>
                    <th>رقم الواتساب</th>
                    <th>الرصيد الحالي</th>
                    <th>الحالة</th>
                    <th style={{ textAlign: 'center' }}>إجراء سريع</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                        <RefreshCw className="spin" size={20} style={{ margin: '0 auto 8px' }} />
                        <div>جاري تحميل قائمة المطابقة...</div>
                      </td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                        لا يوجد عملاء يطابقون التصفية الحالية
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const isSelected = selectedIds.includes(c._id);
                      const isPreviewing = previewCustomer && previewCustomer._id === c._id;
                      const badge = getBalanceBadge(c.currentBalance);

                      return (
                        <tr
                          key={c._id}
                          className={`${isSelected ? 'selected' : ''}`}
                          style={{
                            backgroundColor: isPreviewing ? '#f0fdfa' : undefined,
                            cursor: 'pointer',
                          }}
                          onClick={() => setPreviewCustomer(c)}
                        >
                          <td
                            style={{ textAlign: 'center' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSelect(c._id);
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#0d9488' }}
                            />
                          </td>

                          <td>
                            <strong>{c.name}</strong>
                            {c.companyName && (
                              <div style={{ fontSize: '11px', color: '#64748b' }}>
                                {c.companyName}
                              </div>
                            )}
                          </td>

                          <td dir="ltr" style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                            {formatPhoneDisplay(c.rawPhone || c.phone)}
                          </td>

                          <td style={{ fontWeight: 800 }}>
                            {formatCurrency(c.currentBalance)}
                          </td>

                          <td>
                            <span className={`badge ${badge.className}`}>{badge.shortLabel}</span>
                          </td>

                          <td style={{ textAlign: 'center' }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSingleReconcile(c);
                              }}
                              style={{ color: '#0d9488', fontSize: '11px', padding: '4px 8px' }}
                              title="فتح واتساب بمطابقة هذا العميل فوراً"
                            >
                              <ExternalLink size={12} />
                              <span>إرسال واتساب</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Template Editor & Realtime Preview */}
        <div>
          {/* Template Editor */}
          <div className="template-box">
            <div className="template-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={16} color="#0d9488" />
                <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f2744' }}>
                  محرر قالب رسالة المطابقة
                </h4>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setTemplate(defaultArabicTemplate)}
                style={{ fontSize: '11px' }}
              >
                استعادة الافتراضي
              </button>
            </div>

            <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>
              انقر على أي متغير لإدراجه في نص الرسالة:
            </div>

            <div className="template-vars">
              <button
                type="button"
                className="var-pill"
                onClick={() => insertVariable('{customer_name}')}
              >
                + اسم العميل
              </button>
              <button
                type="button"
                className="var-pill"
                onClick={() => insertVariable('{balance}')}
              >
                + الرصيد الحالي
              </button>
              <button
                type="button"
                className="var-pill"
                onClick={() => insertVariable('{company_name}')}
              >
                + اسم الشركة
              </button>
              <button
                type="button"
                className="var-pill"
                onClick={() => insertVariable('{date}')}
              >
                + تاريخ اليوم
              </button>
            </div>

            <textarea
              ref={textareaRef}
              className="template-textarea"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              placeholder="اكتب قالب الرسالة هنا..."
            />
          </div>

          {/* Live Preview Card */}
          <div className="preview-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Eye size={16} color="#0d9488" />
                <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f2744' }}>
                  معاينة الرسالة الحقيقية للعميل
                </h4>
              </div>

              {previewCustomer && (
                <span className="badge badge-zero" style={{ fontSize: '11px' }}>
                  {previewCustomer.name}
                </span>
              )}
            </div>

            {previewCustomer ? (
              <>
                <div style={{ fontSize: '12px', color: '#475569', marginBottom: '8px' }}>
                  الرقم الدولي المستهدف:{' '}
                  <strong dir="ltr" style={{ color: '#0f766e' }}>
                    +{previewCustomer.phone}
                  </strong>
                </div>

                <div className="wa-bubble">
                  {compilePreviewMessage(previewCustomer)}
                </div>

                <button
                  type="button"
                  className="btn btn-whatsapp"
                  style={{ width: '100%', padding: '10px' }}
                  onClick={() => handleSingleReconcile(previewCustomer)}
                >
                  <ExternalLink size={16} />
                  <span>فتح محادثة واتساب لهذا العميل</span>
                </button>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '12px' }}>
                اختر عميلاً من الجدول لمعاينة رسالته
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sequential Sender Modal */}
      <ReconciliationSenderModal
        isOpen={isSenderOpen}
        onClose={() => setIsSenderOpen(false)}
        items={preparedItems}
        onFinished={() => {
          setIsSenderOpen(false);
          fetchData();
        }}
      />
    </div>
  );
};

export default ReconciliationPage;
