let body, validationResult;
try {
  const validator = require('express-validator');
  body = validator.body;
  validationResult = validator.validationResult;
} catch (error) {
  console.log('express-validator not available, validation disabled');
  body = () => (req, res, next) => next();
  validationResult = () => ({ isEmpty: () => true, array: () => [] });
}

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Common validation rules
const validateMobile = body('mobile')
  .isLength({ min: 10, max: 10 })
  .isNumeric()
  .withMessage('Mobile number must be 10 digits');

const validateAmount = body('amount')
  .isFloat({ min: 1 })
  .withMessage('Amount must be greater than 0');

const validateUPI = body('upiId')
  .matches(/^[\w.-]+@[\w.-]+$/)
  .withMessage('Invalid UPI ID format');

const validateOTP = body('otp')
  .isLength({ min: 6, max: 6 })
  .isNumeric()
  .withMessage('OTP must be 6 digits');

module.exports = {
  validateRequest,
  validateMobile,
  validateAmount,
  validateUPI,
  validateOTP
};