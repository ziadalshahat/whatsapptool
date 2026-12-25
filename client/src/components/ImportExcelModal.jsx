import React, { useState } from 'react';
import Modal from './Modal';
import { useToast } from './Toast';
import api from '../api/client';
import { UploadCloud, FileSpreadsheet, Check, AlertTriangle } from 'lucide-react';

export const ImportExcelModal = ({ isOpen, onClose, onSuccess }) => {
  const { addToast } = useToast();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      addToast('يرجى اختيار ملف الإكسل أولاً', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await api.importCustomersExcel(file);
      setResult(res);
      addToast(res.message, 'success');
      onSuccess();
    } catch (err) {
      addToast(err.message || 'فشل استيراد الملف', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="استيراد قائمة العملاء من ملف إكسل">
      <div style={{ marginBottom: '16px' }}>
        <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
          يمكنك استيراد بيانات العملاء دفعة واحدة. يجب أن يحتوي ملف الإكسل على الأعمدة التالية (أو ما يرادفها):
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
          <span className="badge badge-zero">اسم العميل *</span>
          <span className="badge badge-zero">رقم الواتساب *</span>
          <span className="badge badge-zero">الشركة / المحل</span>
          <span className="badge badge-zero">الرصيد الافتتاحي</span>
          <span className="badge badge-zero">ملاحظات</span>
        </div>

        <div
          style={{
            border: '2px dashed #cbd5e1',
            borderRadius: '12px',
            padding: '30px 20px',
            textAlign: 'center',
            backgroundColor: '#f8fafc',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onClick={() => document.getElementById('excelFileInput').click()}
        >
          <input
            id="excelFileInput"
            type="file"
            accept=".xlsx, .xls"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <div style={{ display: 'inline-flex', padding: '12px', borderRadius: '50%', background: '#e0f2fe', color: '#0369a1', marginBottom: '10px' }}>
            <FileSpreadsheet size={32} />
          </div>
          <div style={{ fontWeight: 600, color: '#0f2744', fontSize: '14px' }}>
            {file ? file.name : 'انقر لاختيار ملف إكسل من جهازك'}
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
            صيغ الملفات المدعومة: .xlsx, .xls (الحجم الأقصى: 25 ميجابايت)
          </div>
        </div>
      </div>

      {result && (
        <div style={{ background: '#f0fdfa', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857', fontWeight: 600 }}>
            <Check size={18} />
            <span>تم استيراد {result.importedCount} عميل بنجاح</span>
          </div>
          {result.errors && result.errors.length > 0 && (
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#b45309' }}>
              <strong>تنبيهات ({result.errors.length}):</strong>
              <ul style={{ paddingRight: '20px', marginTop: '4px' }}>
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="modal-footer" style={{ margin: '20px -24px -24px -24px' }}>
        <button type="button" className="btn btn-secondary" onClick={handleClose}>
          إلغاء
        </button>
        <button
          type="button"
          className="btn btn-teal"
          onClick={handleUpload}
          disabled={!file || loading}
        >
          {loading ? 'جاري المعالجة والاستيراد...' : 'بدء الاستيراد'}
        </button>
      </div>
    </Modal>
  );
};

export default ImportExcelModal;
