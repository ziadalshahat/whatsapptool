import * as XLSX from 'xlsx';
import Store from '../data/store.js';

export const getTransactions = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { startDate, endDate, type } = req.query;

    const transactions = await Store.getTransactions(customerId, { startDate, endDate, type });
    const customer = await Store.getCustomerById(customerId);

    return res.json({
      success: true,
      customer,
      count: transactions.length,
      data: transactions,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب حركات الحساب', error: err.message });
  }
};

export const createTransaction = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { type, amount, date, description, paymentMethod, reasonForAdjustment, adjustmentSign } = req.body;

    const tx = await Store.createTransaction({
      customerId,
      type,
      amount: Number(amount),
      date,
      description,
      paymentMethod,
      reasonForAdjustment,
      adjustmentSign: adjustmentSign ? Number(adjustmentSign) : 1,
      createdBy: req.user ? req.user.username : 'admin',
    });

    const updatedCustomer = await Store.getCustomerById(customerId);

    return res.status(201).json({
      success: true,
      message: 'تم تسجيل المعاملة المالية وإعادة حساب الرصيد تلقائياً',
      data: tx,
      customer: updatedCustomer,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, amount, date, description, paymentMethod, reasonForAdjustment, adjustmentSign, auditReason } = req.body;

    const tx = await Store.updateTransaction(
      id,
      {
        type,
        amount: amount !== undefined ? Number(amount) : undefined,
        date,
        description,
        paymentMethod,
        reasonForAdjustment,
        adjustmentSign: adjustmentSign !== undefined ? Number(adjustmentSign) : undefined,
      },
      req.user ? req.user.username : 'admin',
      auditReason
    );

    const updatedCustomer = await Store.getCustomerById(tx.customerId);

    return res.json({
      success: true,
      message: 'تم تعديل المعاملة وتوثيق التغيير في سجل التدقيق وإعادة احتساب الرصيد',
      data: tx,
      customer: updatedCustomer,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    await Store.deleteTransaction(
      id,
      req.user ? req.user.username : 'admin',
      reason || 'حذف معاملة من كشف الحساب'
    );

    return res.json({
      success: true,
      message: 'تم حذف المعاملة وتوثيق ذلك في سجل التدقيق وتحديث الرصيد',
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const exportCustomerTransactionsExcel = async (req, res) => {
  try {
    const { customerId } = req.params;
    const customer = await Store.getCustomerById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'العميل غير موجود' });
    }

    const transactions = await Store.getTransactions(customerId);

    const rows = [
      {
        'م': 'الرصيد الافتتاحي',
        'التاريخ': new Date(customer.createdAt).toLocaleDateString('ar-EG'),
        'نوع المعاملة': 'رصيد افتتاحي',
        'مدين (بضاعة)': customer.openingBalance > 0 ? customer.openingBalance : 0,
        'دائن (دفعة)': customer.openingBalance < 0 ? Math.abs(customer.openingBalance) : 0,
        'الرصيد التراكمي': customer.openingBalance,
        'طريقة السداد / البيان': 'رصيد سابق مسجل عند فتح الحساب',
        'ملاحظات / سبب التسوية': customer.notes || '-',
      },
      ...transactions.map((tx, idx) => {
        let typeArabic = 'بضاعة / مبيعات';
        let debit = 0;
        let credit = 0;

        if (tx.type === 'SALE') {
          typeArabic = 'بضاعة (مشتريات)';
          debit = tx.amount;
        } else if (tx.type === 'PAYMENT') {
          typeArabic = 'دفعة نقدية';
          credit = tx.amount;
        } else if (tx.type === 'ADJUSTMENT') {
          typeArabic = 'تسوية رصيد';
          if (tx.adjustmentSign === -1) {
            credit = tx.amount;
          } else {
            debit = tx.amount;
          }
        }

        return {
          'م': idx + 1,
          'التاريخ': new Date(tx.date).toLocaleDateString('ar-EG'),
          'نوع المعاملة': typeArabic,
          'مدين (بضاعة)': debit || 0,
          'دائن (دفعة)': credit || 0,
          'الرصيد التراكمي': tx.balanceAfter !== undefined ? tx.balanceAfter : '-',
          'طريقة السداد / البيان': tx.description || tx.paymentMethod || '-',
          'ملاحظات / سبب التسوية': tx.reasonForAdjustment || '-',
        };
      }),
    ];

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `كشف حساب ${customer.name.substring(0, 20)}`);

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=statement_${encodeURIComponent(customer.name)}.xlsx`);
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تصدير كشف الحساب', error: err.message });
  }
};
