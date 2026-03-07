process.env.NODE_ENV = 'test';

jest.mock('../../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));

const errorHandler = require('../../../src/middleware/errorHandler');

describe('errorHandler Middleware', () => {
  let mockReq;
  let mockRes;
  const mockNext = jest.fn();

  beforeEach(() => {
    mockReq = { path: '/test', method: 'GET' };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
  });

  it('should return 500 for generic errors', () => {
    const err = new Error('Something broke');

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Something broke'
      })
    );
  });

  it('should return 404 for Mongoose CastError (bad ObjectId)', () => {
    const err = new Error('Cast error');
    err.name = 'CastError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(404);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Resource not found'
      })
    );
  });

  it('should return 400 for Mongoose duplicate key error (code 11000)', () => {
    const err = new Error('Duplicate');
    err.code = 11000;
    err.keyPattern = { email: 1 };

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'email already exists'
      })
    );
  });

  it('should return 400 for Mongoose ValidationError', () => {
    const err = new Error('Validation');
    err.name = 'ValidationError';
    err.errors = {
      username: { message: 'Username is required' },
      email: { message: 'Email is required' }
    };

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    const response = mockRes.json.mock.calls[0][0];
    expect(response.error).toContain('Username is required');
    expect(response.error).toContain('Email is required');
  });

  it('should return 401 for JsonWebTokenError', () => {
    const err = new Error('jwt malformed');
    err.name = 'JsonWebTokenError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Invalid token'
      })
    );
  });

  it('should return 401 for TokenExpiredError', () => {
    const err = new Error('jwt expired');
    err.name = 'TokenExpiredError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Token expired'
      })
    );
  });

  it('should return 400 for Joi validation errors', () => {
    const err = new Error('Joi validation');
    err.isJoi = true;
    err.details = [
      { message: '"username" is required' },
      { message: '"email" must be a valid email' }
    ];

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
  });

  it('should include stack trace in development mode', () => {
    const origEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const err = new Error('Dev error');
    err.stack = 'Error: Dev error\n    at Object.<anonymous>';

    errorHandler(err, mockReq, mockRes, mockNext);

    const response = mockRes.json.mock.calls[0][0];
    expect(response.stack).toBeDefined();

    process.env.NODE_ENV = origEnv;
  });

  it('should NOT include stack trace in production mode', () => {
    const origEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const err = new Error('Prod error');

    errorHandler(err, mockReq, mockRes, mockNext);

    const response = mockRes.json.mock.calls[0][0];
    expect(response.stack).toBeUndefined();

    process.env.NODE_ENV = origEnv;
  });
});
