import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../components/Toast';
import {
  formatCurrency,
  formatPhoneDisplay,
  formatDateTime,
  getStatusBadge,
} from '../utils/formatters';
import {
  History,
  Download,
  Filter,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Clock,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';

export const HistoryPage = () => {
  const { addToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.getReconciliationHistory(params);
      if (res.success) {
        setLogs(res.data);
      }
    } catch (err) {
      addToast(err.message || 'فشل جلب سجل المطابقات', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [statusFilter, startDate, endDate]);

  const handleExportExcel = () => {
    const params = new URLSearchParams();
    if (statusFilter) params.append('status', statusFilter);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    window.open(`/api/reconciliation/history/export-excel?${params.toString()}`, '_blank');
  };

  return (
    <div>
      {/* Top Action Header */}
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
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f2744' }}>
            سجل وتوثيق مطابقات واتساب
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b' }}>
            أرشيف كامل لكافة الرسائل المرسلة والأرصدة عند الإرسال وتأكيدات العملاء
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={handleExportExcel}>
            <Download size={16} />
            <span>تصدير تقرير الإكسل</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="filter-bar"
        style={{
          background: '#ffffff',
          padding: '16px 20px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <span style={{ color: '#64748b' }}>حالة المطابقة:</span>
            <select
              className="form-control"
              style={{ width: '170px', padding: '6px 12px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">جميع الحالات</option>
              <option value="CONFIRMED">تم الإرسال والمطابقة (Confirmed)</option>
              <option value="OPENED">تم فتح واتساب (Opened)</option>
              <option value="SKIPPED">تم التخطي (Skipped)</option>
              <option value="PENDING">قيد الانتظار (Pending)</option>
            </select>
          </div>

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

          {(statusFilter || startDate || endDate) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStatusFilter('');
                setStartDate('');
                setEndDate('');
              }}
            >
              إلغاء الفلاتر
            </button>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '150px' }}>تاريخ وتوقيت العملية</th>
                <th>اسم العميل</th>
                <th>رقم الهاتف</th>
                <th>الرصيد وقت المطابقة</th>
                <th>الحالة</th>
                <th>نص الرسالة الموثقة</th>
                <th>ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                    <RefreshCw className="spin" size={20} style={{ margin: '0 auto 8px' }} />
                    <div>جاري تحميل سجل المطابقات...</div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                    لا توجد عمليات مطابقة سابقة مطابقة للبحث
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const statusObj = getStatusBadge(log.status);

                  return (
                    <tr key={log._id}>
                      <td style={{ fontSize: '12px', color: '#475569' }}>
                        {formatDateTime(log.createdAt)}
                      </td>

                      <td>
                        <strong>{log.customerName}</strong>
                      </td>

                      <td dir="ltr" style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                        {formatPhoneDisplay(log.phone)}
                      </td>

                      <td style={{ fontWeight: 800 }}>
                        {formatCurrency(log.balanceAtTime)}
                      </td>

                      <td>
                        <span className={`badge ${statusObj.className}`}>
                          {log.status === 'CONFIRMED' && <CheckCircle2 size={12} />}
                          {log.status === 'OPENED' && <ExternalLink size={12} />}
                          {log.status === 'SKIPPED' && <AlertCircle size={12} />}
                          {log.status === 'PENDING' && <Clock size={12} />}
                          <span>{statusObj.label}</span>
                        </span>
                      </td>

                      <td>
                        <div
                          style={{
                            maxWidth: '300px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontSize: '12px',
                            color: '#475569',
                            cursor: 'pointer',
                          }}
                          onClick={() => setSelectedMessage(log.messageContent)}
                          title="انقر لعرض النص الكامل"
                        >
                          {log.messageContent}
                        </div>
                      </td>

                      <td style={{ fontSize: '12px', color: '#64748b' }}>
                        {log.notes || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Message View Modal */}
      {selectedMessage && (
        <div className="modal-overlay" onClick={() => setSelectedMessage(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>نص رسالة المطابقة الموثقة في السجل</h3>
              <button className="modal-close" onClick={() => setSelectedMessage(null)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="wa-bubble">{selectedMessage}</div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedMessage(null)}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
