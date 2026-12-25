import React, { useState } from 'react';
import Modal from './Modal';
import { useToast } from './Toast';
import api from '../api/client';
import { formatCurrency, formatPhoneDisplay } from '../utils/formatters';
import {
  MessageSquare,
  CheckCircle,
  ExternalLink,
  SkipForward,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export const ReconciliationSenderModal = ({
  isOpen,
  onClose,
  items = [],
  onFinished,
}) => {
  const { addToast } = useToast();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reconcileList, setReconcileList] = useState(items);
  const [loading, setLoading] = useState(false);

  // Sync state if items change
  React.useEffect(() => {
    setReconcileList(items);
    setCurrentIndex(0);
  }, [items]);

  if (!isOpen || reconcileList.length === 0) return null;

  const currentItem = reconcileList[currentIndex];
  const progressPercent = Math.round(((currentIndex + 1) / reconcileList.length) * 100);

  // Update item status locally and in database
  const updateStatus = async (status, notes = '') => {
    try {
      setLoading(true);

      // Record or update log in backend
      const res = await api.recordReconciliationLog({
        customerId: currentItem.customerId,
        customerName: currentItem.name,
        phone: currentItem.phone,
        balanceAtTime: currentItem.currentBalance,
        messageContent: currentItem.compiledMessage,
        status,
        notes,
      });

      // Update state
      const updated = [...reconcileList];
      updated[currentIndex] = {
        ...currentItem,
        status,
        logId: res.data ? res.data._id : null,
      };
      setReconcileList(updated);

      if (status === 'CONFIRMED') {
        addToast(`تم تأكيد مطابقة حساب ${currentItem.name}`, 'success');
      } else if (status === 'SKIPPED') {
        addToast(`تم تخطي ${currentItem.name}`, 'info');
      }

      // Automatically advance to next customer if confirmed or skipped
      if (status === 'CONFIRMED' || status === 'SKIPPED') {
        if (currentIndex < reconcileList.length - 1) {
          setCurrentIndex(currentIndex + 1);
        } else {
          addToast('اكتملت جميع مطابقات القائمة المحددة!', 'success');
          onFinished();
        }
      }
    } catch (err) {
      addToast(err.message || 'فشل تحديث الحالة', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenWhatsApp = () => {
    // Open Click-to-Chat in new tab/window
    window.open(currentItem.whatsappUrl, '_blank');

    // Mark as WhatsApp Opened (Never claim sent yet!)
    if (currentItem.status === 'PENDING') {
      updateStatus('OPENED');
    }
  };

  const handleNext = () => {
    if (currentIndex < reconcileList.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="معالج إرسال مطابقات واتساب المتسلسل (Click-to-Chat)"
      maxWidth="760px"
    >
      {/* Stepper & Progress */}
      <div className="sender-stepper">
        <div className="step-info">
          <div className="step-num">{currentIndex + 1}</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f2744' }}>
              العميل {currentIndex + 1} من إجمالي {reconcileList.length}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              إرسال يدوي مؤكد عبر رابط واتساب المباشر
            </div>
          </div>
        </div>

        <div style={{ width: '180px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>
            <span>الإنجاز</span>
            <span>{progressPercent}%</span>
          </div>
          <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progressPercent}%`,
                height: '100%',
                backgroundColor: '#0d9488',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      </div>

      {/* Current Customer Card */}
      <div className="customer-send-card">
        <div className="cust-send-header">
          <div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f2744' }}>
              {currentItem.name}
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              {currentItem.companyName || 'عميل فردي'} | هاتف:{' '}
              <span dir="ltr">{formatPhoneDisplay(currentItem.displayPhone || currentItem.phone)}</span>
            </div>
          </div>

          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '11px', color: '#64748b' }}>الرصيد المطابق</div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 800,
                color: currentItem.currentBalance > 0 ? '#dc2626' : currentItem.currentBalance < 0 ? '#059669' : '#0f2744',
              }}
            >
              {formatCurrency(currentItem.currentBalance)}
            </div>
          </div>
        </div>

        {/* Current Status Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px' }}>
          <span style={{ fontSize: '12px', color: '#64748b' }}>حالة المطابقة الحالية:</span>
          <div>
            {currentItem.status === 'PENDING' && (
              <span className="badge status-pending">
                <Clock size={13} /> قيد الانتظار (لم يُفتح واتساب بعد)
              </span>
            )}
            {currentItem.status === 'OPENED' && (
              <span className="badge status-opened">
                <ExternalLink size={13} /> تم فتح واتساب (بانتظار تأكيد الإرسال اليدوي)
              </span>
            )}
            {currentItem.status === 'CONFIRMED' && (
              <span className="badge status-confirmed">
                <CheckCircle2 size={13} /> تم الإرسال والمطابقة بنجاح
              </span>
            )}
            {currentItem.status === 'SKIPPED' && (
              <span className="badge status-skipped">
                <AlertCircle size={13} /> تم التخطي
              </span>
            )}
          </div>
        </div>

        {/* WhatsApp Message Bubble */}
        <div style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: '#475569' }}>
            <MessageSquare size={14} color="#128c7e" />
            <span>نص الرسالة المجهزة بالمتغيرات الديناميكية:</span>
          </div>

          <div className="wa-bubble">{currentItem.compiledMessage}</div>
        </div>

        {/* Primary Action Button: Open WhatsApp Click-to-Chat */}
        <button
          type="button"
          className="btn btn-whatsapp"
          onClick={handleOpenWhatsApp}
          style={{ width: '100%', padding: '12px', fontSize: '15px' }}
        >
          <ExternalLink size={18} />
          <span>فتح محادثة واتساب الآن (Click-to-Chat)</span>
        </button>

        <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'center', marginTop: '6px' }}>
          * سيتم فتح تطبيق واتساب والرسالة معبأة مسبقاً. اضغط إرسال داخل واتساب، ثم اضغط على زر التأكيد أدناه.
        </div>

        {/* Status Confirmation Controls */}
        <div className="action-buttons-grid">
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => updateStatus('CONFIRMED')}
            disabled={loading}
          >
            <CheckCircle size={16} />
            <span>تأكيد الإرسال والمطابقة (Confirmed)</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => updateStatus('SKIPPED')}
            disabled={loading}
          >
            <SkipForward size={16} />
            <span>تخطي العميل (Skip)</span>
          </button>
        </div>
      </div>

      {/* Stepper Footer Controls */}
      <div className="modal-footer" style={{ margin: '20px -24px -24px -24px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            <ChevronRight size={16} /> السابق
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleNext}
            disabled={currentIndex === reconcileList.length - 1}
          >
            التالي <ChevronLeft size={16} />
          </button>
        </div>

        <button type="button" className="btn btn-secondary" onClick={onClose}>
          إنهاء وإغلاق المعالج
        </button>
      </div>
    </Modal>
  );
};

export default ReconciliationSenderModal;
