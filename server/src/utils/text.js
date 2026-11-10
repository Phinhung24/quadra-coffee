/**
 * Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không dấu.
 * "Cà Phê Sữa" -> "ca phe sua"
 */
const removeAccents = (str = '') => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

/** Chuẩn hóa để so khớp tìm kiếm: bỏ dấu, lowercase, gộp khoảng trắng */
const normalize = (str = '') =>
  removeAccents(String(str))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** So khớp "chứa" - dùng để tìm kiếm tiếng Việt không dấu */
const matches = (haystack, needle) => {
  const n = normalize(needle);
  if (!n) return true;
  return normalize(haystack).includes(n);
};

module.exports = { removeAccents, normalize, matches };
