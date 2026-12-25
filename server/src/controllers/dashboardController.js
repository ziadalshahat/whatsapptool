import Store from '../data/store.js';

export const getDashboardData = async (req, res) => {
  try {
    const stats = await Store.getDashboardStats();
    return res.json({
      success: true,
      data: stats,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في استخراج مؤشرات لوحة التحكم', error: err.message });
  }
};
