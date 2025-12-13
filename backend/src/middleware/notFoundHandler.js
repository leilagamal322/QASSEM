/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res, _next) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.originalUrl} not found`
  });
};

module.exports = notFoundHandler;

