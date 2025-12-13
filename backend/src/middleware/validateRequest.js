/**
 * Request validation middleware using Joi
 */
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate({
      ...req.body,
      ...req.params,
      ...req.query
    }, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        errors
      });
    }

    // Replace request data with validated and sanitized data
    req.body = value;
    next();
  };
};

module.exports = validateRequest;

