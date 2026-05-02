const mongoose = require('mongoose');

const DEFAULT_DB_TIMEOUT_MS = parseInt(process.env.DB_OPERATION_TIMEOUT_MS, 10) || 5000;

const withTimeout = (promise, timeoutMs = DEFAULT_DB_TIMEOUT_MS) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Database operation timed out after ${timeoutMs}ms`)), timeoutMs);
    })
  ]);
};

const isTransientMongoError = (error) => {
  const transientErrorNames = new Set([
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
    'MongoServerSelectionError'
  ]);
  return transientErrorNames.has(error?.name);
};

const withRetry = async (operation, maxRetries = 2) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientMongoError(error) || attempt === maxRetries) {
        throw error;
      }
    }
  }
  throw lastError;
};

const getDbHealth = () => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState
  };
};

module.exports = {
  withTimeout,
  withRetry,
  getDbHealth
};
