import bcrypt from 'bcryptjs';
import Store from '../data/store.js';
import { generateToken } from '../middleware/auth.js';

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال اسم المستخدم وكلمة المرور' });
    }

    const admin = await Store.getAdminByUsername(username);
    if (!admin) {
      return res.status(401).json({ success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    const token = generateToken(admin);
    return res.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: admin._id,
        username: admin.username,
        name: admin.name || 'مدير النظام',
        role: admin.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في الخادم أثناء تسجيل الدخول', error: err.message });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.json({
      success: true,
      user: {
        id: req.user._id,
        username: req.user.username,
        name: req.user.name,
        role: req.user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'خطأ في جلب بيانات المستخدم', error: err.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'يرجى تقديم كلمة المرور الحالية والجديدة' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف' });
    }

    const admin = await Store.getAdminByUsername(req.user.username);
    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'كلمة المرور الحالية غير صحيحة' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await Store.updateAdminPassword(admin._id, newHash);

    return res.json({ success: true, message: 'تم تحديث كلمة المرور بنجاح' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل تغيير كلمة المرور', error: err.message });
  }
};
