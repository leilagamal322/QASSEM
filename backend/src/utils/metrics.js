const client = require('prom-client');

client.collectDefaultMetrics({ prefix: 'qassem_backend_' });

const httpRequestDuration = new client.Histogram({
  name: 'qassem_backend_http_request_duration_ms',
  help: 'HTTP request duration in milliseconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2000]
});

const httpRequestsTotal = new client.Counter({
  name: 'qassem_backend_http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const observeHttpRequest = ({ method, route, statusCode, durationMs }) => {
  const labels = {
    method,
    route: route || 'unknown',
    status_code: String(statusCode)
  };
  httpRequestDuration.observe(labels, durationMs);
  httpRequestsTotal.inc(labels);
};

const getMetrics = async () => client.register.metrics();

module.exports = {
  metricsContentType: client.register.contentType,
  getMetrics,
  observeHttpRequest
};
