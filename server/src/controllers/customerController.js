import * as XLSX from 'xlsx';
import Store from '../data/store.js';
import { normalizeEgyptianPhone } from '../utils/phone.js';

export const getCustomers = async (req, res) => {
  try {
    const { search, status, isArchived } = req.query;
    const customers = await Store.getCustomers({ search, status, isArchived });
    return res.json({ success: true, count: customers.length, data: customers });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب بيانات العملاء', error: err.message });
  }
};

export const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await Store.getCustomerById(id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'العميل غير موجود' });
    }
    return res.json({ success: true, data: customer });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب العميل', error: err.message });
  }
};

export const createCustomer = async (req, res) => {
  try {
    const { name, phone, companyName, openingBalance, notes } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'الاسم ورقم الهاتف مطلوبان' });
    }

    const newCustomer = await Store.createCustomer({
      name,
      phone,
      companyName,
      openingBalance: Number(openingBalance || 0),
      notes,
    });

    return res.status(201).json({ success: true, message: 'تمت إضافة العميل بنجاح', data: newCustomer });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, companyName, openingBalance, notes } = req.body;

    const updated = await Store.updateCustomer(id, {
      name,
      phone,
      companyName,
      openingBalance: openingBalance !== undefined ? Number(openingBalance) : undefined,
      notes,
    });

    return res.json({ success: true, message: 'تم تحديث بيانات العميل بنجاح', data: updated });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const toggleArchiveCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { archive } = req.body;
    const updated = await Store.toggleArchiveCustomer(id, archive);
    return res.json({
      success: true,
      message: archive ? 'تم نقل العميل إلى الأرشيف' : 'تم استعادة العميل من الأرشيف',
      data: updated,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    await Store.deleteCustomer(id);
    return res.json({ success: true, message: 'تم حذف العميل وكافة سجلاته نهائياً' });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

// Excel Export
export const exportCustomersExcel = async (req, res) => {
  try {
    const customers = await Store.getCustomers({ isArchived: false });
    
    const rows = customers.map((c, index) => ({
      'م': index + 1,
      'اسم العميل': c.name,
      'رقم الواتساب': c.rawPhone || c.phone,
      'الرقم الدولي': c.phone,
      'الشركة / المحل': c.companyName || '-',
      'الرصيد الافتتاحي': Number(c.openingBalance || 0),
      'إجمالي البضاعة المشتراة': Number(c.totalGoods || 0),
      'إجمالي المدفوعات المستلمة': Number(c.totalPayments || 0),
      'الرصيد الحالي': Number(c.currentBalance || 0),
      'حالة الرصيد': c.currentBalance > 0 ? 'مدين (مستحق عليه)' : c.currentBalance < 0 ? 'دائن (له رصيد)' : 'متزن (صفر)',
      'ملاحظات': c.notes || '',
      'تاريخ الإنشاء': new Date(c.createdAt).toLocaleDateString('ar-EG'),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'قائمة العملاء');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=customers_balance_report.xlsx');
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تصدير ملف الإكسل', error: err.message });
  }
};

// Excel Import
export const importCustomersExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'يرجى رفع ملف إكسل بصيغة .xlsx أو .xls' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json(sheet);

    if (!rawRows || rawRows.length === 0) {
      return res.status(400).json({ success: false, message: 'ملف الإكسل فارغ أو لا يحتوي على صفوف بيانات صالحة' });
    }

    const imported = [];
    const errors = [];

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      // Try to find name and phone by common Arabic and English headers
      const name = row['اسم العميل'] || row['الاسم'] || row['Name'] || row['name'] || row['Customer Name'];
      const phone = row['رقم الواتساب'] || row['الموبايل'] || row['الهاتف'] || row['Phone'] || row['phone'] || row['Mobile'] || row['WhatsApp'];
      const companyName = row['الشركة'] || row['اسم الشركة'] || row['المحل'] || row['Company'] || '';
      const openingBalance = Number(row['الرصيد الافتتاحي'] || row['Opening Balance'] || row['الرصيد'] || 0);
      const notes = row['ملاحظات'] || row['Notes'] || '';

      if (!name || !phone) {
        errors.push(`صف ${i + 2}: الاسم أو رقم الهاتف مفقود`);
        continue;
      }

      try {
        const cust = await Store.createCustomer({
          name: name.toString().trim(),
          phone: phone.toString().trim(),
          companyName: companyName ? companyName.toString().trim() : '',
          openingBalance,
          notes: notes ? notes.toString().trim() : '',
        });
        imported.push(cust);
      } catch (errRow) {
        errors.push(`صف ${i + 2} (${name}): ${errRow.message}`);
      }
    }

    return res.json({
      success: true,
      message: `تم استيراد ${imported.length} عميل بنجاح${errors.length > 0 ? ` (مع ${errors.length} تنبيه)` : ''}`,
      importedCount: imported.length,
      errors,
      imported,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل معالجة ملف الإكسل', error: err.message });
  }
};
