import React from 'react';
import Modal from './Modal';
import { formatDateTime, formatCurrency } from '../utils/formatters';
import { ShieldCheck, FileEdit, Trash2, PlusCircle } from 'lucide-react';

export const AuditModal = ({ isOpen, onClose, transaction }) => {
  if (!transaction) return null;

  const auditLog = transaction.auditLog || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="سجل التدقيق والتتبع للمعاملة المالية"
      maxWidth="680px"
    >
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '20px', background: '#f8fafc', padding: '12px 16px', borderRadius: '8px' }}>
          <div>
            <span style={{ fontSize: '11px', color: '#64748b' }}>نوع المعاملة: </span>
            <strong>{transaction.type === 'SALE' ? 'بضاعة' : transaction.type === 'PAYMENT' ? 'دفعة نقدية' : 'تسوية'}</strong>
          </div>
          <div>
            <span style={{ fontSize: '11px', color: '#64748b' }}>المبلغ الحالي: </span>
            <strong>{formatCurrency(transaction.amount)}</strong>
          </div>
          <div>
            <span style={{ fontSize: '11px', color: '#64748b' }}>المسؤول الأولي: </span>
            <strong>{transaction.createdBy || 'admin'}</strong>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {auditLog.map((log, idx) => {
          let Icon = PlusCircle;
          let color = '#0d9488';
          let actionLabel = 'إنشاء المعاملة';

          if (log.action === 'EDITED') {
            Icon = FileEdit;
            color = '#3b82f6';
            actionLabel = 'تعديل المعاملة';
          } else if (log.action === 'DELETED') {
            Icon = Trash2;
            color = '#ef4444';
            actionLabel = 'حذف المعاملة';
          }

          return (
            <div
              key={idx}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '12px 14px',
                backgroundColor: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Icon size={16} color={color} />
                  <span style={{ fontWeight: 700, fontSize: '13px', color }}>{actionLabel}</span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>بواسطة: {log.changedBy || 'admin'}</span>
                </div>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{formatDateTime(log.changedAt)}</span>
              </div>

              {log.reason && (
                <div style={{ fontSize: '12px', color: '#334155', background: '#f1f5f9', padding: '6px 10px', borderRadius: '4px', marginTop: '6px' }}>
                  <strong>سبب الإجراء:</strong> {log.reason}
                </div>
              )}

              {log.previousData && (
                <div style={{ marginTop: '8px', fontSize: '11px', color: '#64748b' }}>
                  <span>البيانات السابقة: </span>
                  <code>{JSON.stringify({
                    المبلغ: log.previousData.amount,
                    النوع: log.previousData.type,
                    البيان: log.previousData.description,
                  })}</code>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="modal-footer" style={{ margin: '20px -24px -24px -24px' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          إغلاق
        </button>
      </div>
    </Modal>
  );
};

export default AuditModal;
