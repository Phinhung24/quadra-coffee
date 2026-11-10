const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));

/**
 * Validate dữ liệu theo schema đơn giản.
 * rules: { field: { required, type, min, max, enum, match } }
 */
const validate = (rules) => (req, res, next) => {
  const errors = [];
  Object.entries(rules).forEach(([field, rule]) => {
    const value = req.body[field];
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push(`${field} là bắt buộc`);
      return;
    }
    if (value === undefined) return;
    if (rule.type === 'number' && isNaN(Number(value))) {
      errors.push(`${field} phải là số`);
    }
    if (rule.min !== undefined && Number(value) < rule.min) {
      errors.push(`${field} phải >= ${rule.min}`);
    }
    if (rule.max !== undefined && Number(value) > rule.max) {
      errors.push(`${field} phải <= ${rule.max}`);
    }
    if (rule.enum && !rule.enum.includes(value)) {
      errors.push(`${field} phải là một trong: ${rule.enum.join(', ')}`);
    }
  });

  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ', details: errors });
  }
  return next();
};

module.exports = { validate, isValidEmail };
