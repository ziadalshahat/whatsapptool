import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Landmark, Lock, User, ArrowLeft, ShieldCheck } from 'lucide-react';

export const LoginPage = () => {
  const { login } = useAuth();
  const { addToast } = useToast();
  const [username, setUsername] = useState('admin');
  const [password, setPasswordData] = useState('admin123');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      addToast('يرجى إدخال اسم المستخدم وكلمة المرور', 'error');
      return;
    }

    try {
      setLoading(true);
      await login(username.trim(), password);
      addToast('مرحباً بك! تم تسجيل الدخول بنجاح', 'success');
    } catch (err) {
      addToast(err.message || 'فشل تسجيل الدخول', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0f2744',
        padding: '20px',
        backgroundImage: 'radial-gradient(circle at 50% 30%, #1a365d 0%, #0a192f 100%)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
          overflow: 'hidden',
          animation: 'slideUp 0.3s ease-out',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0f2744, #143258)',
            padding: '32px 24px',
            textAlign: 'center',
            color: '#ffffff',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #0d9488, #14b8a6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: '0 8px 16px rgba(13, 148, 136, 0.3)',
            }}
          >
            <Landmark size={28} color="#ffffff" />
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff' }}>
            نظام مطابقة أرصدة العملاء
          </h2>
          <p style={{ fontSize: '12px', color: '#2dd4bf', marginTop: '4px' }}>
            Customer Balance & WhatsApp Reconciliation
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '28px' }}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
              اسم المستخدم
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                placeholder="اسم المستخدم (admin)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ paddingRight: '40px' }}
                required
              />
              <User
                size={18}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
              كلمة المرور
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                className="form-control"
                placeholder="كلمة المرور"
                value={password}
                onChange={(e) => setPasswordData(e.target.value)}
                style={{ paddingRight: '40px' }}
                required
              />
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-teal"
            disabled={loading}
            style={{ width: '100%', padding: '12px', fontSize: '15px', fontWeight: 700 }}
          >
            {loading ? 'جاري التحقق...' : 'تسجيل الدخول إلى النظام'}
          </button>

          {/* Quick Demo Credentials Info */}
          <div
            style={{
              marginTop: '20px',
              padding: '10px 14px',
              backgroundColor: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              fontSize: '11px',
              color: '#64748b',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 600, color: '#0f2744', marginBottom: '2px' }}>
              بيانات الدخول الافتراضية للتجربة:
            </div>
            <div>اسم المستخدم: <code>admin</code> | كلمة المرور: <code>admin123</code></div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
