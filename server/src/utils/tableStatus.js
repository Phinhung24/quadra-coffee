/**
 * Logic trạng thái bàn dùng chung.
 *
 * Quy ước nghiệp vụ:
 *  - Khách ngồi ăn tại bàn (đơn chờ thanh toán hoặc đã thanh toán nhưng chưa rời bàn)
 *      -> 'occupied'  (Có khách)
 *  - Khách đã rời bàn, bàn chưa được dọn
 *      -> 'dirty'     (Cần dọn)
 *  - Bàn đã dọn xong / không có khách
 *      -> 'available' (Trống)
 *
 * Mốc thời gian lưu trên Table:
 *  - guestLeftAt: lần cuối nhân viên xác nhận khách đã rời bàn
 *  - cleanedAt  : lần cuối nhân viên xác nhận đã dọn bàn xong
 */

/**
 * Tính trạng thái bàn từ các đơn + mốc thời gian trên bàn
 *
 * @param {boolean} hasPendingOrder Còn đơn chờ thanh toán trên bàn không
 * @param {Date|null} lastPaidAt    Thời điểm thanh toán đơn gần nhất
 * @param {Date|null} guestLeftAt   Lần cuối khách rời bàn
 * @param {Date|null} cleanedAt     Lần cuối đã dọn bàn xong
 */
const computeTableStatus = ({ hasPendingOrder, lastPaidAt, guestLeftAt, cleanedAt }) => {
  const paidTs = lastPaidAt ? new Date(lastPaidAt).getTime() : null;
  const leftTs = guestLeftAt ? new Date(guestLeftAt).getTime() : null;
  const cleanedTs = cleanedAt ? new Date(cleanedAt).getTime() : null;

  // Nhân viên đã xác nhận khách rời bàn -> bàn cần dọn (trừ khi đã dọn xong sau đó)
  if (leftTs !== null) {
    if (cleanedTs !== null && cleanedTs >= leftTs) return 'available';
    return 'dirty';
  }

  // Còn đơn chờ thanh toán -> khách đang ngồi ở bàn
  if (hasPendingOrder) return 'occupied';

  // Chưa từng có đơn đã thanh toán -> bàn trống
  if (paidTs === null) return 'available';

  // Đơn đã thanh toán nhưng khách chưa rời bàn -> vẫn là Có khách
  return 'occupied';
};

module.exports = { computeTableStatus };
