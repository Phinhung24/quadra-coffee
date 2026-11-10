import { useState, useEffect, useMemo } from 'react';
import {
  Plus, Pencil, Trash2, Search, Package, ArrowDownToLine, ArrowUpFromLine,
  AlertTriangle, Boxes,
} from 'lucide-react';
import { ingredientApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, searchList } from '../utils/text';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

const EMPTY = { name: '', unit: 'kg', stock: 0, minStock: 0, costPrice: 0, supplier: '', note: '' };

export default function InventoryPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [items, setItems] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState('all'); // all | low
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustType, setAdjustType] = useState('in');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const load = async () => {
    try {
      const res = await ingredientApi.list({});
      setItems(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    let list = searchList(items, keyword, ['supplier']);
    if (filter === 'low') list = list.filter((i) => i.stock <= i.minStock);
    return list;
  }, [items, keyword, filter]);

  const lowCount = items.filter((i) => i.stock <= i.minStock).length;
  const totalValue = items.reduce((s, i) => s + i.stock * i.costPrice, 0);

  const openCreate = () => {
    setForm(EMPTY);
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (ing) => {
    setForm({
      name: ing.name,
      unit: ing.unit,
      stock: ing.stock,
      minStock: ing.minStock,
      costPrice: ing.costPrice,
      supplier: ing.supplier,
      note: ing.note,
    });
    setEditingId(ing._id);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Vui lòng nhập tên nguyên liệu');
    setSaving(true);
    try {
      const payload = {
        ...form,
        stock: Number(form.stock || 0),
        minStock: Number(form.minStock || 0),
        costPrice: Number(form.costPrice || 0),
      };
      if (editingId) {
        await ingredientApi.update(editingId, payload);
        toast.success('Đã cập nhật nguyên liệu');
      } else {
        await ingredientApi.create(payload);
        toast.success('Đã thêm nguyên liệu');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ing) => {
    if (!window.confirm(`Xoá nguyên liệu "${ing.name}"?`)) return;
    try {
      await ingredientApi.remove(ing._id);
      toast.success('Đã xoá nguyên liệu');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAdjust = async () => {
    if (!adjustQty || Number(adjustQty) <= 0) return toast.error('Vui lòng nhập số lượng');
    try {
      const res = await ingredientApi.adjust(adjustItem._id, {
        type: adjustType,
        quantity: Number(adjustQty),
        reason: adjustReason,
      });
      toast.success(res.message);
      setAdjustItem(null);
      setAdjustQty('');
      setAdjustReason('');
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
      <div className="stat-grid" style={{ marginBottom: 18 }}>
        <div className="stat">
          <div className="stat-icon sky"><Boxes size={20} /></div>
          <div>
            <b>{items.length}</b>
            <span>Loại nguyên liệu</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon amber"><AlertTriangle size={20} /></div>
          <div>
            <b style={{ color: lowCount ? 'var(--danger)' : undefined }}>{lowCount}</b>
            <span>Sắp hết / dưới tối thiểu</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-icon mint"><Package size={20} /></div>
          <div>
            <b>{formatCurrency(totalValue)}</b>
            <span>Giá trị tồn kho</span>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder='Tìm nguyên liệu (không dấu: "ca phe", "sua tuoi"...)'
          />
        </div>
        <div className="chip-row">
          <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            Tất cả
          </button>
          <button className={`chip ${filter === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
            <AlertTriangle size={13} /> Cần nhập gấp ({lowCount})
          </button>
        </div>
        <div style={{ flex: 1 }} />
        {isAdmin && (
          <button className="btn" onClick={openCreate}>
            <Plus size={16} /> Thêm nguyên liệu
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không có nguyên liệu phù hợp" />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Nguyên liệu</th>
                  <th>Tồn kho</th>
                  <th>Mức tối thiểu</th>
                  <th>Đơn vị</th>
                  <th>Giá nhập</th>
                  <th>Nhà cung cấp</th>
                  <th>Cảnh báo</th>
                  {isAdmin && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((ing) => {
                  const isLow = ing.stock <= ing.minStock;
                  const pct = ing.minStock > 0 ? Math.min(100, (ing.stock / (ing.minStock * 2)) * 100) : 100;
                  return (
                    <tr key={ing._id}>
                      <td style={{ fontWeight: 700 }}>{ing.name}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <b style={{ color: isLow ? 'var(--danger)' : 'var(--ink-900)' }}>
                            {ing.stock}
                          </b>
                          <div className={`progress ${isLow ? 'danger' : ''}`} style={{ width: 68 }}>
                            <span style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td>{ing.minStock}</td>
                      <td>
                        <span className="badge badge-muted">{ing.unit}</span>
                      </td>
                      <td>{formatCurrency(ing.costPrice)}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--ink-500)' }}>{ing.supplier || '—'}</td>
                      <td>
                        {isLow ? (
                          <span className="badge badge-danger">
                            <AlertTriangle size={11} /> Sắp hết
                          </span>
                        ) : (
                          <span className="badge badge-mint">Bình thường</span>
                        )}
                      </td>
                      {isAdmin && (
                        <td>
                          <div style={{ display: 'flex', gap: 5 }}>
                            <button
                              className="btn btn-mint btn-sm btn-icon"
                              title="Nhập kho"
                              onClick={() => {
                                setAdjustItem(ing);
                                setAdjustType('in');
                              }}
                            >
                              <ArrowDownToLine size={14} />
                            </button>
                            <button
                              className="btn btn-ghost btn-sm btn-icon"
                              title="Xuất kho"
                              onClick={() => {
                                setAdjustItem(ing);
                                setAdjustType('out');
                              }}
                            >
                              <ArrowUpFromLine size={14} />
                            </button>
                            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(ing)}>
                              <Pencil size={14} />
                            </button>
                            <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(ing)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal thêm/sửa */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Cập nhật nguyên liệu' : 'Thêm nguyên liệu'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleSave} disabled={saving}>
              💾 Lưu
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field span-2">
            <label>Tên nguyên liệu *</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ví dụ: Hạt cà phê Arabica"
            />
          </div>
          <div className="field">
            <label>Đơn vị</label>
            <select
              className="select"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              {['kg', 'g', 'l', 'ml', 'ly', 'cái', 'hạt', 'túi', 'hộp'].map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Tồn kho hiện tại</label>
            <input
              className="input"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Mức tối thiểu (cảnh báo)</label>
            <input
              className="input"
              type="number"
              value={form.minStock}
              onChange={(e) => setForm({ ...form, minStock: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Giá nhập / đơn vị (VNĐ)</label>
            <input
              className="input"
              type="number"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
            />
          </div>
          <div className="field span-2">
            <label>Nhà cung cấp</label>
            <input
              className="input"
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
            />
          </div>
          <div className="field span-2">
            <label>Ghi chú</label>
            <input
              className="input"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      {/* Modal nhập/xuất kho */}
      <Modal
        open={Boolean(adjustItem)}
        title={adjustType === 'in' ? 'Nhập kho' : 'Xuất kho'}
        onClose={() => setAdjustItem(null)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setAdjustItem(null)}>
              Huỷ
            </button>
            <button className="btn btn-mint" onClick={handleAdjust}>
              Xác nhận
            </button>
          </>
        }
      >
        {adjustItem && (
          <>
            <div className="badge badge-pink" style={{ marginBottom: 14 }}>
              {adjustItem.name} • Tồn hiện tại: {adjustItem.stock} {adjustItem.unit}
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Loại</label>
                <div className="chip-row">
                  <button
                    className={`chip ${adjustType === 'in' ? 'active' : ''}`}
                    onClick={() => setAdjustType('in')}
                  >
                    <ArrowDownToLine size={13} /> Nhập
                  </button>
                  <button
                    className={`chip ${adjustType === 'out' ? 'active' : ''}`}
                    onClick={() => setAdjustType('out')}
                  >
                    <ArrowUpFromLine size={13} /> Xuất
                  </button>
                </div>
              </div>
              <div className="field">
                <label>Số lượng ({adjustItem.unit})</label>
                <input
                  className="input"
                  type="number"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                />
              </div>
              <div className="field span-2">
                <label>Lý do</label>
                <input
                  className="input"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Ví dụ: Nhập hàng từ nhà cung cấp"
                />
              </div>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
