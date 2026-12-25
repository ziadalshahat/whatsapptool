import Store from '../data/store.js';

export const getSettings = async (req, res) => {
  try {
    const settings = await Store.getSettings();
    return res.json({ success: true, data: settings });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب الإعدادات', error: err.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const { companyName, companyPhone, companyAddress, currency, defaultTemplate, phonePrefix } = req.body;
    const updated = await Store.updateSettings({
      companyName,
      companyPhone,
      companyAddress,
      currency,
      defaultTemplate,
      phonePrefix,
    });
    return res.json({ success: true, message: 'تم حفظ الإعدادات بنجاح', data: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل حفظ الإعدادات', error: err.message });
  }
};

export const exportDatabaseBackup = async (req, res) => {
  try {
    const backup = await Store.exportBackup();
    const filename = `backup_balance_whatsapp_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    return res.send(JSON.stringify(backup, null, 2));
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تصدير النسخة الاحتياطية', error: err.message });
  }
};

export const restoreDatabaseBackup = async (req, res) => {
  try {
    let backupData;
    if (req.file) {
      const content = req.file.buffer.toString('utf-8');
      backupData = JSON.parse(content);
    } else if (req.body && req.body.customers) {
      backupData = req.body;
    } else {
      return res.status(400).json({ success: false, message: 'يرجى تقديم ملف أو بيانات النسخة الاحتياطية' });
    }

    await Store.importBackup(backupData);
    return res.json({ success: true, message: 'تم استعادة قاعدة البيانات بنجاح تام' });
  } catch (err) {
    return res.status(400).json({ success: false, message: 'فشل استعادة النسخة الاحتياطية: ' + err.message });
  }
};
