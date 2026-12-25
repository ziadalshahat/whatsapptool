import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { useToast } from './Toast';
import api from '../api/client';

export const TransactionModal = ({
  isOpen,
  onClose,
  customerId,
  transactionToEdit,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [formData, setFormData] = useState({
    type: 'SALE',
    amount: '',
    date: new Date().toISOString().substring(0, 10),
    description: '',
    paymentMethod: 'نقدي',
    reasonForAdjustment: '',
    adjustmentSign: '1',
    auditReason: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (transactionToEdit) {
      setFormData({
        type: transactionToEdit.type || 'SALE',
        amount: transactionToEdit.amount !== undefined ? transactionToEdit.amount.toString() : '',
        date: transactionToEdit.date
          ? new Date(transactionToEdit.date).toISOString().substring(0, 10)
          : new Date().toISOString().substring(0, 10),
        description: transactionToEdit.description || '',
        paymentMethod: transactionToEdit.paymentMethod || 'نقدي',
        reasonForAdjustment: transactionToEdit.reasonForAdjustment || '',
        adjustmentSign: transactionToEdit.adjustmentSign ? transactionToEdit.adjustmentSign.toString() : '1',
        auditReason: '',
      });
    } else {
      setFormData({
        type: 'SALE',
        amount: '',
        date: new Date().toISOString().substring(0, 10),
        description: '',
        paymentMethod: 'نقدي',
        reasonForAdjustment: '',
        adjustmentSign: '1',
        auditReason: '',
      });
    }
  }, [transactionToEdit, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = parseFloat(formData.amount);
    if (isNaN(amt) || amt <= 0) {
      addToast('يرجى إدخال مبلغ صحيح أكبر من الصفر', 'error');
      return;
    }

    if (formData.type === 'ADJUSTMENT' && !formData.reasonForAdjustment.trim()) {
      addToast('سبب التسوية إلزامي عند إجراء تسوية رصيد', 'error');
      return;
    }

    if (transactionToEdit && !formData.auditReason.trim()) {
      addToast('يرجى ذكر سبب تعديل هذه المعاملة لتوثيقه في سجل التدقيق', 'error');
      return;
    }

    setLoading(true);
    try {
      if (transactionToEdit) {
        await api.updateTransaction(transactionToEdit._id, {
          ...formData,
          amount: amt,
          adjustmentSign: parseInt(formData.adjustmentSign, 10),
        });
        addToast('تم تعديل المعاملة وتوثيق التغيير بنجاح', 'success');
      } else {
        await api.createTransaction(customerId, {
          ...formData,
          amount: amt,
          adjustmentSign: parseInt(formData.adjustmentSign, 10),
        });
        addToast('تم تسجيل المعاملة وتحديث الرصيد تلقائياً', 'success');
      }
      onSuccess();
      onClose();
    } catch (err) {
      addToast(err.message || 'فشلت العملية', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transactionToEdit ? 'تعديل معاملة مالية وتوثيق التدقيق' : 'تسجيل معاملة مالية جديدة'}
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>نوع المعاملة المالية *</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              className={`btn ${formData.type === 'SALE' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFormData({ ...formData, type: 'SALE' })}
              style={{ fontSize: '13px' }}
            >
              بضاعة (مبيعات)
            </button>
            <button
              type="button"
              className={`btn ${formData.type === 'PAYMENT' ? 'btn-teal' : 'btn-secondary'}`}
              onClick={() => setFormData({ ...formData, type: 'PAYMENT' })}
              style={{ fontSize: '13px' }}
            >
              سداد دفعة
            </button>
            <button
              type="button"
              className={`btn ${formData.type === 'ADJUSTMENT' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFormData({ ...formData, type: 'ADJUSTMENT' })}
              style={{ fontSize: '13px', backgroundColor: formData.type === 'ADJUSTMENT' ? '#d97706' : undefined, color: formData.type === 'ADJUSTMENT' ? '#fff' : undefined }}
            >
              تسوية رصيد
            </button>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>المبلغ (جنيه) *</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>تاريخ المعاملة *</label>
            <input
              type="date"
              className="form-control"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>
        </div>

        {formData.type === 'SALE' && (
          <div className="form-group">
            <label>بيان المبيعات / الفاتورة</label>
            <input
              type="text"
              className="form-control"
              placeholder="مثال: فاتورة توريد كابلات رقم #1080"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            <div className="form-hint" style={{ color: '#dc2626' }}>
              * تزيد من مديونية العميل (المبلغ المطلوب منه).
            </div>
          </div>
        )}

        {formData.type === 'PAYMENT' && (
          <>
            <div className="form-row">
              <div className="form-group">
                <label>طريقة السداد *</label>
                <select
                  className="form-control"
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                >
                  <option value="نقدي">نقدي (كاش)</option>
                  <option value="تحويل بنكي">تحويل بنكي</option>
                  <option value="فودافون كاش">فودافون كاش / إنستاباي</option>
                  <option value="شيك">شيك مصرفي</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>

              <div className="form-group">
                <label>رقم الإيصال / المرجع</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="مثال: إيصال رقم #544"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
            <div className="form-hint" style={{ color: '#059669' }}>
              * تقلل من مديونية العميل (تُسجل كدفعة مسددة).
            </div>
          </>
        )}

        {formData.type === 'ADJUSTMENT' && (
          <>
            <div className="form-group">
              <label>اتجاه التسوية *</label>
              <select
                className="form-control"
                value={formData.adjustmentSign}
                onChange={(e) => setFormData({ ...formData, adjustmentSign: e.target.value })}
              >
                <option value="1">زيادة الرصيد (زيادة المديونية المطلوبة من العميل)</option>
                <option value="-1">تخفيض الرصيد (خصم مسموح به / تنزيل من حساب العميل)</option>
              </select>
            </div>

            <div className="form-group">
              <label style={{ color: '#b45309' }}>سبب التسوية (إلزامي) *</label>
              <textarea
                className="form-control"
                rows="2"
                placeholder="أدخل سبب التسوية بدقة (مثال: خصم كمية معتمد من الإدارة)..."
                value={formData.reasonForAdjustment}
                onChange={(e) => setFormData({ ...formData, reasonForAdjustment: e.target.value })}
                required
              />
            </div>
          </>
        )}

        {transactionToEdit && (
          <div className="form-group" style={{ background: '#fef3c7', padding: '12px', borderRadius: '8px' }}>
            <label style={{ color: '#92400e' }}>توثيق سبب التعديل في سجل التدقيق (إلزامي) *</label>
            <input
              type="text"
              className="form-control"
              placeholder="مثال: تصحيح خطأ إملائي في رقم الإيصال"
              value={formData.auditReason}
              onChange={(e) => setFormData({ ...formData, auditReason: e.target.value })}
              required
            />
          </div>
        )}

        <div className="modal-footer" style={{ margin: '20px -24px -24px -24px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </button>
          <button type="submit" className="btn btn-teal" disabled={loading}>
            {loading ? 'جاري التنفيذ...' : transactionToEdit ? 'تأكيد التعديل والتدقيق' : 'تسجيل المعاملة'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TransactionModal;
