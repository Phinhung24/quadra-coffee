import { useState, useEffect } from 'react';
import { Search, Plus, Pencil, Trash2, Users, Coffee, CreditCard } from 'lucide-react';
import { tableApi, orderApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, searchList } from '../utils/text';
import Modal from '../components/Modal';

const STATUS = {
  available: { label: 'Trống', className: 'badge-mint' },
  occupied: { label: 'Có khách', className: 'badge-warning' },
  reserved: { label: 'Đã đặt', className: 'badge-sky' },
  dirty: { label: 'Cần dọn', className: 'badge-danger' },
};

const EMPTY = { name: '', area: 'Khu vực chính', capacity: 2, x: 0, y: 0, shape: 'square' };

export default function TablesPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [tables, setTables] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [area, setArea] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const res = await tableApi.list({});
      setTables(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const areas = [...new Set(tables.map((t) => t.area))];
  const filtered = searchList(
    tables.filter((t) => area === 'all' || t.area === area),
    keyword,
    ['area']
  );

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Vui lòng nhật tên bàn');
    try {
      const payload = { ...form, capacity: Number(form.capacity || 2) };
      if (editingId) {
        await tableApi.update(editingId, payload);
        toast.success('Đã cập nhật bàn');
      } else {
        await tableApi.create(payload);
        toast.success('Đã thêm bàn');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Xoá bàn "${t.name}"?`)) return;
    try {
      await tableApi.remove(t._id);
      toast.success('Đã xoá bàn');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const changeStatus = async (t, status) => {
    try {
      await tableApi.updateStatus(t._id, status);
      toast.success(`Đã đổi trạng thái bàn ${t.name}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  /** Chốt hoá đơn đang chờ của bàn (tiền mặt) */
  const settleOrder = async (t) => {
    const order = t.activeOrder;
    if (!order) return;
    if (!window.confirm(`Chốt hoá đơn ${order.orderNo || ''} - ${formatCurrency(order.total)}?`)) return;
    try {
      await orderApi.pay(order._id, {
        paymentMethod: 'cash',
        amountPaid: order.total,
      });
      toast.success(`Đã chốt hoá đơn bàn ${t.name}`);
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

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm bàn / khu vực..."
          />
        </div>
        <div className="chip-row">
          <button className={`chip ${area === 'all' ? 'active' : ''}`} onClick={() => setArea('all')}>
            Tất cả
          </button>
          {areas.map((a) => (
            <button key={a} className={`chip ${area === a ? 'active' : ''}`} onClick={() => setArea(a)}>
              {a}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {isAdmin && (
          <button
            className="btn"
            onClick={() => {
              setForm(EMPTY);
              setEditingId(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Thêm bàn
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="ico"><Coffee size={26} /></div>
          <b>Không tìm thấy bàn</b>
        </div>
      ) : (
        <div className="floor-plan">
          {filtered.map((t) => {
            const st = STATUS[t.status] || STATUS.available;
            return (
              <div key={t._id} className={`floor-table table-${t.status}`}>
                <div className="ft-head">
                  <b>{t.name}</b>
                  <span className={`badge ${st.className}`}>{st.label}</span>
                </div>
                <div className="ft-meta">
                  <span>
                    <Users size={12} /> {t.capacity} chỗ
                  </span>
                  <span>{t.area}</span>
                </div>
                {t.activeOrder && (
                  <div className="ft-order">
                    <span>
                      {t.activeOrder.items?.length || 0} món
                      {t.activeOrder.status === 'pending' && (
                        <em className="ft-pending"> • chưa thanh toán</em>
                      )}
                    </span>
                    <b>{formatCurrency(t.activeOrder.total)}</b>
                  </div>
                )}
                <div className="ft-actions">
                  {t.activeOrder?.status === 'pending' && (
                    <button
                      className="btn btn-sm"
                      onClick={() => settleOrder(t)}
                      title="Chốt hoá đơn đang chờ của bàn này"
                    >
                      <CreditCard size={12} /> Chốt hoá đơn
                    </button>
                  )}
                  {t.status === 'occupied' && (
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => changeStatus(t, 'dirty')}
                      title="Khách đã rời bàn"
                    >
                      Khách rời bàn
                    </button>
                  )}
                  {t.status === 'dirty' && (
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => changeStatus(t, 'available')}
                      title="Đã dọn xong"
                    >
                      Đã dọn xong
                    </button>
                  )}
                  {t.status === 'available' && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => changeStatus(t, 'occupied')}
                      title="Khách đang ngồi"
                    >
                      Có khách
                    </button>
                  )}
                  {isAdmin && (
                    <>
                      <select
                        className="select select-sm"
                        value={t.status}
                        onChange={(e) => changeStatus(t, e.target.value)}
                      >
                        {Object.entries(STATUS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                      <button
                        className="btn btn-ghost btn-sm btn-icon"
                        onClick={() => {
                          setForm({
                            name: t.name,
                            area: t.area,
                            capacity: t.capacity,
                            x: t.x,
                            y: t.y,
                            shape: t.shape,
                          });
                          setEditingId(t._id);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(t)}>
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Cập nhật bàn' : 'Thêm bàn'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleSave}>
              💾 Lưu
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field">
            <label>Tên bàn *</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ví dụ: A1"
            />
          </div>
          <div className="field">
            <label>Khu vực</label>
            <input
              className="input"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Sức chứa</label>
            <input
              className="input"
              type="number"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Hình dạng</label>
            <select
              className="select"
              value={form.shape}
              onChange={(e) => setForm({ ...form, shape: e.target.value })}
            >
              <option value="square">Vuông</option>
              <option value="round">Tròn</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
