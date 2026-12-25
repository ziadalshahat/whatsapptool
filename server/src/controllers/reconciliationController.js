import * as XLSX from 'xlsx';
import Store from '../data/store.js';
import { normalizeEgyptianPhone, buildWhatsAppUrl } from '../utils/phone.js';
import { compileTemplate } from '../utils/template.js';

/**
 * Prepares preview list for reconciliation.
 * Takes customer IDs, message template, and resolves dynamic variables & WhatsApp URLs.
 */
export const prepareReconciliation = async (req, res) => {
  try {
    const { customerIds, template } = req.body;
    if (!customerIds || !Array.isArray(customerIds) || customerIds.length === 0) {
      return res.status(400).json({ success: false, message: 'يرجى اختيار عميل واحد على الأقل للمطابقة' });
    }

    const settings = await Store.getSettings();
    const effectiveTemplate = template || settings.defaultTemplate;
    const companyName = settings.companyName || 'مؤسسة التجارة والخدمات';

    const preparedList = [];

    for (const custId of customerIds) {
      const customer = await Store.getCustomerById(custId);
      if (!customer) continue;

      const { normalized, formatted, isValid } = normalizeEgyptianPhone(customer.phone);

      const message = compileTemplate(effectiveTemplate, {
        customer_name: customer.name,
        balance: customer.currentBalance,
        company_name: companyName,
      });

      const whatsappUrl = buildWhatsAppUrl(customer.phone, message);

      preparedList.push({
        customerId: customer._id,
        name: customer.name,
        companyName: customer.companyName,
        phone: normalized,
        displayPhone: formatted || customer.rawPhone,
        isValidPhone: isValid,
        currentBalance: customer.currentBalance,
        compiledMessage: message,
        whatsappUrl,
        status: 'PENDING',
      });
    }

    return res.json({
      success: true,
      count: preparedList.length,
      data: preparedList,
      templateUsed: effectiveTemplate,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل إعداد رسائل المطابقة', error: err.message });
  }
};

/**
 * Logs a reconciliation action (e.g. When WhatsApp link is clicked or status is updated)
 */
export const recordReconciliationLog = async (req, res) => {
  try {
    const { customerId, customerName, phone, balanceAtTime, messageContent, status, notes } = req.body;

    if (!customerName || !phone || balanceAtTime === undefined || !messageContent) {
      return res.status(400).json({ success: false, message: 'بيانات التوثيق غير مكتملة' });
    }

    const log = await Store.createReconciliationLog({
      customerId: customerId || null,
      customerName,
      phone,
      balanceAtTime: Number(balanceAtTime),
      messageContent,
      status: status || 'PENDING',
      openedAt: status === 'OPENED' ? new Date() : null,
      confirmedAt: status === 'CONFIRMED' ? new Date() : null,
      notes: notes || '',
      sentBy: req.user ? req.user.username : 'admin',
    });

    return res.status(201).json({ success: true, message: 'تم حفظ سجل المطابقة', data: log });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل حفظ سجل المطابقة', error: err.message });
  }
};

/**
 * Updates status of an existing reconciliation log (e.g., PENDING -> OPENED -> CONFIRMED / SKIPPED)
 */
export const updateReconciliationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['PENDING', 'OPENED', 'CONFIRMED', 'SKIPPED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'حالة غير صالحة' });
    }

    const updated = await Store.updateReconciliationStatus(id, { status, notes });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'سجل المطابقة غير موجود' });
    }

    return res.json({ success: true, message: 'تم تحديث حالة المطابقة بنجاح', data: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تحديث الحالة', error: err.message });
  }
};

/**
 * Gets reconciliation history with filters
 */
export const getReconciliationHistory = async (req, res) => {
  try {
    const { customerId, status, startDate, endDate } = req.query;
    const logs = await Store.getReconciliations({ customerId, status, startDate, endDate });

    return res.json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب سجلات المطابقة', error: err.message });
  }
};

/**
 * Export reconciliation history to Excel
 */
export const exportReconciliationHistoryExcel = async (req, res) => {
  try {
    const { customerId, status, startDate, endDate } = req.query;
    const logs = await Store.getReconciliations({ customerId, status, startDate, endDate });

    const statusTranslations = {
      PENDING: 'قيد الانتظار',
      OPENED: 'تم فتح واتساب',
      CONFIRMED: 'تم الإرسال والمطابقة',
      SKIPPED: 'تم التخطي',
    };

    const rows = logs.map((log, idx) => ({
      'م': idx + 1,
      'تاريخ العملية': new Date(log.createdAt).toLocaleString('ar-EG'),
      'اسم العميل': log.customerName,
      'رقم الهاتف': log.phone,
      'الرصيد وقت المطابقة': Number(log.balanceAtTime || 0),
      'حالة المطابقة': statusTranslations[log.status] || log.status,
      'نص الرسالة المرسلة': log.messageContent,
      'ملاحظات': log.notes || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'سجل مطابقات واتساب');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=whatsapp_reconciliation_history.xlsx');
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تصدير سجل المطابقات', error: err.message });
  }
};
