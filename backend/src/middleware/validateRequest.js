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

    const paramKeys = new Set(Object.keys(req.params || {}));
    const queryKeys = new Set(Object.keys(req.query || {}));

    const newBody = {};
    for (const [key, val] of Object.entries(value)) {
      if (paramKeys.has(key)) {
        req.params[key] = val;
      } else if (queryKeys.has(key)) {
        req.query[key] = val;
      } else {
        newBody[key] = val;
      }
    }
    req.body = newBody;

    next();
  };
};

module.exports = validateRequest;

