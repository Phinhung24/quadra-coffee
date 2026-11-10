import { formatCurrency } from '../utils/text';

const PAYMENT_LABELS = {
  cash: 'Tiền mặt',
  transfer: 'Chuyển khoản',
  vietqr: 'VietQR',
  card: 'Thẻ',
};

const TYPE_LABELS = {
  'dine-in': 'Ăn tại bàn',
  takeaway: 'Mang đi',
  delivery: 'Giao hàng',
};

const STATUS_LABELS = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  cancelled: 'Đã huỷ',
};

/** In hoá đơn qua cửa sổ in của trình duyệt */
export default function PrintBill({ order, shop }) {
  if (!order) return null;

  const print = () => {
    const rows = order.items
      .map(
        (it) => `
        <tr>
          <td class="name">${it.name}${it.size ? ` (${it.size})` : ''}</td>
          <td class="qty">${it.quantity}</td>
          <td class="money">${formatCurrency(it.total)}</td>
        </tr>
        ${it.toppings?.length
          ? `<tr><td colspan="3" class="opt">+ ${it.toppings.map((t) => t.name).join(', ')}</td></tr>`
          : ''}
        ${it.size || it.ice !== '100' || it.sugar !== '100'
          ? `<tr><td colspan="3" class="opt">Tùy chọn: ${[it.size, it.ice !== '100' ? `Đá ${it.ice}%` : '', it.sugar !== '100' ? `Đường ${it.sugar}%` : '']
              .filter(Boolean)
              .join(' - ')}</td></tr>`
          : ''}`
      )
      .join('');

    const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Hoá đơn ${order.orderNo}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; padding: 18px; color: #2f2a33; width: 300px; }
          h1 { text-align: center; font-size: 19px; letter-spacing: 1px; margin-bottom: 2px; }
          .tag { text-align: center; color: #8b8291; font-size: 11px; margin-bottom: 10px; }
          .meta { text-align: center; font-size: 11px; color: #5a5261; line-height: 1.6; border-bottom: 1px dashed #c9c1ce; padding-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          td { padding: 3px 0; font-size: 12px; vertical-align: top; }
          .name { width: 60%; }
          .qty { width: 15%; text-align: center; }
          .money { text-align: right; }
          .opt { color: #8b8291; font-size: 10.5px; padding-bottom: 6px; }
          .sum { border-top: 1px dashed #c9c1ce; padding-top: 6px; margin-top: 4px; }
          .sum div { display: flex; justify-content: space-between; font-size: 12px; padding: 2px 0; }
          .total { font-size: 15px; font-weight: 800; border-top: 1px solid #2f2a33; margin-top: 5px; padding-top: 6px; }
          .foot { text-align: center; margin-top: 14px; font-size: 10.5px; color: #8b8291; line-height: 1.7; }
          .thanks { text-align: center; font-size: 13px; font-weight: 700; margin-top: 10px; color: #d95f83; }
        </style>
      </head>
      <body>
        <h1>${shop?.shopName || 'QUADRA Coffee'}</h1>
        <div class="tag">${shop?.tagline || 'Cà phê & Trà sữa chất lượng'}</div>
        <div class="meta">
          ${shop?.address ? `${shop.address}<br/>` : ''}
          ${shop?.phone ? `ĐT: ${shop.phone}<br/>` : ''}
          Hoá đơn: ${order.orderNo}<br/>
          Ngày: ${new Date(order.paidAt || order.createdAt).toLocaleString('vi-VN')}<br/>
          Thu ngữ: ${order.staffName || '-'}
          ${order.tableName ? ` | Bàn: ${order.tableName}` : ''}<br/>
          Loại: ${TYPE_LABELS[order.type] || order.type}
        </div>
        <table>${rows}</table>
        <div class="sum">
          <div><span>Tạm tính</span><span>${formatCurrency(order.subtotal)}</span></div>
          ${order.discount ? `<div><span>Giảm giá</span><span>-${formatCurrency(order.discount)}</span></div>` : ''}
          ${order.shippingFee ? `<div><span>Phí giao hàng</span><span>${formatCurrency(order.shippingFee)}</span></div>` : ''}
          <div class="total"><span>TỔNG CỘNG</span><span>${formatCurrency(order.total)}</span></div>
          <div><span>Thanh toán</span><span>${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</span></div>
          ${order.change ? `<div><span>Tiền trả</span><span>${formatCurrency(order.amountPaid)}</span></div>` : ''}
          ${order.change ? `<div><span>Tiền thừa</span><span>${formatCurrency(order.change)}</span></div>` : ''}
        </div>
        <div class="thanks">Cảm ơn quý khách! ☕</div>
        <div class="foot">${shop?.address || ''}<br/>${shop?.phone || ''}</div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
    </html>`;

    const win = window.open('', '_blank', 'width=380,height=640');
    if (!win) return;
    win.document.write(html);
    win.document.close();
  };

  return (
    <button className="btn btn-ghost btn-sm" onClick={print}>
      🖨️ In hoá đơn
    </button>
  );
}

export { PAYMENT_LABELS, TYPE_LABELS, STATUS_LABELS };
