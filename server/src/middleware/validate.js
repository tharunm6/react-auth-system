const { validationResult } = require('express-validator');

/**
 * Run express-validator checks and short-circuit with 422 if any fail.
 */
const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        error: errors
          .array()
          .map((e) => e.msg)
          .join(', '),
      });
    }
    next();
  },
];

module.exports = { validate };
