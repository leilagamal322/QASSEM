const Joi = require('joi');
const validateRequest = require('../../../src/middleware/validateRequest');

describe('validateRequest Middleware', () => {
  let mockRes;

  const createMockReq = (body = {}, params = {}, query = {}) => ({
    body,
    params,
    query
  });

  beforeEach(() => {
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
  });

  const testSchema = Joi.object({
    username: Joi.string().min(3).required(),
    email: Joi.string().email().required()
  });

  it('should call next() when validation passes', () => {
    const req = createMockReq({ username: 'testuser', email: 'test@test.com' });
    const next = jest.fn();

    validateRequest(testSchema)(req, mockRes, next);

    expect(next).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('should return 400 when validation fails', () => {
    const req = createMockReq({ username: 'ab' });
    const next = jest.fn();

    validateRequest(testSchema)(req, mockRes, next);

    expect(next).not.toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Validation failed'
      })
    );
  });

  it('should return all validation errors (abortEarly: false)', () => {
    const req = createMockReq({});
    const next = jest.fn();

    validateRequest(testSchema)(req, mockRes, next);

    const response = mockRes.json.mock.calls[0][0];
    expect(response.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('should strip unknown fields', () => {
    const req = createMockReq({
      username: 'validuser',
      email: 'valid@test.com',
      hackField: 'should-be-removed'
    });
    const next = jest.fn();

    validateRequest(testSchema)(req, mockRes, next);

    expect(next).toHaveBeenCalled();
    expect(req.body.hackField).toBeUndefined();
  });

  it('should include field names in error details', () => {
    const req = createMockReq({ username: 'ab' });
    const next = jest.fn();

    validateRequest(testSchema)(req, mockRes, next);

    const response = mockRes.json.mock.calls[0][0];
    const fieldNames = response.errors.map(e => e.field);
    expect(fieldNames).toContain('username');
  });

  it('should merge body, params, and query for validation', () => {
    const schema = Joi.object({
      id: Joi.string().required(),
      limit: Joi.number().integer()
    });
    const req = createMockReq({}, { id: 'abc123' }, { limit: 10 });
    const next = jest.fn();

    validateRequest(schema)(req, mockRes, next);

    expect(next).toHaveBeenCalled();
  });
});
