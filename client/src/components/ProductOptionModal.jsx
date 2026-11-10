import { useState, useEffect } from 'react';
import Modal from './Modal';
import { formatCurrency } from '../utils/text';

/**
 * Modal chọn tuỳ chọn cho món: size, topping, đá, đường, ghi chú.
 */
export default function ProductOptionModal({ open, product, onClose, onConfirm }) {
  const [size, setSize] = useState('');
  const [toppings, setToppings] = useState([]);
  const [ice, setIce] = useState('100');
  const [sugar, setSugar] = useState('100');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSize(product.sizes?.[0]?.name || '');
      setToppings([]);
      const iceOpts = product.options?.ice?.length ? product.options.ice : ['0', '30', '50', '70', '100'];
      const sugarOpts = product.options?.sugar?.length ? product.options.sugar : ['0', '30', '50', '70', '100'];
      setIce(iceOpts.includes('100') ? '100' : iceOpts[0]);
      setSugar(sugarOpts.includes('100') ? '100' : sugarOpts[0]);
      setNote('');
      setQty(1);
    }
  }, [product]);

  if (!product) return null;

  const sizeAdj = product.sizes?.find((s) => s.name === size)?.priceAdjust || 0;
  const toppingTotal = toppings.reduce((sum, t) => sum + Number(t.price || 0), 0);
  const unitPrice = Number(product.price) + sizeAdj + toppingTotal;

  const toggleTopping = (t) => {
    setToppings((prev) =>
      prev.some((x) => x.name === t.name)
        ? prev.filter((x) => x.name !== t.name)
        : [...prev, t]
    );
  };

  const iceOptions = product.options?.ice?.length ? product.options.ice : ['0', '30', '50', '70', '100'];
  const sugarOptions = product.options?.sugar?.length ? product.options.sugar : ['0', '30', '50', '70', '100'];

  return (
    <Modal
      open={open}
      title={product.name}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Huỷ
          </button>
          <button
            className="btn"
            onClick={() =>
              onConfirm({ size, toppings, ice, sugar, note, quantity: qty })
            }
          >
            Thêm vào giỏ • {formatCurrency(unitPrice * qty)}
          </button>
        </>
      }
    >
      {product.image && (
        <div
          style={{
            height: 150,
            borderRadius: 16,
            backgroundImage: `url(${product.image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            marginBottom: 16,
          }}
        />
      )}

      <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 21, fontWeight: 800, color: 'var(--pink-600)' }}>
            {formatCurrency(product.price)}
          </div>
          {product.description && (
            <div style={{ color: 'var(--ink-500)', fontSize: 12.5 }}>{product.description}</div>
          )}
        </div>
      </div>

      {product.sizes?.length > 0 && (
        <div className="field" style={{ marginBottom: 15 }}>
          <label>Kích cỡ</label>
          <div className="chip-row">
            {product.sizes.map((s) => (
              <button
                key={s.name}
                className={`chip ${size === s.name ? 'active' : ''}`}
                onClick={() => setSize(s.name)}
              >
                {s.name}
                {s.priceAdjust !== 0 && (
                  <span style={{ fontSize: 11, opacity: 0.85 }}>
                    ({s.priceAdjust > 0 ? '+' : ''}
                    {formatCurrency(s.priceAdjust)})
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {product.toppings?.length > 0 && (
        <div className="field" style={{ marginBottom: 15 }}>
          <label>Topping (có thể chọn nhiều)</label>
          <div className="chip-row">
            {product.toppings.map((t) => (
              <button
                key={t.name}
                className={`chip ${toppings.some((x) => x.name === t.name) ? 'active' : ''}`}
                onClick={() => toggleTopping(t)}
              >
                {t.name}
                {t.price > 0 && <span style={{ fontSize: 11, opacity: 0.85 }}>+{formatCurrency(t.price)}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 15 }}>
        <div className="field">
          <label>Đường (%)</label>
          <div className="chip-row">
            {sugarOptions.map((s) => (
              <button
                key={s}
                className={`chip ${sugar === s ? 'active' : ''}`}
                onClick={() => setSugar(s)}
              >
                {s}%
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Đá (%)</label>
          <div className="chip-row">
            {iceOptions.map((s) => (
              <button
                key={s}
                className={`chip ${ice === s ? 'active' : ''}`}
                onClick={() => setIce(s)}
              >
                {s}%
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="field" style={{ marginBottom: 15 }}>
        <label>Ghi chú cho barista</label>
        <input
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: ít đá, làm ấm..."
        />
      </div>

      <div className="field">
        <label>Số lượng</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <b style={{ fontSize: 19, minWidth: 30, textAlign: 'center' }}>{qty}</b>
          <button className="btn btn-ghost" onClick={() => setQty(qty + 1)}>+</button>
        </div>
      </div>
    </Modal>
  );
}
