/**
 * Wrapper bất đồng bộ để mọi lỗi được chuyển tới errorHandler middleware.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
