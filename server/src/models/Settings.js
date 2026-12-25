import mongoose from 'mongoose';

const SettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global_settings',
    unique: true,
  },
  companyName: {
    type: String,
    default: 'مؤسسة التجارة والخدمات',
    trim: true,
  },
  companyPhone: {
    type: String,
    default: '',
    trim: true,
  },
  companyAddress: {
    type: String,
    default: '',
    trim: true,
  },
  currency: {
    type: String,
    default: 'جنيه',
    trim: true,
  },
  defaultTemplate: {
    type: String,
    default: `السلام عليكم أستاذ {customer_name}،

نرجو من حضرتكم مراجعة ومطابقة حسابكم لدينا.

رصيد حسابكم الحالي: {balance} جنيه.

برجاء مراجعة الحساب وإبلاغنا في حالة وجود أي اختلاف.

شاكرين حسن تعاونكم.`,
  },
  phonePrefix: {
    type: String,
    default: '20',
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('Settings', SettingsSchema);
