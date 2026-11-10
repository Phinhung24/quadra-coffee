import { useState, useEffect, useMemo } from 'react';
import {
  Plus, Pencil, Trash2, Eye, EyeOff, Search, Utensils, Star, Package, X,
} from 'lucide-react';
import { productApi, categoryApi, ingredientApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, searchList, matches } from '../utils/text';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

const EMPTY_FORM = {
  name: '',
  description: '',
  image: '',
  price: 30000,
  costPrice: 0,
  category: '',
  sizes: [],
  toppings: [],
  isAvailable: true,
  isFeatured: false,
  ingredients: [],
  preparationTime: 3,
};

export default function MenuPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', icon: '☕', color: '#F4A7BB' });

  const load = async () => {
    try {
      const [p, c, i] = await Promise.all([
        productApi.list({}),
        categoryApi.list(),
        ingredientApi.list({}),
      ]);
      setProducts(p.data || []);
      setCategories(c.data || []);
      setIngredients(i.data || []);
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
    let list = products;
    if (activeCat !== 'all') list = list.filter((p) => p.category?._id === activeCat);
    return searchList(list, keyword, ['description']);
  }, [products, activeCat, keyword]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setForm({
      name: p.name,
      description: p.description,
      image: p.image,
      price: p.price,
      costPrice: p.costPrice,
      category: p.category?._id || p.category,
      sizes: p.sizes || [],
      toppings: p.toppings || [],
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      ingredients: (p.ingredients || []).map((x) => ({
        ingredient: x.ingredient?._id || x.ingredient,
        quantity: x.quantity,
        unit: x.unit,
      })),
      preparationTime: p.preparationTime,
    });
    setEditingId(p._id);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Vui lòng nhập tên món');
    if (!form.category) return toast.error('Vui lòng chọn nhóm món');
    if (Number(form.price) < 0) return toast.error('Giá không hợp lệ');

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        costPrice: Number(form.costPrice || 0),
        preparationTime: Number(form.preparationTime || 3),
        ingredients: form.ingredients
          .filter((x) => x.ingredient)
          .map((x) => ({ ...x, quantity: Number(x.quantity) || 0 })),
      };
      if (editingId) {
        await productApi.update(editingId, payload);
        toast.success('Đã cập nhật món');
      } else {
        await productApi.create(payload);
        toast.success('Đã thêm món mới');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p) => {
    try {
      const res = await productApi.toggle(p._id);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Xoá món "${p.name}"?`)) return;
    try {
      await productApi.remove(p._id);
      toast.success('Đã xoá món');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddCategory = async () => {
    if (!catForm.name.trim()) return toast.error('Vui lòng nhập tên nhóm');
    try {
      await categoryApi.create(catForm);
      toast.success('Đã thêm nhóm món');
      setCatModal(false);
      setCatForm({ name: '', icon: '☕', color: '#F4A7BB' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // ---- Helpers form ----
  const setSize = (idx, key, value) =>
    setForm((f) => ({
      ...f,
      sizes: f.sizes.map((s, i) => (i === idx ? { ...s, [key]: value } : s)),
    }));

  const setTopping = (idx, key, value) =>
    setForm((f) => ({
      ...f,
      toppings: f.toppings.map((t, i) => (i === idx ? { ...t, [key]: value } : t)),
    }));

  const setIngredient = (idx, key, value) =>
    setForm((f) => ({
      ...f,
      ingredients: f.ingredients.map((g, i) => (i === idx ? { ...g, [key]: value } : g)),
    }));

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
            placeholder='Tìm món (không dấu: "ca phe", "banh chuoi"...)'
          />
        </div>
        <div style={{ flex: 1 }} />
        {isAdmin && (
          <>
            <button className="btn btn-ghost" onClick={() => setCatModal(true)}>
              <Utensils size={15} /> Nhóm món
            </button>
            <button className="btn" onClick={openCreate}>
              <Plus size={16} /> Thêm món
            </button>
          </>
        )}
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        <button className={`chip ${activeCat === 'all' ? 'active' : ''}`} onClick={() => setActiveCat('all')}>
          Tất cả ({products.length})
        </button>
        {categories.map((c) => {
          const count = products.filter((p) => p.category?._id === c._id).length;
          return (
            <button
              key={c._id}
              className={`chip ${activeCat === c._id ? 'active' : ''}`}
              onClick={() => setActiveCat(c._id)}
            >
              <span>{c.icon}</span> {c.name} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không tìm thấy món" message="Thử từ khoá khác hoặc bỏ bộ lọc" />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Món</th>
                  <th>Nhóm</th>
                  <th>Giá</th>
                  <th>Size</th>
                  <th>Topping</th>
                  <th>Nguyên liệu</th>
                  <th>Trạng thái</th>
                  {isAdmin && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover' }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                            {p.name}
                            {p.isFeatured && <Star size={12} style={{ color: '#ffc94d' }} />}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-500)', maxWidth: 260 }}>
                            {p.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-pink">
                        {p.category?.icon} {p.category?.name}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--pink-600)' }}>{formatCurrency(p.price)}</td>
                    <td>
                      {p.sizes?.length
                        ? p.sizes.map((s) => s.name).join(' / ')
                        : <span style={{ color: 'var(--ink-300)' }}>—</span>}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {p.toppings?.length ? `${p.toppings.length} tuỳ chọn` : '—'}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {p.ingredients?.length ? (
                        <span className="badge badge-muted">
                          <Package size={11} /> {p.ingredients.length}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <span className={`badge ${p.isAvailable ? 'badge-mint' : 'badge-danger'}`}>
                        {p.isAvailable ? 'Đang bán' : 'Tạm ẩn'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            className="btn btn-ghost btn-sm btn-icon"
                            title={p.isAvailable ? 'Ẩn món' : 'Hiện món'}
                            onClick={() => handleToggle(p)}
                          >
                            {p.isAvailable ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(p)}>
                            <Pencil size={14} />
                          </button>
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(p)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== Modal thêm/sửa món ===== */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Cập nhật món' : 'Thêm món mới'}
        size="lg"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleSave} disabled={saving}>
              {saving ? 'Đang lưu...' : '💾 Lưu món'}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field span-2">
            <label>Tên món *</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ví dụ: Bạc Xỉu Sữa Dừa"
            />
          </div>
          <div className="field span-2">
            <label>Mô tả</label>
            <textarea
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Mô tả ngắn món ăn"
            />
          </div>
          <div className="field">
            <label>Nhóm món *</label>
            <select
              className="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Giá bán (VNĐ) *</label>
            <input
              className="input"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Giá vốn (VNĐ)</label>
            <input
              className="input"
              type="number"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Đường dẫn ảnh</label>
            <input
              className="input"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="/images/mon.jpg"
            />
          </div>
          <div className="field">
            <label>Thời gian chuẩn bị (phút)</label>
            <input
              className="input"
              type="number"
              value={form.preparationTime}
              onChange={(e) => setForm({ ...form, preparationTime: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Tuỳ chọn hiển thị</label>
            <div style={{ display: 'flex', gap: 16, paddingTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
                <button
                  className={`switch ${form.isAvailable ? 'on' : ''}`}
                  onClick={() => setForm({ ...form, isAvailable: !form.isAvailable })}
                />
                Đang bán
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
                <button
                  className={`switch ${form.isFeatured ? 'on' : ''}`}
                  onClick={() => setForm({ ...form, isFeatured: !form.isFeatured })}
                />
                Nổi bật
              </label>
            </div>
          </div>
        </div>

        {/* Size */}
        <div className="form-section">
          <div className="form-section-head">
            <b>Kích cỡ & giá</b>
            <button
              className="btn btn-soft btn-sm"
              onClick={() =>
                setForm((f) => ({ ...f, sizes: [...f.sizes, { name: '', priceAdjust: 0 }] }))
              }
            >
              <Plus size={13} /> Thêm size
            </button>
          </div>
          {form.sizes.length === 0 && <div className="form-hint">Chưa có kích cỡ nào</div>}
          {form.sizes.map((s, idx) => (
            <div className="form-row" key={idx}>
              <input
                className="input"
                placeholder="Tên (S/M/L)"
                value={s.name}
                onChange={(e) => setSize(idx, 'name', e.target.value)}
              />
              <input
                className="input"
                type="number"
                placeholder="Chênh lệch giá"
                value={s.priceAdjust}
                onChange={(e) => setSize(idx, 'priceAdjust', Number(e.target.value))}
              />
              <button
                className="btn btn-danger btn-sm btn-icon"
                onClick={() => setForm((f) => ({ ...f, sizes: f.sizes.filter((_, i) => i !== idx) }))}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* Topping */}
        <div className="form-section">
          <div className="form-section-head">
            <b>Topping</b>
            <button
              className="btn btn-soft btn-sm"
              onClick={() =>
                setForm((f) => ({ ...f, toppings: [...f.toppings, { name: '', price: 0, isAvailable: true }] }))
              }
            >
              <Plus size={13} /> Thêm topping
            </button>
          </div>
          {form.toppings.length === 0 && <div className="form-hint">Chưa có topping nào</div>}
          {form.toppings.map((t, idx) => (
            <div className="form-row" key={idx}>
              <input
                className="input"
                placeholder="Tên topping"
                value={t.name}
                onChange={(e) => setTopping(idx, 'name', e.target.value)}
              />
              <input
                className="input"
                type="number"
                placeholder="Giá"
                value={t.price}
                onChange={(e) => setTopping(idx, 'price', Number(e.target.value))}
              />
              <button
                className="btn btn-danger btn-sm btn-icon"
                onClick={() => setForm((f) => ({ ...f, toppings: f.toppings.filter((_, i) => i !== idx) }))}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* Định lượng nguyên liệu */}
        <div className="form-section">
          <div className="form-section-head">
            <b>Định lượng nguyên liệu (tự động trừ kho)</b>
            <button
              className="btn btn-soft btn-sm"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  ingredients: [...f.ingredients, { ingredient: '', quantity: 0, unit: 'kg' }],
                }))
              }
            >
              <Plus size={13} /> Thêm nguyên liệu
            </button>
          </div>
          {form.ingredients.length === 0 && (
            <div className="form-hint">Chưa khai báo nguyên liệu cho món này</div>
          )}
          {form.ingredients.map((g, idx) => {
            const ing = ingredients.find((x) => x._id === g.ingredient);
            return (
              <div className="form-row form-row-3" key={idx}>
                <select
                  className="select"
                  value={g.ingredient}
                  onChange={(e) => {
                    const sel = ingredients.find((x) => x._id === e.target.value);
                    setForm((f) => ({
                      ...f,
                      ingredients: f.ingredients.map((x, i) =>
                        i === idx ? { ...x, ingredient: e.target.value, unit: sel?.unit || x.unit } : x
                      ),
                    }));
                  }}
                >
                  <option value="">-- Chọn nguyên liệu --</option>
                  {ingredients.map((x) => (
                    <option key={x._id} value={x._id}>
                      {x.name} ({x.unit})
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  type="number"
                  step="0.001"
                  placeholder="Số lượng"
                  value={g.quantity}
                  onChange={(e) => setIngredient(idx, 'quantity', e.target.value)}
                />
                <button
                  className="btn btn-danger btn-sm btn-icon"
                  onClick={() =>
                    setForm((f) => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }))
                  }
                >
                  <X size={13} />
                </button>
                {ing && (
                  <div className="form-hint" style={{ gridColumn: '1 / -1', marginTop: -4 }}>
                    Tồn hiện tại: {ing.stock} {ing.unit}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Modal>

      {/* ===== Modal nhóm món ===== */}
      <Modal
        open={catModal}
        title="Thêm nhóm món"
        onClose={() => setCatModal(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setCatModal(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleAddCategory}>
              Thêm nhóm
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field span-2">
            <label>Tên nhóm *</label>
            <input
              className="input"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="Ví dụ: Trà Đặc Sản"
            />
          </div>
          <div className="field">
            <label>Biểu tượng</label>
            <input
              className="input"
              value={catForm.icon}
              onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Màu</label>
            <input
              className="input"
              type="color"
              value={catForm.color}
              onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
              style={{ height: 42, padding: 4 }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
