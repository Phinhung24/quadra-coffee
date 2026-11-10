/**
 * Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không dấu.
 * "Cà Phê Sữa" -> "ca phe sua" ; tìm "ca phe" cũng ra.
 */
export const removeAccents = (str = '') =>
  String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

export const normalize = (str = '') =>
  removeAccents(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** So khớp "chứa" không dấu */
export const matches = (haystack, needle) => {
  const n = normalize(needle);
  if (!n) return true;
  return normalize(haystack).includes(n);
};

/** Tìm trong danh sách: mỗi item có `name` và các field phụ */
export const searchList = (list, keyword, extraFields = []) => {
  const kw = String(keyword || '').trim();
  if (!kw) return list;
  return list.filter((item) => {
    if (matches(item.name, kw)) return true;
    return extraFields.some((f) => matches(item[f], kw));
  });
};

/** Định dạng tiền VND */
export const formatCurrency = (value = 0) =>
  `${Number(value || 0).toLocaleString('vi-VN')} ₫`;

/** Định dạng ngày */
export const formatDate = (date, withTime = true) => {
  if (!date) return '';
  const d = new Date(date);
  const opts = withTime
    ? { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' };
  return d.toLocaleString('vi-VN', opts);
};
