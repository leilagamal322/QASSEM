require('../setup');
const request = require('supertest');
const app = require('../../src/app');

describe('System Endpoints Integration Tests', () => {
  describe('GET /health', () => {
    it('should return liveness payload', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.requestId).toBeDefined();
    });
  });

  describe('GET /ready', () => {
    it('should return readiness payload', async () => {
      const res = await request(app).get('/ready');
      expect([200, 503]).toContain(res.status);
      expect(res.body.status).toBeDefined();
      expect(res.body.db).toBeDefined();
      expect(res.body.requestId).toBeDefined();
    });
  });

  describe('GET /metrics', () => {
    it('should return prometheus metrics', async () => {
      const res = await request(app).get('/metrics');
      expect(res.status).toBe(200);
      expect(res.text).toContain('qassem_backend_http_requests_total');
    });
  });

  describe('GET /openapi.json', () => {
    it('should return openapi document', async () => {
      const res = await request(app).get('/openapi.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.3');
      expect(res.body.paths).toBeDefined();
    });
  });
});
