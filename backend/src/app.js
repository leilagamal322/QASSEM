require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const YAML = require('yamljs');
const swaggerUi = require('swagger-ui-express');

const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const notFoundHandler = require('./middleware/notFoundHandler');
const requestContext = require('./middleware/requestContext');
const metricsMiddleware = require('./middleware/metricsMiddleware');
const { metricsContentType, getMetrics } = require('./utils/metrics');
const { getDbHealth } = require('./utils/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const progressRoutes = require('./routes/progressRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');

const app = express();

// Security middleware
app.use(helmet());
app.use(compression());

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestContext);
app.use(metricsMiddleware);

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  morgan.token('request-id', (req) => req.requestId);
  app.use(morgan(':method :url :status :response-time ms req_id=:request-id', {
    stream: { write: (message) => logger.info(message.trim()) }
  }));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    requestId: req.requestId
  });
});

app.get('/ready', (req, res) => {
  const db = getDbHealth();
  const status = db.state === 'connected' ? 'ready' : 'not_ready';
  const statusCode = status === 'ready' ? 200 : 503;
  res.status(statusCode).json({
    status,
    db,
    timestamp: new Date().toISOString(),
    requestId: req.requestId
  });
});

app.get('/metrics', async (_req, res, next) => {
  try {
    const metrics = await getMetrics();
    res.set('Content-Type', metricsContentType);
    res.status(200).send(metrics);
  } catch (error) {
    next(error);
  }
});

const openapiPath = path.join(__dirname, '../openapi.yaml');
const openapiSpec = YAML.load(openapiPath);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
app.get('/openapi.json', (_req, res) => {
  res.status(200).json(openapiSpec);
});

// API routes
const API_VERSION = process.env.API_VERSION || 'v1';
app.use(`/api/${API_VERSION}/auth`, authRoutes);
app.use(`/api/${API_VERSION}/progress`, progressRoutes);
app.use(`/api/${API_VERSION}/leaderboard`, leaderboardRoutes);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

