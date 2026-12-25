export const formatCurrency = (val, currency = 'جنيه') => {
  const num = Number(val || 0);
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
};

export const formatNumber = (val) => {
  const num = Number(val || 0);
  return num.toLocaleString('en-US');
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatPhoneDisplay = (phone) => {
  if (!phone) return '-';
  let str = phone.toString();
  if (str.startsWith('20') && str.length === 12) {
    return `+20 ${str.substring(2, 5)} ${str.substring(5, 8)} ${str.substring(8)}`;
  }
  return str;
};

export const getBalanceBadge = (balance) => {
  const num = Number(balance || 0);
  if (num > 0) {
    return {
      type: 'debt',
      label: 'مدين (مستحق عليه)',
      shortLabel: 'مدين',
      className: 'badge-debt',
    };
  } else if (num < 0) {
    return {
      type: 'credit',
      label: 'دائن (له رصيد)',
      shortLabel: 'دائن',
      className: 'badge-credit',
    };
  } else {
    return {
      type: 'zero',
      label: 'متزن (صفر)',
      shortLabel: 'متزن',
      className: 'badge-zero',
    };
  }
};

export const getStatusBadge = (status) => {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'تم الإرسال والمطابقة', className: 'status-confirmed' };
    case 'OPENED':
      return { label: 'تم فتح واتساب', className: 'status-opened' };
    case 'SKIPPED':
      return { label: 'تم التخطي', className: 'status-skipped' };
    case 'PENDING':
    default:
      return { label: 'قيد الانتظار', className: 'status-pending' };
  }
};
