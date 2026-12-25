import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { useToast } from './Toast';
import api from '../api/client';

export const CustomerModal = ({ isOpen, onClose, customerToEdit, onSuccess }) => {
  const { addToast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    companyName: '',
    openingBalance: '0',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (customerToEdit) {
      setFormData({
        name: customerToEdit.name || '',
        phone: customerToEdit.rawPhone || customerToEdit.phone || '',
        companyName: customerToEdit.companyName || '',
        openingBalance: customerToEdit.openingBalance !== undefined ? customerToEdit.openingBalance.toString() : '0',
        notes: customerToEdit.notes || '',
      });
    } else {
      setFormData({
        name: '',
        phone: '',
        companyName: '',
        openingBalance: '0',
        notes: '',
      });
    }
  }, [customerToEdit, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      addToast('يرجى ملء الاسم ورقم الهاتف بشكل صحيح', 'error');
      return;
    }

    setLoading(true);
    try {
      if (customerToEdit) {
        await api.updateCustomer(customerToEdit._id, formData);
        addToast('تم تحديث بيانات العميل بنجاح', 'success');
      } else {
        await api.createCustomer(formData);
        addToast('تمت إضافة العميل الجديد بنجاح', 'success');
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
      title={customerToEdit ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>الاسم الكامل للعميل *</label>
          <input
            type="text"
            className="form-control"
            placeholder="مثال: أحمد محمود إبراهيم"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>رقم هاتف الواتساب *</label>
            <input
              type="text"
              className="form-control"
              placeholder="مثال: 01012345678 أو +2010..."
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              dir="ltr"
              required
            />
            <div className="form-hint">يتم التحويل التلقائي لصيغة الواتساب الدولية (+20)</div>
          </div>

          <div className="form-group">
            <label>اسم الشركة أو المحل (اختياري)</label>
            <input
              type="text"
              className="form-control"
              placeholder="مثال: شركة الأمل للمقاولات"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label>الرصيد الافتتاحي (جنيه)</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            placeholder="0.00"
            value={formData.openingBalance}
            onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
          />
          <div className="form-hint">
            موجب = دين على العميل (مستحق لنا) | سالب = رصيد دائن للعميل (له دفعة مقدمة)
          </div>
        </div>

        <div className="form-group">
          <label>ملاحظات إضافية</label>
          <textarea
            className="form-control"
            rows="3"
            placeholder="أية ملاحظات خاصة بالعميل أو شروط السداد..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </div>

        <div className="modal-footer" style={{ margin: '20px -24px -24px -24px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </button>
          <button type="submit" className="btn btn-teal" disabled={loading}>
            {loading ? 'جاري الحفظ...' : customerToEdit ? 'حفظ التعديلات' : 'إضافة العميل'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CustomerModal;
