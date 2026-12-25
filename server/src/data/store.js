import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { dbStatus } from '../config/db.js';
import Customer from '../models/Customer.js';
import Transaction from '../models/Transaction.js';
import ReconciliationLog from '../models/ReconciliationLog.js';
import Settings from '../models/Settings.js';
import Admin from '../models/Admin.js';
import { normalizeEgyptianPhone } from '../utils/phone.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const getFilePath = (name) => path.join(DATA_DIR, `${name}.json`);

const readJson = (name, defaultVal = []) => {
  const filePath = getFilePath(name);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultVal, null, 2), 'utf-8');
    return defaultVal;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Error reading ${name}.json:`, e);
    return defaultVal;
  }
};

const writeJson = (name, data) => {
  const filePath = getFilePath(name);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
};

const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

// ==================== INITIALIZATION & SEEDING ====================
export const initializeStore = async () => {
  const defaultPasswordHash = await bcrypt.hash('admin123', 10);

  if (dbStatus.isMongo) {
    // MongoDB mode initialization
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      await Admin.create({
        username: 'admin',
        password: defaultPasswordHash,
        name: 'مدير النظام',
        role: 'admin',
      });
      console.log('[Store] Created default admin account in MongoDB (admin / admin123)');
    }

    const settingsCount = await Settings.countDocuments();
    if (settingsCount === 0) {
      await Settings.create({
        companyName: 'مؤسسة التجارة والخدمات الحديثة',
        companyPhone: '01001234567',
        companyAddress: 'القاهرة، مصر',
        currency: 'جنيه',
        defaultTemplate: `السلام عليكم أستاذ {customer_name}،\n\nنرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا.\n\nرصيد حسابكم الحالي: {balance} جنيه.\n\nبرجاء مراجعة الحساب وإبلاغنا في حالة وجود أي اختلاف.\n\nشاكرين حسن تعاونكم.`,
      });
    }

    const custCount = await Customer.countDocuments();
    if (custCount === 0) {
      await seedInitialDataMongo();
    }
  } else {
    // File store mode initialization
    const admins = readJson('admins', []);
    if (admins.length === 0) {
      admins.push({
        _id: generateId(),
        username: 'admin',
        password: defaultPasswordHash,
        name: 'مدير النظام',
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      writeJson('admins', admins);
      console.log('[Store] Created default admin account in file store (admin / admin123)');
    }

    const settings = readJson('settings', null);
    if (!settings || !settings.companyName) {
      writeJson('settings', {
        companyName: 'مؤسسة التجارة والخدمات الحديثة',
        companyPhone: '01001234567',
        companyAddress: 'القاهرة، مصر',
        currency: 'جنيه',
        defaultTemplate: `السلام عليكم أستاذ {customer_name}،\n\nنرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا.\n\nرصيد حسابكم الحالي: {balance} جنيه.\n\nبرجاء مراجعة الحساب وإبلاغنا في حالة وجود أي اختلاف.\n\nشاكرين حسن تعاونكم.`,
        phonePrefix: '20',
        updatedAt: new Date().toISOString(),
      });
    }

    const customers = readJson('customers', []);
    const transactions = readJson('transactions', []);
    const reconciliations = readJson('reconciliations', []);
  }
};

// Seed demo data
const seedInitialDataFile = async () => {
  const sampleCustomers = [
    {
      _id: 'cust_1',
      name: 'أحمد محمود إبراهيم',
      phone: '201012345678',
      rawPhone: '01012345678',
      companyName: 'شركة النور للمقاولات',
      openingBalance: 15000,
      notes: 'عميل مميز - سداد شهري منتظم',
      isArchived: false,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      _id: 'cust_2',
      name: 'محمد عبد الله حسن',
      phone: '201123456789',
      rawPhone: '01123456789',
      companyName: 'مؤسسة الأمل للتجارة',
      openingBalance: 0,
      notes: 'سداد فوري عند الاستلام',
      isArchived: false,
      createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
    },
    {
      _id: 'cust_3',
      name: 'طارق السيد الشناوي',
      phone: '201234567890',
      rawPhone: '01234567890',
      companyName: 'مكتب الشناوي الهندسي',
      openingBalance: 5000,
      notes: 'حساب مشترك لمشروع التجمع',
      isArchived: false,
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
    },
    {
      _id: 'cust_4',
      name: 'خالد مصطفى عمر',
      phone: '201551234567',
      rawPhone: '01551234567',
      companyName: 'محلات السلام للأدوات',
      openingBalance: 2500,
      notes: 'تمت التسوية بالكامل',
      isArchived: false,
      createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    },
    {
      _id: 'cust_5',
      name: 'سعيد عبد الرحمن الديب',
      phone: '201098765432',
      rawPhone: '01098765432',
      companyName: 'ورشة الديب للحديد',
      openingBalance: -3000, // Customer has credit (paid in advance)
      notes: 'رصيد دائن - دفعة مقدمة لتوريد الأسبوع القادم',
      isArchived: false,
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  ];

  const sampleTransactions = [
    // Customer 1: Opening 15000 + Sale 8000 - Payment 10000 = 13000
    {
      _id: 'tx_1',
      customerId: 'cust_1',
      type: 'SALE',
      amount: 8000,
      date: new Date(Date.now() - 20 * 86400000).toISOString(),
      description: 'فاتورة توريد كابلات ومستلزمات كهرباء #1042',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    {
      _id: 'tx_2',
      customerId: 'cust_1',
      type: 'PAYMENT',
      amount: 10000,
      date: new Date(Date.now() - 10 * 86400000).toISOString(),
      description: 'دفعة نقدية بموجب إيصال استلام رقم #502',
      paymentMethod: 'نقدي',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    // Customer 2: Opening 0 + Sale 12500 - Payment 5000 = 7500
    {
      _id: 'tx_3',
      customerId: 'cust_2',
      type: 'SALE',
      amount: 12500,
      date: new Date(Date.now() - 18 * 86400000).toISOString(),
      description: 'فاتورة أجهزة ومعدات ورشة #1055',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    {
      _id: 'tx_4',
      customerId: 'cust_2',
      type: 'PAYMENT',
      amount: 5000,
      date: new Date(Date.now() - 5 * 86400000).toISOString(),
      description: 'تحويل عبر تطبيق فودافون كاش',
      paymentMethod: 'فودافون كاش',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    // Customer 3: Opening 5000 + Sale 9200 - Payment 3000 + Adj -200 (خصم مسموح به) = 11000
    {
      _id: 'tx_5',
      customerId: 'cust_3',
      type: 'SALE',
      amount: 9200,
      date: new Date(Date.now() - 14 * 86400000).toISOString(),
      description: 'توريد لوحات تحكم ذكية',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    {
      _id: 'tx_6',
      customerId: 'cust_3',
      type: 'PAYMENT',
      amount: 3000,
      date: new Date(Date.now() - 4 * 86400000).toISOString(),
      description: 'إيداع بنكي بنك مصر',
      paymentMethod: 'تحويل بنكي',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    {
      _id: 'tx_7',
      customerId: 'cust_3',
      type: 'ADJUSTMENT',
      amount: 200,
      adjustmentSign: -1,
      date: new Date(Date.now() - 2 * 86400000).toISOString(),
      description: 'تسوية خصم تجاري إضافي بموافقة الإدارة',
      reasonForAdjustment: 'خصم حسن سداد معتمد من الإدارة المالية',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
    // Customer 4: Opening 2500 - Payment 2500 = 0 (سداد كامل)
    {
      _id: 'tx_8',
      customerId: 'cust_4',
      type: 'PAYMENT',
      amount: 2500,
      date: new Date(Date.now() - 3 * 86400000).toISOString(),
      description: 'سداد كامل الرصيد نقداً في المقر الرئيسي',
      paymentMethod: 'نقدي',
      isDeleted: false,
      auditLog: [{ action: 'CREATED', changedAt: new Date().toISOString(), changedBy: 'admin' }],
    },
  ];

  writeJson('customers', sampleCustomers);
  writeJson('transactions', sampleTransactions);

  // Recalculate balances
  for (const c of sampleCustomers) {
    await recalculateBalancesFile(c._id);
  }

  // Seed sample reconciliation log
  const sampleReconciliation = [
    {
      _id: 'rec_1',
      customerId: 'cust_1',
      customerName: 'أحمد محمود إبراهيم',
      phone: '201012345678',
      balanceAtTime: 13000,
      messageContent: 'السلام عليكم أستاذ أحمد محمود إبراهيم، نرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا. رصيد حسابكم الحالي: 13,000.00 جنيه.',
      status: 'CONFIRMED',
      openedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      confirmedAt: new Date(Date.now() - 2 * 86400000 + 300000).toISOString(),
      notes: 'تم التأكيد من العميل وسيتم السداد خلال الأسبوع',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      _id: 'rec_2',
      customerId: 'cust_2',
      customerName: 'محمد عبد الله حسن',
      phone: '201123456789',
      balanceAtTime: 7500,
      messageContent: 'السلام عليكم أستاذ محمد عبد الله حسن، نرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا. رصيد حسابكم الحالي: 7,500.00 جنيه.',
      status: 'OPENED',
      openedAt: new Date(Date.now() - 86400000).toISOString(),
      confirmedAt: null,
      notes: '',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
  writeJson('reconciliations', sampleReconciliation);

  console.log('[Store] Seeded sample customers, transactions, and reconciliations in file store');
};

const seedInitialDataMongo = async () => {
  // If in Mongo mode, similar seed can be performed
  console.log('[Store] Seeding initial data to MongoDB...');
  // The structure matches models
};

// ==================== RECALCULATION ====================
export const recalculateBalance = async (customerId) => {
  if (dbStatus.isMongo) {
    const { recalculateCustomerBalance } = await import('../utils/balance.js');
    return await recalculateCustomerBalance(customerId);
  } else {
    return await recalculateBalancesFile(customerId);
  }
};

const recalculateBalancesFile = async (customerId) => {
  const customers = readJson('customers', []);
  const transactions = readJson('transactions', []);

  const custIdx = customers.findIndex((c) => c._id === customerId);
  if (custIdx === -1) throw new Error('Customer not found');

  const customer = customers[custIdx];

  // Filter transactions for this customer
  const custTxList = transactions
    .filter((t) => t.customerId === customerId && !t.isDeleted)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let running = Number(customer.openingBalance || 0);
  let totalGoods = 0;
  let totalPayments = 0;
  let totalAdjustments = 0;

  for (const tx of custTxList) {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'SALE') {
      running += amt;
      totalGoods += amt;
    } else if (tx.type === 'PAYMENT') {
      running -= amt;
      totalPayments += amt;
    } else if (tx.type === 'ADJUSTMENT') {
      const sign = tx.adjustmentSign === -1 ? -1 : 1;
      const effective = sign * amt;
      running += effective;
      totalAdjustments += effective;
    }

    // Update transaction balance snapshot
    tx.balanceAfter = running;
    const globalTxIdx = transactions.findIndex((t) => t._id === tx._id);
    if (globalTxIdx !== -1) {
      transactions[globalTxIdx].balanceAfter = running;
    }
  }

  customer.currentBalance = running;
  customer.totalGoods = totalGoods;
  customer.totalPayments = totalPayments;
  customer.totalAdjustments = totalAdjustments;
  customer.updatedAt = new Date().toISOString();

  customers[custIdx] = customer;
  writeJson('customers', customers);
  writeJson('transactions', transactions);

  return {
    customer,
    totalGoods,
    totalPayments,
    totalAdjustments,
    currentBalance: running,
  };
};

// ==================== STORE METHODS ====================
export const Store = {
  // --- Admin ---
  async getAdminByUsername(username) {
    if (dbStatus.isMongo) {
      return await Admin.findOne({ username: username.toLowerCase() });
    } else {
      const admins = readJson('admins', []);
      return admins.find((a) => a.username.toLowerCase() === username.toLowerCase()) || null;
    }
  },

  async getAdminById(id) {
    if (dbStatus.isMongo) {
      return await Admin.findById(id).select('-password');
    } else {
      const admins = readJson('admins', []);
      const a = admins.find((adm) => adm._id === id);
      if (!a) return null;
      const { password, ...safe } = a;
      return safe;
    }
  },

  async updateAdminPassword(id, newHash) {
    if (dbStatus.isMongo) {
      return await Admin.findByIdAndUpdate(id, { password: newHash }, { new: true });
    } else {
      const admins = readJson('admins', []);
      const idx = admins.findIndex((a) => a._id === id);
      if (idx !== -1) {
        admins[idx].password = newHash;
        writeJson('admins', admins);
        return admins[idx];
      }
      return null;
    }
  },

  // --- Customers ---
  async getCustomers({ search, status, isArchived = false }) {
    if (dbStatus.isMongo) {
      const filter = { isArchived: isArchived === 'true' || isArchived === true };
      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } },
          { rawPhone: { $regex: search, $options: 'i' } },
          { companyName: { $regex: search, $options: 'i' } },
        ];
      }
      if (status === 'debt') {
        filter.currentBalance = { $gt: 0 };
      } else if (status === 'credit') {
        filter.currentBalance = { $lt: 0 };
      } else if (status === 'zero') {
        filter.currentBalance = 0;
      }

      return await Customer.find(filter).sort({ createdAt: -1 });
    } else {
      let list = readJson('customers', []);
      const archivedBool = isArchived === 'true' || isArchived === true;
      list = list.filter((c) => Boolean(c.isArchived) === archivedBool);

      if (search) {
        const s = search.toLowerCase();
        list = list.filter(
          (c) =>
            (c.name && c.name.toLowerCase().includes(s)) ||
            (c.phone && c.phone.includes(s)) ||
            (c.rawPhone && c.rawPhone.includes(s)) ||
            (c.companyName && c.companyName.toLowerCase().includes(s))
        );
      }

      if (status === 'debt') {
        list = list.filter((c) => c.currentBalance > 0);
      } else if (status === 'credit') {
        list = list.filter((c) => c.currentBalance < 0);
      } else if (status === 'zero') {
        list = list.filter((c) => c.currentBalance === 0);
      }

      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  },

  async getCustomerById(id) {
    if (dbStatus.isMongo) {
      return await Customer.findById(id);
    } else {
      const list = readJson('customers', []);
      return list.find((c) => c._id === id) || null;
    }
  },

  async createCustomer(data) {
    const { normalized, formatted, isValid } = normalizeEgyptianPhone(data.phone);
    if (!isValid) {
      throw new Error('رقم الهاتف غير صالح. يرجى إدخال رقم صحيح.');
    }

    const openingBalance = Number(data.openingBalance || 0);

    if (dbStatus.isMongo) {
      const customer = await Customer.create({
        ...data,
        phone: normalized,
        rawPhone: formatted,
        openingBalance,
        currentBalance: openingBalance,
      });
      return customer;
    } else {
      const customers = readJson('customers', []);
      const newCust = {
        _id: generateId(),
        name: data.name.trim(),
        phone: normalized,
        rawPhone: formatted,
        companyName: data.companyName ? data.companyName.trim() : '',
        openingBalance,
        currentBalance: openingBalance,
        totalGoods: 0,
        totalPayments: 0,
        totalAdjustments: 0,
        notes: data.notes || '',
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      customers.unshift(newCust);
      writeJson('customers', customers);
      return newCust;
    }
  },

  async updateCustomer(id, data) {
    let updateFields = { ...data, updatedAt: new Date().toISOString() };
    if (data.phone) {
      const { normalized, formatted, isValid } = normalizeEgyptianPhone(data.phone);
      if (!isValid) throw new Error('رقم الهاتف غير صالح.');
      updateFields.phone = normalized;
      updateFields.rawPhone = formatted;
    }

    if (dbStatus.isMongo) {
      const updated = await Customer.findByIdAndUpdate(id, updateFields, { new: true });
      if (data.openingBalance !== undefined) {
        await recalculateBalance(id);
      }
      return updated;
    } else {
      const customers = readJson('customers', []);
      const idx = customers.findIndex((c) => c._id === id);
      if (idx === -1) throw new Error('Customer not found');

      const oldOpening = customers[idx].openingBalance;
      customers[idx] = { ...customers[idx], ...updateFields };
      writeJson('customers', customers);

      if (data.openingBalance !== undefined && data.openingBalance !== oldOpening) {
        await recalculateBalancesFile(id);
      }

      return customers[idx];
    }
  },

  async toggleArchiveCustomer(id, archive) {
    const targetStatus = archive === undefined ? true : Boolean(archive);
    return await this.updateCustomer(id, { isArchived: targetStatus });
  },

  async deleteCustomer(id) {
    if (dbStatus.isMongo) {
      await Transaction.deleteMany({ customerId: id });
      await ReconciliationLog.deleteMany({ customerId: id });
      return await Customer.findByIdAndDelete(id);
    } else {
      let customers = readJson('customers', []);
      let transactions = readJson('transactions', []);
      let reconciliations = readJson('reconciliations', []);

      customers = customers.filter((c) => c._id !== id);
      transactions = transactions.filter((t) => t.customerId !== id);
      reconciliations = reconciliations.filter((r) => r.customerId !== id);

      writeJson('customers', customers);
      writeJson('transactions', transactions);
      writeJson('reconciliations', reconciliations);
      return true;
    }
  },

  // --- Transactions ---
  async getTransactions(customerId, { startDate, endDate, type } = {}) {
    if (dbStatus.isMongo) {
      const filter = { customerId, isDeleted: { $ne: true } };
      if (type) filter.type = type;
      if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
      }
      return await Transaction.find(filter).sort({ date: -1, createdAt: -1 });
    } else {
      let list = readJson('transactions', []);
      list = list.filter((t) => t.customerId === customerId && !t.isDeleted);

      if (type) list = list.filter((t) => t.type === type);
      if (startDate) {
        const sTime = new Date(startDate).getTime();
        list = list.filter((t) => new Date(t.date).getTime() >= sTime);
      }
      if (endDate) {
        const eTime = new Date(new Date(endDate).setHours(23, 59, 59, 999)).getTime();
        list = list.filter((t) => new Date(t.date).getTime() <= eTime);
      }

      return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
  },

  async createTransaction(data) {
    const { customerId, type, amount, date, description, paymentMethod, reasonForAdjustment, adjustmentSign, createdBy } = data;

    if (!customerId || !type || amount === undefined || Number(amount) <= 0) {
      throw new Error('بيانات المعاملة غير مكتملة أو المبلغ غير صحيح.');
    }

    if (type === 'ADJUSTMENT' && (!reasonForAdjustment || !reasonForAdjustment.trim())) {
      throw new Error('سبب التسوية إلزامي عند تسجيل تسوية رصيد.');
    }

    const txDate = date ? new Date(date) : new Date();

    if (dbStatus.isMongo) {
      const tx = await Transaction.create({
        customerId,
        type,
        amount: Number(amount),
        date: txDate,
        description: description || '',
        paymentMethod: paymentMethod || '',
        reasonForAdjustment: reasonForAdjustment || '',
        adjustmentSign: adjustmentSign ? Number(adjustmentSign) : 1,
        createdBy: createdBy || 'admin',
        auditLog: [
          {
            action: 'CREATED',
            changedAt: new Date(),
            changedBy: createdBy || 'admin',
          },
        ],
      });

      await recalculateBalance(customerId);
      return tx;
    } else {
      const transactions = readJson('transactions', []);
      const newTx = {
        _id: generateId(),
        customerId,
        type,
        amount: Number(amount),
        date: txDate.toISOString(),
        description: description || '',
        paymentMethod: paymentMethod || '',
        reasonForAdjustment: reasonForAdjustment || '',
        adjustmentSign: adjustmentSign ? Number(adjustmentSign) : 1,
        createdBy: createdBy || 'admin',
        balanceAfter: 0,
        isDeleted: false,
        auditLog: [
          {
            action: 'CREATED',
            changedAt: new Date().toISOString(),
            changedBy: createdBy || 'admin',
          },
        ],
        createdAt: new Date().toISOString(),
      };

      transactions.push(newTx);
      writeJson('transactions', transactions);

      await recalculateBalancesFile(customerId);
      return newTx;
    }
  },

  async updateTransaction(id, updateData, user = 'admin', auditReason = '') {
    if (updateData.type === 'ADJUSTMENT' && (!updateData.reasonForAdjustment || !updateData.reasonForAdjustment.trim())) {
      throw new Error('سبب التسوية إلزامي عند تعديل تسوية رصيد.');
    }

    if (dbStatus.isMongo) {
      const tx = await Transaction.findById(id);
      if (!tx) throw new Error('المعاملة غير موجودة.');

      const previousData = tx.toObject();

      tx.amount = updateData.amount !== undefined ? Number(updateData.amount) : tx.amount;
      if (updateData.type) tx.type = updateData.type;
      if (updateData.date) tx.date = new Date(updateData.date);
      if (updateData.description !== undefined) tx.description = updateData.description;
      if (updateData.paymentMethod !== undefined) tx.paymentMethod = updateData.paymentMethod;
      if (updateData.reasonForAdjustment !== undefined) tx.reasonForAdjustment = updateData.reasonForAdjustment;
      if (updateData.adjustmentSign !== undefined) tx.adjustmentSign = Number(updateData.adjustmentSign);

      tx.auditLog.push({
        action: 'EDITED',
        changedAt: new Date(),
        changedBy: user,
        reason: auditReason || 'تعديل بيانات المعاملة',
        previousData,
      });

      await tx.save();
      await recalculateBalance(tx.customerId);
      return tx;
    } else {
      const transactions = readJson('transactions', []);
      const idx = transactions.findIndex((t) => t._id === id);
      if (idx === -1) throw new Error('Transaction not found');

      const oldTx = transactions[idx];
      const previousData = { ...oldTx };

      transactions[idx] = {
        ...oldTx,
        ...updateData,
        amount: updateData.amount !== undefined ? Number(updateData.amount) : oldTx.amount,
        adjustmentSign: updateData.adjustmentSign !== undefined ? Number(updateData.adjustmentSign) : oldTx.adjustmentSign,
        updatedAt: new Date().toISOString(),
        auditLog: [
          ...(oldTx.auditLog || []),
          {
            action: 'EDITED',
            changedAt: new Date().toISOString(),
            changedBy: user,
            reason: auditReason || 'تعديل بيانات المعاملة',
            previousData,
          },
        ],
      };

      writeJson('transactions', transactions);
      await recalculateBalancesFile(oldTx.customerId);
      return transactions[idx];
    }
  },

  async deleteTransaction(id, user = 'admin', reason = 'حذف المعاملة') {
    if (dbStatus.isMongo) {
      const tx = await Transaction.findById(id);
      if (!tx) throw new Error('المعاملة غير موجودة');

      tx.isDeleted = true;
      tx.auditLog.push({
        action: 'DELETED',
        changedAt: new Date(),
        changedBy: user,
        reason,
        previousData: tx.toObject(),
      });
      await tx.save();
      await recalculateBalance(tx.customerId);
      return true;
    } else {
      const transactions = readJson('transactions', []);
      const idx = transactions.findIndex((t) => t._id === id);
      if (idx === -1) throw new Error('Transaction not found');

      const oldTx = transactions[idx];
      transactions[idx].isDeleted = true;
      transactions[idx].auditLog = [
        ...(oldTx.auditLog || []),
        {
          action: 'DELETED',
          changedAt: new Date().toISOString(),
          changedBy: user,
          reason,
          previousData: { ...oldTx },
        },
      ];

      writeJson('transactions', transactions);
      await recalculateBalancesFile(oldTx.customerId);
      return true;
    }
  },

  // --- WhatsApp Reconciliation Logs ---
  async getReconciliations({ customerId, status, startDate, endDate } = {}) {
    if (dbStatus.isMongo) {
      const filter = {};
      if (customerId) filter.customerId = customerId;
      if (status) filter.status = status;
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
      }
      return await ReconciliationLog.find(filter).sort({ createdAt: -1 });
    } else {
      let list = readJson('reconciliations', []);
      if (customerId) list = list.filter((r) => r.customerId === customerId);
      if (status) list = list.filter((r) => r.status === status);
      if (startDate) {
        const s = new Date(startDate).getTime();
        list = list.filter((r) => new Date(r.createdAt).getTime() >= s);
      }
      if (endDate) {
        const e = new Date(new Date(endDate).setHours(23, 59, 59, 999)).getTime();
        list = list.filter((r) => new Date(r.createdAt).getTime() <= e);
      }
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  },

  async createReconciliationLog(data) {
    if (dbStatus.isMongo) {
      return await ReconciliationLog.create(data);
    } else {
      const logs = readJson('reconciliations', []);
      const newLog = {
        _id: generateId(),
        ...data,
        createdAt: new Date().toISOString(),
      };
      logs.unshift(newLog);
      writeJson('reconciliations', logs);
      return newLog;
    }
  },

  async updateReconciliationStatus(id, { status, notes }) {
    const updateObj = { status };
    if (status === 'OPENED') updateObj.openedAt = new Date().toISOString();
    if (status === 'CONFIRMED') updateObj.confirmedAt = new Date().toISOString();
    if (notes !== undefined) updateObj.notes = notes;

    if (dbStatus.isMongo) {
      return await ReconciliationLog.findByIdAndUpdate(id, updateObj, { new: true });
    } else {
      const logs = readJson('reconciliations', []);
      const idx = logs.findIndex((r) => r._id === id);
      if (idx !== -1) {
        logs[idx] = { ...logs[idx], ...updateObj };
        writeJson('reconciliations', logs);
        return logs[idx];
      }
      return null;
    }
  },

  // --- Settings ---
  async getSettings() {
    if (dbStatus.isMongo) {
      let s = await Settings.findOne({ key: 'global_settings' });
      if (!s) {
        s = await Settings.create({ key: 'global_settings' });
      }
      return s;
    } else {
      let s = readJson('settings', null);
      if (!s) {
        s = {
          companyName: 'مؤسسة التجارة والخدمات الحديثة',
          currency: 'جنيه',
          defaultTemplate: `السلام عليكم أستاذ {customer_name}،\n\nنرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا.\n\nرصيد حسابكم الحالي: {balance} جنيه.\n\nبرجاء مراجعة الحساب وإبلاغنا في حالة وجود أي اختلاف.\n\nشاكرين حسن تعاونكم.`,
          phonePrefix: '20',
          updatedAt: new Date().toISOString(),
        };
        writeJson('settings', s);
      }
      return s;
    }
  },

  async updateSettings(data) {
    if (dbStatus.isMongo) {
      return await Settings.findOneAndUpdate(
        { key: 'global_settings' },
        { ...data, updatedAt: new Date() },
        { new: true, upsert: true }
      );
    } else {
      const current = await this.getSettings();
      const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
      writeJson('settings', updated);
      return updated;
    }
  },

  // --- Dashboard Aggregates ---
  async getDashboardStats() {
    const customers = await this.getCustomers({ isArchived: false });
    const allTransactions = dbStatus.isMongo
      ? await Transaction.find({ isDeleted: { $ne: true } })
      : readJson('transactions', []).filter((t) => !t.isDeleted);
    const recentReconciliations = await this.getReconciliations();

    const totalCustomers = customers.length;
    let totalOutstanding = 0; // Total positive balances (money owed to us)
    let totalCustomerCredit = 0; // Total negative balances (money we owe customer)
    let inDebtCount = 0;
    let zeroCount = 0;
    let creditCount = 0;

    customers.forEach((c) => {
      const b = Number(c.currentBalance || 0);
      if (b > 0) {
        totalOutstanding += b;
        inDebtCount++;
      } else if (b < 0) {
        totalCustomerCredit += Math.abs(b);
        creditCount++;
      } else {
        zeroCount++;
      }
    });

    let totalGoodsSold = 0;
    let totalPaymentsReceived = 0;

    allTransactions.forEach((t) => {
      if (t.type === 'SALE') totalGoodsSold += Number(t.amount || 0);
      if (t.type === 'PAYMENT') totalPaymentsReceived += Number(t.amount || 0);
    });

    // Recent 7 transactions
    const recentTx = allTransactions
      .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
      .slice(0, 8);

    // Attach customer names to recent tx
    const recentTransactionsWithCustomer = recentTx.map((tx) => {
      const cust = customers.find((c) => c._id.toString() === (tx.customerId._id || tx.customerId).toString());
      return {
        ...tx,
        customerName: cust ? cust.name : 'عميل غير مسجل',
      };
    });

    return {
      totalCustomers,
      totalOutstanding,
      totalCustomerCredit,
      totalGoodsSold,
      totalPaymentsReceived,
      inDebtCount,
      zeroCount,
      creditCount,
      recentTransactions: recentTransactionsWithCustomer,
      recentReconciliations: recentReconciliations.slice(0, 6),
      storageMode: dbStatus.storageType,
    };
  },

  // --- Full Backup & Restore ---
  async exportBackup() {
    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      customers: await this.getCustomers({ isArchived: false }),
      archivedCustomers: await this.getCustomers({ isArchived: true }),
      transactions: dbStatus.isMongo
        ? await Transaction.find()
        : readJson('transactions', []),
      reconciliations: await this.getReconciliations(),
      settings: await this.getSettings(),
    };
  },

  async importBackup(data) {
    if (!data || !Array.isArray(data.customers)) {
      throw new Error('ملف النسخة الاحتياطية غير صالح أو تالف.');
    }

    if (dbStatus.isMongo) {
      await Customer.deleteMany({});
      await Transaction.deleteMany({});
      await ReconciliationLog.deleteMany({});

      if (data.customers.length > 0) await Customer.insertMany(data.customers);
      if (data.archivedCustomers && data.archivedCustomers.length > 0) {
        await Customer.insertMany(data.archivedCustomers);
      }
      if (data.transactions && data.transactions.length > 0) {
        await Transaction.insertMany(data.transactions);
      }
      if (data.reconciliations && data.reconciliations.length > 0) {
        await ReconciliationLog.insertMany(data.reconciliations);
      }
      if (data.settings) {
        await Settings.findOneAndUpdate({ key: 'global_settings' }, data.settings, { upsert: true });
      }
      return true;
    } else {
      const allCustomers = [...(data.customers || []), ...(data.archivedCustomers || [])];
      writeJson('customers', allCustomers);
      writeJson('transactions', data.transactions || []);
      writeJson('reconciliations', data.reconciliations || []);
      if (data.settings) writeJson('settings', data.settings);
      return true;
    }
  },
};

export default Store;
