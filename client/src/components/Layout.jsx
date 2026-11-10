import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutGrid, Coffee, Package, BarChart3, Settings as SettingsIcon,
  Menu as MenuIcon, LogOut, Users, ReceiptText, Menu as MenuBars, X, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ingredientApi } from '../api';

const NAV_ITEMS = [
  { to: '/pos', label: 'Bán hàng (POS)', icon: LayoutGrid, group: 'Vận hành' },
  { to: '/tables', label: 'Sơ đồ bàn', icon: Coffee, group: 'Vận hành' },
  { to: '/orders', label: 'Đơn hàng', icon: ReceiptText, group: 'Vận hành' },
  { to: '/menu', label: 'Thực đơn', icon: MenuIcon, group: 'Quản trị' },
  { to: '/inventory', label: 'Kho & Nguyên liệu', icon: Package, group: 'Quản trị' },
  { to: '/stats', label: 'Thống kê & Báo cáo', icon: BarChart3, group: 'Quản trị' },
  { to: '/settings', label: 'Cài đặt & Tài khoản', icon: SettingsIcon, group: 'Quản trị' },
];

const TITLES = {
  '/pos': 'Bán hàng (POS)',
  '/tables': 'Sơ đồ bàn',
  '/orders': 'Quản lý đơn hàng',
  '/menu': 'Quản lý thực đơn',
  '/inventory': 'Kho & Nguyên liệu',
  '/stats': 'Thống kê & Báo cáo',
  '/settings': 'Cài đặt hệ thống',
};

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);

  // Kiểm tra cảnh báo tồn kho
  useEffect(() => {
    const checkLowStock = async () => {
      try {
        const res = await ingredientApi.lowStock();
        setLowStockCount(res.count || 0);
      } catch {
        /* bỏ qua */
      }
    };
    checkLowStock();
    const timer = setInterval(checkLowStock, 120000);
    return () => clearInterval(timer);
  }, []);

  const groups = [...new Set(NAV_ITEMS.map((n) => n.group))];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">Q</div>
          <div className="brand-text">
            <b>QUADRA Coffee</b>
            <span>Quản lý quán cà phê</span>
          </div>
          <button
            className="btn btn-ghost btn-icon menu-toggle"
            style={{ marginLeft: 'auto' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="nav">
          {groups.map((group) => (
            <div key={group}>
              <div className="nav-label">{group}</div>
              {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                const Icon = item.icon;
                const showBadge = item.to === '/inventory' && lowStockCount > 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={17} />
                    {item.label}
                    {showBadge && <span className="nav-badge">{lowStockCount}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          {lowStockCount > 0 && (
            <div
              className="badge badge-danger"
              style={{ width: '100%', justifyContent: 'center', marginBottom: 10, padding: '7px' }}
            >
              <AlertTriangle size={13} /> {lowStockCount} nguyên liệu sắp hết
            </div>
          )}
          <button className="btn btn-ghost btn-block" onClick={handleLogout}>
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            className="btn btn-ghost btn-icon menu-toggle"
            onClick={() => setSidebarOpen(true)}
          >
            <MenuBars size={18} />
          </button>
          <h1>{TITLES[location.pathname] || 'QUADRA Coffee'}</h1>
          <div className="spacer" />
          <div className="user-chip" title={`${user?.fullName} (${user?.role})`}>
            <div className="avatar">{user?.fullName?.charAt(0)?.toUpperCase() || 'Q'}</div>
            <div className="meta">
              <b>{user?.fullName}</b>
              <span>{isAdmin ? 'Chủ quán (Admin)' : 'Nhân viên'}</span>
            </div>
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
