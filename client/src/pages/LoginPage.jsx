import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, Zap, BarChart3, Package, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      toast.success(`Xin chào ${user.fullName}!`);
      navigate('/pos', { replace: true });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fill = (u, p) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="login-page">
      <div className="login-visual">
        <div className="logo-xl">Q</div>
        <h1>QUADRA COFFEE</h1>
        <p>Hệ thống quản lý quán cà phê & trà sữa toàn diện — bán hàng nhanh, quản lý kho chặt chẽ, báo cáo minh bạch.</p>

        <div className="login-feats">
          <div className="login-feat">
            <span className="dot"><Zap size={15} /></span> POS bán hàng siêu tốc, hỗ trợ VietQR
          </div>
          <div className="login-feat">
            <span className="dot"><Coffee size={15} /></span> Quản lý thực đơn, size, topping, tùy chọn đá/đường
          </div>
          <div className="login-feat">
            <span className="dot"><Package size={15} /></span> Tự động trừ kho & cảnh báo tồn kho thấp
          </div>
          <div className="login-feat">
            <span className="dot"><BarChart3 size={15} /></span> Báo cáo doanh thu, thu - chi, lợi nhuận
          </div>
          <div className="login-feat">
            <span className="dot"><ShieldCheck size={15} /></span> Phân quyền Admin / Nhân viên an toàn
          </div>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-box">
          <h2>Đăng nhập</h2>
          <div className="sub">Nhập thông tin tài khoản để truy cập hệ thống</div>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="username">Tên đăng nhập</label>
              <input
                id="username"
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Mật khẩu</label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="badge badge-danger" style={{ width: '100%', justifyContent: 'center', padding: '9px' }}>
                {error}
              </div>
            )}

            <button className="btn btn-lg btn-block" disabled={loading} type="submit">
              {loading ? <div className="spinner" style={{ width: 18, height: 18, borderTopColor: '#fff' }} /> : 'Đăng nhập'}
            </button>
          </form>

          <div className="demo-accounts">
            <b>🔑 Tài khoản dùng thử</b>
            <div style={{ marginBottom: 4 }}>
              Admin (chủ quán): <code>admin</code> / <code>admin123</code>{' '}
              <button className="btn btn-soft btn-sm" type="button" onClick={() => fill('admin', 'admin123')}>
                dùng
              </button>
            </div>
            <div>
              Nhân viên: <code>staff</code> / <code>staff123</code>{' '}
              <button className="btn btn-soft btn-sm" type="button" onClick={() => fill('staff', 'staff123')}>
                dùng
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
