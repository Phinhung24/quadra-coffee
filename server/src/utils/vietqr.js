/**
 * Tích hợp VietQR (api.vietqr.io v2/generate).
 *
 * - Ưu tiên gọi API VietQR để có QR động (nhúng số tiền + nội dung CK).
 * - Nếu API lỗi / gián đoạn (5xx, timeout) -> tự sinh QR chuẩn EMVCo
 *   (NAPAS 247) ngay trên server, để POS không bị gián đoạn khi thu tiền.
 */

const QRCode = require('qrcode');

const VIETQR_URL = process.env.VIETQR_API_URL || 'https://api.vietqr.io/v2/generate';

/** GUID chuẩn VietQR dùng trong template 38 */
const VIETQR_GUID = 'A00000072701240006970422';
/** Định danh VietQR trong template 38 */
const VIETQR_BRAND = 'QRIBFTTA';

/**
 * @param {object} p
 * @param {string} p.accountNo   - Số tài khoản nhận tiền
 * @param {string} p.acrBank     - Mã ngân hàng (NAPAS), vd: 970422 (MB Bank)
 * @param {number} p.amount      - Số tiền thanh toán
 * @param {string} p.addInfo     - Nội dung chuyển khoản
 * @param {string} p.accountName - Tên chủ tài khoản
 * @param {string} [p.acqId]     - Mã acquirer (BIN), mặc định lấy theo acrBank
 * @returns {Promise<{qrCode:string, qrDataUrl:string, bankInfo:string, source:string}>}
 */
const generateQR = async ({
  accountNo,
  acrBank,
  amount = 0,
  addInfo = '',
  accountName = '',
  acqId,
}) => {
  const account = String(accountNo || '').replace(/\s/g, '');
  const bank = String(acrBank || '').replace(/\s/g, '');
  const acq = String(acqId || bank).replace(/\s/g, '');

  const payload = {
    accountNo: account,
    acrBank: bank,
    amount: Number(amount) || 0,
    addInfo: String(addInfo || '').trim(),
    format: 'qr_image',
    accountName: String(accountName || '').trim(),
    acqId: acq,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(VIETQR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await res.json();

    if (String(data.code) === '00') {
      const qrCode = data.data?.qrCode || '';
      let qrDataUrl = data.data?.qrDataUrl || '';

      // API đôi khi chỉ trả về chuỗi payload -> tự render ảnh QR
      if (!qrDataUrl && qrCode) {
        qrDataUrl = await QRCode.toDataURL(qrCode, {
          width: 480,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#2b2b33', light: '#ffffff' },
        });
      }

      return {
        qrCode,
        qrDataUrl,
        bankInfo: data.data?.bankInfo || '',
        accountName: data.data?.accountName || payload.accountName,
        accountNo: data.data?.accountNo || account,
        source: 'vietqr-api',
      };
    }

    // API còn sống nhưng từ chối -> fallback local, không chặn POS
    console.warn('[vietqr] API trả lỗi:', data.code, data.desc);
    return await buildLocalQR({ account, bank, acq, amount, addInfo, accountName });
  } catch (err) {
    // Lỗi mạng / 5xx -> fallback local
    console.warn('[vietqr] Không gọi được API:', err.message);
    return await buildLocalQR({ account, bank, acq, amount, addInfo, accountName });
  } finally {
    clearTimeout(timeout);
  }
};

/**
 * Sinh QR chuyển khoản ngay trên server (chuẩn EMVCo / VietQR).
 * @returns {Promise<{qrCode:string, qrDataUrl:string, bankInfo:string, source:string}>}
 */
const buildLocalQR = async ({ account, bank, acq, amount, addInfo, accountName }) => {
  const emv = buildEmvPayload({ account, bank, acq, amount, addInfo, accountName });
  const qrDataUrl = await QRCode.toDataURL(emv, {
    width: 480,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#2b2b33', light: '#ffffff' },
  });

  return {
    qrCode: emv,
    qrDataUrl,
    bankInfo: `Ngân hàng ${bank}${accountName ? ' - ' + accountName : ''}`,
    accountName,
    accountNo: account,
    source: 'local-emv',
  };
};

/**
 * Dựng chuỗi EMV QR (NAPAS 247) chuẩn cho chuyển khoản tại VN.
 * Cấu trúc template 38 giống hệt QR do ngân hàng Việt Nam phát hành:
 *   "0010" + GUID + "01" + số TK + "02" + "QRIBFTTA"
 */
const buildEmvPayload = ({ account, bank, acq, amount, addInfo, accountName }) => {
  const tlv = (id, value) => {
    const v = String(value);
    return `${id}${String(v.length).padStart(2, '0')}${v}`;
  };

  // Template 38 - Merchant Account Information
  const t38 = `0010${VIETQR_GUID}${tlv('01', account)}${tlv('02', VIETQR_BRAND)}`;

  const parts = [];
  parts.push('00020101'); // Payload Format Indicator
  parts.push(tlv('01', '11')); // Point of Initiation Method
  parts.push(tlv('38', t38));
  parts.push(tlv('52', '0000')); // Merchant Category Code
  parts.push(tlv('53', '704')); // Currency: VND
  if (amount > 0) parts.push(tlv('54', String(Math.round(amount)))); // Transaction Amount
  parts.push(tlv('58', 'VN')); // Country Code
  if (accountName) parts.push(tlv('59', sanitizeName(accountName)));
  parts.push(tlv('60', 'VN')); // City
  // Template 62 - Additional Data: acquirer (BIN) + nội dung CK
  const t62 = tlv('05', sanitizeAddInfo(addInfo)) + tlv('07', acq) + tlv('08', VIETQR_BRAND);
  parts.push(tlv('62', t62));

  const withoutCrc = parts.join('');
  return `${withoutCrc}6304${crc16(withoutCrc + '6304')}`;
};

/** Bỏ dấu tiếng Việt + viết hoa, giữ đúng định dạng VietQR yêu cầu */
const sanitizeName = (name) =>
  String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'D')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 .]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);

/** Nội dung CK chỉ giữ chữ/số, tối đa 25 ký tự theo chuẩn NAPAS */
const sanitizeAddInfo = (info) =>
  String(info || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'D')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 25);

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) */
const crc16 = (str) => {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

module.exports = { generateQR, buildEmvPayload, buildLocalQR, crc16 };
