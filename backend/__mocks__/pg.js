/**
 * Mock manual de Jest para la librería 'pg' (node-postgres).
 * Permite interceptar las llamadas al Pool y transacciones (BEGIN, COMMIT, ROLLBACK)
 * sin requerir una instancia física de PostgreSQL en el entorno de pruebas/CI.
 */

// Garantizar DATABASE_URL para evitar que backend/src/config/db.js invoque process.exit(1)
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://postgres:root@localhost:5432/cerrajeria_test";
}

const mockClient = {
  query: jest.fn().mockImplementation((text, params) => {
    return Promise.resolve({ rows: [], rowCount: 0 });
  }),
  release: jest.fn().mockResolvedValue(),
};

const mockPool = {
  connect: jest.fn().mockImplementation(() => Promise.resolve(mockClient)),
  query: jest.fn().mockImplementation((text, params) => {
    return Promise.resolve({ rows: [], rowCount: 0 });
  }),
  on: jest.fn(),
  end: jest.fn().mockResolvedValue(),
  totalCount: 0,
  idleCount: 0,
  waitingCount: 0,
};

const Pool = jest.fn(() => mockPool);

const types = {
  setTypeParser: jest.fn(),
};

module.exports = {
  Pool,
  types,
  mockPool,
  mockClient,
};
