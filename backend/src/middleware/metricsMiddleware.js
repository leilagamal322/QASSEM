const { observeHttpRequest } = require('../utils/metrics');

const metricsMiddleware = (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1e6;
    observeHttpRequest({
      method: req.method,
      route: req.route?.path || req.baseUrl || req.path,
      statusCode: res.statusCode,
      durationMs
    });
  });

  next();
};

module.exports = metricsMiddleware;
