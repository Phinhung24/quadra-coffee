import { useState, useEffect } from 'react';
import {
  BarChart3, TrendingUp, TrendingDown, Wallet, Trophy, Plus, Trash2,
  DollarSign, PieChart, Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, LineChart, Line, PieChart as RPieChart, Pie, Cell,
} from 'recharts';
import { statsApi, transactionApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/text';
import Modal from '../components/Modal';

const PIE_COLORS = ['#f4a7bb', '#a8d5ba', '#8fc7e8', '#f5c26b', '#d9a7c7', '#b8a9d9', '#ff9f80'];

const PAYMENT_COLORS = { cash: '#f4a7bb', transfer: '#8fc7e8', vietqr: '#a8d5ba', card: '#f5c26b' };

export default function StatsPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [tab, setTab] = useState('revenue');
  const [range, setRange] = useState('7');
  const [dash, setDash] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [top, setTop] = useState([]);
  const [finance, setFinance] = useState(null);
  const [loading, setLoading] = useState(true);

  const [expOpen, setExpOpen] = useState(false);
  const [expForm, setExpForm] = useState({ type: 'expense', category: 'Nguyên liệu', amount: '', description: '' });

  const getRange = () => {
    const days = Number(range);
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 3600 * 1000);
    return { from: from.toISOString(), to: to.toISOString() };
  };

  const load = async () => {
    setLoading(true);
    try {
      const params = getRange();
      const [d, r, t, f] = await Promise.all([
        statsApi.dashboard(),
        statsApi.revenue(params),
        statsApi.topProducts({ limit: 10 }),
        statsApi.finance(params),
      ]);
      setDash(d.data);
      setRevenue(r.data);
      setTop(t.data || []);
      setFinance(f.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const handleAddTransaction = async () => {
    if (!expForm.amount || Number(expForm.amount) <= 0) return toast.error('Vui lòng nhập số tiền');
    try {
      await transactionApi.create({
        type: expForm.type,
        category: expForm.category,
        amount: Number(expForm.amount),
        description: expForm.description,
      });
      toast.success('Đã ghi nhận giao dịch');
      setExpOpen(false);
      setExpForm({ type: 'expense', category: 'Nguyên liệu', amount: '', description: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xoá giao dịch này?')) return;
    try {
      await transactionApi.remove(id);
      toast.success('Đã xoá');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  const paymentData = revenue
    ? Object.entries(revenue.byPayment || {}).map(([k, v]) => ({
        name: { cash: 'Tiền mặt', transfer: 'Chuyển khoản', vietqr: 'VietQR', card: 'Thẻ' }[k] || k,
        value: v,
        color: PAYMENT_COLORS[k] || '#ccc',
      }))
    : [];

  const typeData = revenue
    ? Object.entries(revenue.byType || {}).map(([k, v]) => ({
        name: { 'dine-in': 'Ăn tại bàn', takeaway: 'Mang đi', delivery: 'Giao hàng' }[k] || k,
        value: v,
      }))
    : [];

  return (
    <div>
      <div className="tabs">
        {[
          { k: 'revenue', label: '📈 Doanh thu', icon: BarChart3 },
          { k: 'top', label: '🏆 Top món bán chạy', icon: Trophy },
          { k: 'finance', label: '💰 Thu - chi & Lợi nhuận', icon: Wallet },
        ].map((t) => (
          <button key={t.k} className={`tab ${tab === t.k ? 'active' : ''}`} onClick={() => setTab(t.k)}>
            {t.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <div className="chip-row" style={{ margin: '8px 0' }}>
          {[
            { k: '7', label: '7 ngày' },
            { k: '30', label: '30 ngày' },
            { k: '90', label: '3 tháng' },
            { k: '365', label: '1 năm' },
          ].map((r) => (
            <button key={r.k} className={`chip ${range === r.k ? 'active' : ''}`} onClick={() => setRange(r.k)}>
              <Calendar size={12} /> {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== Tổng quan ===== */}
      <div className="stat-grid" style={{ marginBottom: 18 }}>
        <div className="stat">
          <div className="stat-icon pink"><DollarSign size={20} /></div>
          <div>
            <b>{formatCurrency(dash?.todayRevenue || 0)}</b>
            <span>Doanh thu hôm nay</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon mint"><TrendingUp size={20} /></div>
          <div>
            <b>{formatCurrency(dash?.monthRevenue || 0)}</b>
            <span>Doanh thu tháng này</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon sky"><PieChart size={20} /></div>
          <div>
            <b>{dash?.todayOrderCount || 0}</b>
            <span>Đơn hôm nay</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon amber"><Wallet size={20} /></div>
          <div>
            <b>{formatCurrency(dash?.averageOrderValue || 0)}</b>
            <span>TB mỗi đơn</span>
          </div>
        </div>
      </div>

      {/* ===== DOANH THU ===== */}
      {tab === 'revenue' && revenue && (
        <>
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-head">
              <div className="card-title">
                <BarChart3 size={17} /> Doanh thu theo ngày
              </div>
              <div style={{ textAlign: 'right' }}>
                <b style={{ color: 'var(--pink-600)', fontSize: 17 }}>
                  {formatCurrency(revenue.totalRevenue)}
                </b>
                <div style={{ fontSize: 12, color: 'var(--ink-500)' }}>
                  {revenue.totalOrders} đơn trong khoảng thời gian
                </div>
              </div>
            </div>
            <div className="card-body" style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenue.revenueByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0e6ea" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8b8291' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#8b8291' }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(v) => formatCurrency(v)}
                    contentStyle={{ borderRadius: 12, border: '1px solid #f0e6ea' }}
                  />
                  <Legend />
                  <Bar dataKey="revenue" name="Doanh thu" fill="#f4a7bb" radius={[7, 7, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
            <div className="card">
              <div className="card-head">
                <div className="card-title">💳 Theo phương thức thanh toán</div>
              </div>
              <div className="card-body" style={{ height: 280 }}>
                {paymentData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RPieChart>
                      <Pie data={paymentData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={92} paddingAngle={3}>
                        {paymentData.map((_, i) => (
                          <Cell key={i} fill={paymentData[i].color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Legend />
                    </RPieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty">Chưa có dữ liệu</div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div className="card-title">🍽️ Theo loại phục vụ</div>
              </div>
              <div className="card-body" style={{ height: 280 }}>
                {typeData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RPieChart>
                      <Pie data={typeData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={92} paddingAngle={3}>
                        {typeData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Legend />
                    </RPieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty">Chưa có dữ liệu</div>
                )}
              </div>
            </div>
          </div>

          {revenue.revenueByMonth?.length > 0 && (
            <div className="card" style={{ marginTop: 18 }}>
              <div className="card-head">
                <div className="card-title">📆 Doanh thu theo tháng</div>
              </div>
              <div className="card-body" style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenue.revenueByMonth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0e6ea" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8b8291' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#8b8291' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ borderRadius: 12 }} />
                    <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#a8d5ba" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== TOP MÓN ===== */}
      {tab === 'top' && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">
              <Trophy size={17} /> Top 10 món bán chạy
            </div>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>Món</th>
                  <th>Số lượng bán</th>
                  <th>Doanh thu</th>
                  <th>Thiên hạ</th>
                </tr>
              </thead>
              <tbody>
                {top.map((p, idx) => {
                  const max = top[0]?.quantity || 1;
                  return (
                    <tr key={p.product}>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background: idx === 0 ? '#ffd94d' : idx < 3 ? '#ffe9a8' : '#f4f1f5',
                            color: idx < 3 ? '#7a5200' : '#8b8291',
                          }}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
                          {p.image && (
                            <img
                              src={p.image}
                              alt={p.name}
                              style={{ width: 38, height: 38, borderRadius: 9, objectFit: 'cover' }}
                            />
                          )}
                          <b>{p.name}</b>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{p.quantity}</td>
                      <td style={{ color: 'var(--pink-600)', fontWeight: 700 }}>{formatCurrency(p.revenue)}</td>
                      <td style={{ width: 180 }}>
                        <div className="progress">
                          <span style={{ width: `${(p.quantity / max) * 100}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {top.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty">Chưa có dữ liệu bán hàng</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== THU - CHI ===== */}
      {tab === 'finance' && finance && (
        <>
          <div className="stat-grid" style={{ marginBottom: 18 }}>
            <div className="stat">
              <div className="stat-icon mint"><TrendingUp size={20} /></div>
              <div>
                <b style={{ color: 'var(--success)' }}>{formatCurrency(finance.income)}</b>
                <span>Tổng thu</span>
              </div>
            </div>
            <div className="stat">
              <div className="stat-icon pink"><TrendingDown size={20} /></div>
              <div>
                <b style={{ color: 'var(--danger)' }}>{formatCurrency(finance.expense)}</b>
                <span>Tổng chi</span>
              </div>
            </div>
            <div className="stat">
              <div className="stat-icon sky"><Wallet size={20} /></div>
              <div>
                <b>{formatCurrency(finance.profit)}</b>
                <span>Lợi nhuận gộp</span>
              </div>
            </div>
            <div className="stat">
              <div className="stat-icon amber"><DollarSign size={20} /></div>
              <div>
                <b style={{ color: 'var(--pink-600)' }}>{formatCurrency(finance.netProfit)}</b>
                <span>Lợi nhuận ròng</span>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-head">
              <div className="card-title">📊 Biểu đồ thu - chi</div>
            </div>
            <div className="card-body" style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={finance.byDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0e6ea" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8b8291' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#8b8291' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ borderRadius: 12 }} />
                  <Legend />
                  <Bar dataKey="income" name="Thu" fill="#a8d5ba" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Chi" fill="#f4a7bb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">🧾 Lịch sử giao dịch</div>
              {isAdmin && (
                <button className="btn btn-sm" onClick={() => setExpOpen(true)}>
                  <Plus size={14} /> Ghi chi
                </button>
              )}
            </div>
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Loại</th>
                    <th>Hạng mục</th>
                    <th>Mô tả</th>
                    <th>Người thực hiện</th>
                    <th>Số tiền</th>
                    {isAdmin && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {(finance.transactions || []).map((t) => (
                    <tr key={t._id}>
                      <td style={{ fontSize: 12.5 }}>{formatDate(t.date)}</td>
                      <td>
                        <span className={`badge ${t.type === 'income' ? 'badge-mint' : 'badge-danger'}`}>
                          {t.type === 'income' ? 'Thu' : 'Chi'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{t.category}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--ink-500)' }}>{t.description}</td>
                      <td style={{ fontSize: 12.5 }}>{t.performedBy}</td>
                      <td
                        style={{
                          fontWeight: 800,
                          color: t.type === 'income' ? 'var(--success)' : 'var(--danger)',
                        }}
                      >
                        {t.type === 'income' ? '+' : '-'}
                        {formatCurrency(t.amount)}
                      </td>
                      {isAdmin && (
                        <td>
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(t._id)}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {(finance.transactions || []).length === 0 && (
                    <tr>
                      <td colSpan={7}>
                        <div className="empty">Chưa có giao dịch nào</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal ghi chi */}
      <Modal
        open={expOpen}
        title="Ghi nhận giao dịch"
        onClose={() => setExpOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setExpOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleAddTransaction}>
              Lưu
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field">
            <label>Loại</label>
            <select
              className="select"
              value={expForm.type}
              onChange={(e) => setExpForm({ ...expForm, type: e.target.value })}
            >
              <option value="expense">Chi (phí)</option>
              <option value="income">Thu (bổ sung)</option>
            </select>
          </div>
          <div className="field">
            <label>Hạng mục</label>
            <select
              className="select"
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            >
              {['Nguyên liệu', 'Tiền thuê', 'Lương nhân viên', 'Điện nước', 'Thiết bị', 'Marketing', 'Khác'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Số tiền (VNĐ)</label>
            <input
              className="input"
              type="number"
              value={expForm.amount}
              onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Mô tả</label>
            <input
              className="input"
              value={expForm.description}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
              placeholder="Ví dụ: Nhập 20kg hạt cà phê"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
