import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../components/Toast';
import {
  Settings,
  Building,
  KeyRound,
  Database,
  Download,
  Upload,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

export const SettingsPage = () => {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);

  // Settings State
  const [companySettings, setCompanySettings] = useState({
    companyName: '',
    companyPhone: '',
    companyAddress: '',
    currency: 'جنيه',
    defaultTemplate: '',
    phonePrefix: '20',
  });

  // Password State
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Backup State
  const [restoreFile, setRestoreFile] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      if (res.success && res.data) {
        setCompanySettings({
          companyName: res.data.companyName || '',
          companyPhone: res.data.companyPhone || '',
          companyAddress: res.data.companyAddress || '',
          currency: res.data.currency || 'جنيه',
          defaultTemplate: res.data.defaultTemplate || '',
          phonePrefix: res.data.phonePrefix || '20',
        });
      }
    } catch (err) {
      addToast(err.message || 'فشل جلب الإعدادات', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      await api.updateSettings(companySettings);
      addToast('تم حفظ إعدادات المؤسسة والقالب بنجاح', 'success');
    } catch (err) {
      addToast(err.message || 'فشل حفظ الإعدادات', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      addToast('كلمة المرور الجديدة غير متطابقة', 'error');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      addToast('يجب ألا تقل كلمة المرور عن 6 أحرف', 'error');
      return;
    }

    try {
      setChangingPass(true);
      await api.changePassword(passwordData.currentPassword, passwordData.newPassword);
      addToast('تم تغيير كلمة المرور بنجاح', 'success');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      addToast(err.message || 'فشل تغيير كلمة المرور', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  const handleExportBackup = () => {
    window.open('/api/settings/backup/export', '_blank');
  };

  const handleRestoreBackup = async (e) => {
    e.preventDefault();
    if (!restoreFile) {
      addToast('يرجى اختيار ملف النسخة الاحتياطية أولاً', 'error');
      return;
    }

    if (!window.confirm('تحذير: استعادة النسخة الاحتياطية ستستبدل البيانات الحالية ببيانات الملف. هل تود المتابعة؟')) {
      return;
    }

    try {
      setRestoring(true);
      await api.restoreBackup(restoreFile);
      addToast('تمت استعادة قاعدة البيانات بنجاح تام', 'success');
      setRestoreFile(null);
      fetchSettings();
    } catch (err) {
      addToast(err.message || 'فشلت عملية الاستعادة', 'error');
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
        <RefreshCw className="spin" size={32} style={{ margin: '0 auto 12px' }} />
        <div>جاري تحميل الإعدادات...</div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Company Profile & Template Form */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Building size={18} color="#0d9488" />
            <span>بيانات المؤسسة والقالب الافتراضي لمطابقات واتساب</span>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label>اسم الشركة أو المؤسسة *</label>
              <input
                type="text"
                className="form-control"
                value={companySettings.companyName}
                onChange={(e) => setCompanySettings({ ...companySettings, companyName: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>عملة الحسابات *</label>
              <input
                type="text"
                className="form-control"
                value={companySettings.currency}
                onChange={(e) => setCompanySettings({ ...companySettings, currency: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>هاتف المؤسسة</label>
              <input
                type="text"
                className="form-control"
                value={companySettings.companyPhone}
                onChange={(e) => setCompanySettings({ ...companySettings, companyPhone: e.target.value })}
                dir="ltr"
              />
            </div>

            <div className="form-group">
              <label>عنوان المؤسسة (يظهر في كشوف الحسابات المطبوعة)</label>
              <input
                type="text"
                className="form-control"
                value={companySettings.companyAddress}
                onChange={(e) => setCompanySettings({ ...companySettings, companyAddress: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>قالب رسالة الواتساب الافتراضي</label>
            <textarea
              className="form-control"
              rows="5"
              value={companySettings.defaultTemplate}
              onChange={(e) => setCompanySettings({ ...companySettings, defaultTemplate: e.target.value })}
              required
            />
            <div className="form-hint">
              المتغيرات المتاحة: {'{customer_name}'}، {'{balance}'}، {'{company_name}'}، {'{date}'}
            </div>
          </div>

          <div style={{ textAlign: 'left', marginTop: '16px' }}>
            <button type="submit" className="btn btn-teal" disabled={savingSettings}>
              {savingSettings ? 'جاري الحفظ...' : 'حفظ بيانات المؤسسة والقالب'}
            </button>
          </div>
        </form>
      </div>

      {/* Password Management */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <KeyRound size={18} color="#0f2744" />
            <span>تغيير كلمة مرور المشرف (Admin)</span>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="card-body">
          <div className="form-group">
            <label>كلمة المرور الحالية *</label>
            <input
              type="password"
              className="form-control"
              value={passwordData.currentPassword}
              onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>كلمة المرور الجديدة *</label>
              <input
                type="password"
                className="form-control"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>تأكيد كلمة المرور الجديدة *</label>
              <input
                type="password"
                className="form-control"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ textAlign: 'left', marginTop: '16px' }}>
            <button type="submit" className="btn btn-secondary" disabled={changingPass}>
              {changingPass ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
            </button>
          </div>
        </form>
      </div>

      {/* Database Backup & Restore */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Database size={18} color="#0d9488" />
            <span>النسخ الاحتياطي واستعادة قاعدة البيانات بالكامل</span>
          </div>
        </div>

        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Export */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', background: '#f8fafc' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px', color: '#0f2744' }}>
                تصدير نسخة احتياطية كاملة (JSON)
              </h4>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                تنزيل ملف يحتوي على كافة العملاء، المعاملات المالية، وسجلات مطابقات الواتساب لحفظها خارجياً.
              </p>
              <button className="btn btn-primary" onClick={handleExportBackup}>
                <Download size={16} />
                <span>تحميل النسخة الاحتياطية الآن</span>
              </button>
            </div>

            {/* Restore */}
            <form onSubmit={handleRestoreBackup} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', background: '#f8fafc' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px', color: '#0f2744' }}>
                استعادة قاعدة البيانات من ملف
              </h4>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
                اختر ملف نسخة احتياطية (.json) لاستعادة البيانات.
              </p>

              <input
                type="file"
                accept=".json"
                className="form-control"
                style={{ marginBottom: '12px', fontSize: '12px' }}
                onChange={(e) => setRestoreFile(e.target.files[0])}
              />

              <button
                type="submit"
                className="btn btn-danger btn-sm"
                disabled={!restoreFile || restoring}
              >
                <Upload size={14} />
                <span>{restoring ? 'جاري الاستعادة...' : 'بدء الاستعادة'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
