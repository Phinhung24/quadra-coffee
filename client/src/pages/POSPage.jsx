import { useState, useEffect, useMemo } from 'react';
import {
  Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote,
  QrCode, Truck, ShoppingBag, Utensils, X, Printer, Percent, Ticket,
} from 'lucide-react';
import { productApi, orderApi, tableApi, settingsApi } from '../api';
import { useCartStore } from '../store/cartStore';
import { useToast } from '../context/ToastContext';
import { formatCurrency, searchList, matches } from '../utils/text';
import ProductOptionModal from '../components/ProductOptionModal';
import PrintBill from '../components/PrintBill';
import EmptyState from '../components/EmptyState';

const ORDER_TYPES = [
  { key: 'dine-in', label: 'Ăn tại bàn', icon: Utensils },
  { key: 'takeaway', label: 'Mang đi', icon: ShoppingBag },
  { key: 'delivery', label: 'Giao hàng', icon: Truck },
];

const PAYMENT_METHODS = [
  { key: 'cash', label: 'Tiền mặt', icon: Banknote },
  { key: 'transfer', label: 'Chuyển khoản', icon: CreditCard },
  { key: 'vietqr', label: 'VietQR', icon: QrCode },
];

export default function POSPage() {
  const toast = useToast();
  const cart = useCartStore();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [shop, setShop] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [tableOpen, setTableOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [bill, setBill] = useState(null);
  const [qrData, setQrData] = useState('');
  const [qrError, setQrError] = useState('');

  // ===== Load dữ liệu =====
  const loadProducts = async () => {
    try {
      const res = await productApi.list({});
      setProducts(res.data || []);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await productApi.list({});
      const unique = [];
      (res.data || []).forEach((p) => {
        if (p.category && !unique.some((c) => c._id === p.category._id)) {
          unique.push(p.category);
        }
      });
      setCategories(unique);
    } catch {
      /* ignore */
    }
  };

  const loadTables = async () => {
    try {
      const res = await tableApi.list({});
      setTables(res.data || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadProducts(), loadCategories(), loadTables()]);
      try {
        const res = await settingsApi.get();
        setShop(res.data);
      } catch {
        /* ignore */
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Lọc sản phẩm (tìm kiếm không dấu) =====
  const filtered = useMemo(() => {
    let list = products;
    if (activeCat !== 'all') {
      list = list.filter((p) => p.category?._id === activeCat);
    }
    // Tìm kiếm không dấu: "ca phe" vẫn ra "Cà phê"
    list = searchList(list, keyword, ['description']);
    return list;
  }, [products, activeCat, keyword]);

  const handleSelectProduct = (product) => {
    const hasOptions =
      product.sizes?.length > 0 ||
      product.toppings?.length > 0 ||
      product.options?.ice?.length > 0;
    if (hasOptions) {
      setSelected(product);
    } else {
      cart.addItem(product, {});
      toast.success(`Đã thêm ${product.name}`);
    }
  };

  const confirmOptions = (options) => {
    cart.addItem(selected, options);
    toast.success(`Đã thêm ${selected.name}`);
    setSelected(null);
  };

  // ===== Thanh toán =====
  const openPayment = () => {
    if (!cart.items.length) {
      toast.error('Giỏ hàng đang trống');
      return;
    }
    setAmountPaid(String(cart.total()));
    setPayMethod('cash');
    setQrData('');
    setQrError('');
    setPayOpen(true);
  };

  /** Sinh mã QR VietQR theo số tiền hiện tại */
  const fetchQR = async () => {
    setQrError('');
    setQrData('');
    try {
      const res = await settingsApi.generateQR({
        amount: cart.total(),
        addInfo: `QUADRA ${cart.orderType === 'dine-in' ? cart.table?.name || '' : cart.customer?.name || ''}`.trim(),
      });
      setQrData(res.data?.qrDataUrl || '');
    } catch (err) {
      setQrError(err.message);
    }
  };

  const handlePay = async () => {
    try {
      const payload = {
        type: cart.orderType,
        table: cart.orderType === 'dine-in' ? cart.table?._id : null,
        items: cart.items.map((i) => ({
          product: i.product,
          quantity: i.quantity,
          size: i.size,
          toppings: i.toppings,
          ice: i.ice,
          sugar: i.sugar,
          note: i.note,
        })),
        customer: cart.customer,
        discount: cart.discount,
        discountType: cart.discountType,
        shippingFee: cart.orderType === 'delivery' ? cart.shippingFee : 0,
        note: cart.note,
      };

      const created = await orderApi.create(payload);
      const paid = await orderApi.pay(created.data._id, {
        paymentMethod: payMethod,
        amountPaid: Number(amountPaid) || created.data.total,
      });

      setBill(paid.data);
      setPayOpen(false);
      cart.clear();
      loadTables();
      toast.success(`Thanh toán thành công • ${formatCurrency(paid.data.total)}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const selectTable = (table) => {
    cart.setTable({ _id: table._id, name: table.name });
    setTableOpen(false);
    toast.success(`Đã chọn bàn ${table.name}`);
  };

  const changeAmount = (value) => {
    setAmountPaid(String(value).replace(/[^0-9]/g, ''));
  };

  const quickCash = (v) => setAmountPaid(String(v));

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  const paid = Number(amountPaid) || 0;
  const change = Math.max(0, paid - cart.total());

  return (
    <div className="pos-layout">
      {/* ============ CỘT TRÁI: MENU ============ */}
      <div className="pos-menu">
        <div className="toolbar">
          <div className="search-box" style={{ maxWidth: 'none' }}>
            <Search size={16} />
            <input
              className="input"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm món (không dấu cũng ra: “ca phe”, “banh chuoi”...)"
            />
          </div>
        </div>

        <div className="chip-row" style={{ marginBottom: 16 }}>
          <button
            className={`chip ${activeCat === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCat('all')}
          >
            Tất cả
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              className={`chip ${activeCat === c._id ? 'active' : ''}`}
              onClick={() => setActiveCat(c._id)}
            >
              <span>{c.icon}</span> {c.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Không tìm thấy món nào"
            message={`Không có món khớp với "${keyword}". Thử tìm không dấu ví dụ: "ca phe", "tra sua", "banh".`}
          />
        ) : (
          <div className="grid-cards">
            {filtered.map((p) => (
              <button
                key={p._id}
                className="product-card"
                onClick={() => handleSelectProduct(p)}
                disabled={!p.isAvailable}
              >
                <div className="pc-img">
                  {p.image ? (
                    <img src={p.image} alt={p.name} loading="lazy" />
                  ) : (
                    <div className="pc-img-ph">☕</div>
                  )}
                  {!p.isAvailable && <span className="pc-hide">Hết hàng</span>}
                  {p.isFeatured && <span className="pc-featured">★</span>}
                </div>
                <div className="pc-body">
                  <div className="pc-name">{p.name}</div>
                  <div className="pc-price">{formatCurrency(p.price)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ============ CỘT PHẢI: GIỎ HÀNG ============ */}
      <aside className="pos-cart">
        <div className="cart-head">
          <div className="chip-row" style={{ marginBottom: 10 }}>
            {ORDER_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  className={`chip ${cart.orderType === t.key ? 'active' : ''}`}
                  onClick={() => cart.setOrderType(t.key)}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>

          {cart.orderType === 'dine-in' && (
            <button className="btn btn-ghost btn-block" onClick={() => setTableOpen(true)}>
              {cart.table ? `🪑 Bàn: ${cart.table.name}` : '🪑 Chọn bàn'}
            </button>
          )}

          {(cart.orderType === 'delivery' || cart.orderType === 'takeaway') && (
            <div className="cart-customer">
              <input
                className="input"
                placeholder="Tên khách"
                value={cart.customer.name}
                onChange={(e) => cart.setCustomer({ ...cart.customer, name: e.target.value })}
              />
              {cart.orderType === 'delivery' && (
                <>
                  <input
                    className="input"
                    placeholder="SĐT"
                    value={cart.customer.phone}
                    onChange={(e) => cart.setCustomer({ ...cart.customer, phone: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="Địa chỉ giao hàng"
                    value={cart.customer.address}
                    onChange={(e) => cart.setCustomer({ ...cart.customer, address: e.target.value })}
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="cart-items">
          {cart.items.length === 0 ? (
            <EmptyState title="Giỏ hàng trống" message="Chọn món bên trái để bắt đầu" icon={<ShoppingCart size={26} />} />
          ) : (
            cart.items.map((i) => (
              <div className="cart-item" key={i.key}>
                {i.image && <img src={i.image} alt={i.name} />}
                <div className="ci-info">
                  <div className="ci-name">{i.name}</div>
                  <div className="ci-meta">
                    {i.size && <span>{i.size}</span>}
                    {i.ice !== '100' && <span>Đá {i.ice}%</span>}
                    {i.sugar !== '100' && <span>Đường {i.sugar}%</span>}
                    {i.toppings?.length > 0 && <span>+{i.toppings.map((t) => t.name).join(', ')}</span>}
                  </div>
                  <div className="ci-qty">
                    <button className="btn btn-ghost btn-sm" onClick={() => cart.updateQuantity(i.key, i.quantity - 1)}>
                      <Minus size={12} />
                    </button>
                    <b>{i.quantity}</b>
                    <button className="btn btn-ghost btn-sm" onClick={() => cart.updateQuantity(i.key, i.quantity + 1)}>
                      <Plus size={12} />
                    </button>
                    <span className="ci-price">{formatCurrency(i.total)}</span>
                  </div>
                </div>
                <button className="btn btn-danger btn-sm ci-del" onClick={() => cart.removeItem(i.key)}>
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cart-foot">
          <div className="cart-sum">
            <div><span>Tạm tính</span><span>{formatCurrency(cart.subtotal())}</span></div>
            {cart.discount > 0 && (
              <div style={{ color: 'var(--danger)' }}>
                <span>Giảm giá</span>
                <span>-{formatCurrency(cart.discountAmount())}</span>
              </div>
            )}
            {cart.orderType === 'delivery' && (
              <div>
                <span>Phí giao hàng</span>
                <span>
                  <input
                    className="input input-inline"
                    type="number"
                    value={cart.shippingFee}
                    onChange={(e) => cart.setShippingFee(Number(e.target.value))}
                  />
                </span>
              </div>
            )}
            <div className="cart-total">
              <span>TỔNG</span>
              <span>{formatCurrency(cart.total())}</span>
            </div>
          </div>

          <div className="cart-actions">
            <div className="discount-row">
              <div className="chip-row">
                <button
                  className={`chip ${cart.discountType === 'amount' ? 'active' : ''}`}
                  onClick={() => cart.setDiscountType('amount')}
                >
                  <Ticket size={13} /> Số tiền
                </button>
                <button
                  className={`chip ${cart.discountType === 'percent' ? 'active' : ''}`}
                  onClick={() => cart.setDiscountType('percent')}
                >
                  <Percent size={13} /> %
                </button>
              </div>
              <input
                className="input input-inline"
                type="number"
                value={cart.discount}
                onChange={(e) => cart.setDiscount(Number(e.target.value))}
                placeholder="Chiết khấu"
              />
            </div>
            <button className="btn btn-lg btn-block" onClick={openPayment}>
              <CreditCard size={17} /> Thanh toán ({cart.itemCount()} món)
            </button>
            <button className="btn btn-ghost btn-block btn-sm" onClick={() => cart.clear()}>
              <X size={14} /> Xoá giỏ
            </button>
          </div>
        </div>
      </aside>

      {/* ===== Modal tuỳ chọn món ===== */}
      <ProductOptionModal
        open={Boolean(selected)}
        product={selected}
        onClose={() => setSelected(null)}
        onConfirm={confirmOptions}
      />

      {/* ===== Modal chọn bàn ===== */}
      {tableOpen && (
        <div className="modal-backdrop" onClick={() => setTableOpen(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Chọn bàn</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setTableOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="table-grid">
                {tables
                  .filter((t) => t.status === 'available')
                  .map((t) => (
                    <button key={t._id} className="table-chip" onClick={() => selectTable(t)}>
                      <b>{t.name}</b>
                      <span>{t.area}</span>
                    </button>
                  ))}
              </div>
              {tables.filter((t) => t.status === 'available').length === 0 && (
                <EmptyState title="Không có bàn trống" message="Tất cả bàn đang có khách" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal thanh toán ===== */}
      {payOpen && (
        <div className="modal-backdrop" onClick={() => setPayOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Thanh toán</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setPayOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="pay-summary">
                <div><span>Tạm tính</span><span>{formatCurrency(cart.subtotal())}</span></div>
                {cart.discount > 0 && (
                  <div><span>Giảm giá</span><span>-{formatCurrency(cart.discountAmount())}</span></div>
                )}
                {cart.orderType === 'delivery' && cart.shippingFee > 0 && (
                  <div><span>Phí giao hàng</span><span>{formatCurrency(cart.shippingFee)}</span></div>
                )}
                <div className="pay-total"><span>CẦN THU</span><span>{formatCurrency(cart.total())}</span></div>
              </div>

              <div className="field" style={{ marginTop: 16 }}>
                <label>Phương thức thanh toán</label>
                <div className="chip-row">
                  {PAYMENT_METHODS.map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.key}
                        className={`chip ${payMethod === p.key ? 'active' : ''}`}
                        onClick={() => {
                          setPayMethod(p.key);
                          if (p.key === 'vietqr') fetchQR();
                        }}
                      >
                        <Icon size={14} /> {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {payMethod === 'vietqr' && (
                <div className="vietqr-box">
                  {qrData ? (
                    <>
                      <div className="vietqr-img">
                        <img src={qrData} alt="QR VietQR" />
                      </div>
                      <div className="vietqr-name">{shop?.shopName}</div>
                      <div>Số tài khoản: <b>{shop?.vietqr?.accountNumber}</b></div>
                      <div>Chủ tài khoản: <b>{shop?.vietqr?.accountName}</b></div>
                      <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--ink-500)' }}>
                        Số tiền: <b>{formatCurrency(cart.total())}</b>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="vietqr-name">{shop?.shopName}</div>
                      <div>Số tài khoản: <b>{shop?.vietqr?.accountNumber || 'Chưa cấu hình'}</b></div>
                      <div>Chủ tài khoản: <b>{shop?.vietqr?.accountName}</b></div>
                      {qrError && (
                        <div style={{ marginTop: 8, color: 'var(--danger)', fontSize: 12 }}>{qrError}</div>
                      )}
                    </>
                  )}
                </div>
              )}

              {payMethod === 'cash' && (
                <div className="field" style={{ marginTop: 16 }}>
                  <label>Tiền khách trả</label>
                  <input
                    className="input"
                    type="number"
                    value={amountPaid}
                    onChange={(e) => changeAmount(e.target.value)}
                  />
                  <div className="chip-row" style={{ marginTop: 8 }}>
                    {[cart.total(), 50000, 100000, 200000, 500000].map((v, idx) => (
                      <button key={idx} className="chip" onClick={() => quickCash(v)}>
                        {formatCurrency(v)}
                      </button>
                    ))}
                  </div>
                  {change > 0 && (
                    <div className="pay-change">
                      Tiền thừa: <b>{formatCurrency(change)}</b>
                    </div>
                  )}
                </div>
              )}

              {payMethod === 'transfer' && (
                <div className="field" style={{ marginTop: 16 }}>
                  <label>Số tiền chuyển khoản</label>
                  <input
                    className="input"
                    type="number"
                    value={amountPaid}
                    onChange={(e) => changeAmount(e.target.value)}
                  />
                  {change > 0 && (
                    <div className="pay-change">
                      Tiền thừa: <b>{formatCurrency(change)}</b>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setPayOpen(false)}>
                Huỷ
              </button>
              <button className="btn btn-lg" onClick={handlePay}>
                Xác nhận thanh toán
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal hoá đơn ===== */}
      {bill && (
        <div className="modal-backdrop" onClick={() => setBill(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Hoá đơn {bill.orderNo}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setBill(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="pay-summary">
                <div className="pay-total"><span>TỔNG CỘNG</span><span>{formatCurrency(bill.total)}</span></div>
              </div>
              <div className="bill-items">
                {bill.items.map((it, idx) => (
                  <div key={idx} className="bill-row">
                    <span>
                      {it.quantity}× {it.name}
                      {it.size ? ` (${it.size})` : ''}
                    </span>
                    <b>{formatCurrency(it.total)}</b>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-foot">
              <PrintBill order={bill} shop={shop} />
              <button className="btn" onClick={() => setBill(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
