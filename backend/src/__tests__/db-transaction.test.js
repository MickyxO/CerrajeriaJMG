const { mockPool, mockClient } = require("pg");
const pool = require("../config/db");

describe("Manejo de Transacciones de Base de Datos (MASTER_DOC 6.6)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Debe iniciar transacción con BEGIN, ejecutar operaciones y confirmar con COMMIT", async () => {
    mockClient.query.mockResolvedValueOnce({ rows: [] }); // BEGIN
    mockClient.query.mockResolvedValueOnce({ rows: [{ id_venta: 101 }] }); // INSERT
    mockClient.query.mockResolvedValueOnce({ rows: [] }); // COMMIT

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query("INSERT INTO ventas (total) VALUES ($1) RETURNING id_venta", [150]);
      expect(res.rows[0].id_venta).toBe(101);
      await client.query("COMMIT");
    } finally {
      client.release();
    }

    expect(mockPool.connect).toHaveBeenCalled();
    expect(mockClient.query).toHaveBeenNthCalledWith(1, "BEGIN");
    expect(mockClient.query).toHaveBeenNthCalledWith(3, "COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  test("Debe ejecutar ROLLBACK y liberar la conexión si ocurre un error en la transacción", async () => {
    mockClient.query.mockResolvedValueOnce({ rows: [] }); // BEGIN
    mockClient.query.mockRejectedValueOnce(new Error("Error de integridad o fallo de energía")); // Fallo
    mockClient.query.mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const client = await pool.connect();
    let errorCapturado = null;

    try {
      await client.query("BEGIN");
      await client.query("UPDATE items SET stock = stock - 1 WHERE id = $1", [5]);
      await client.query("COMMIT");
    } catch (err) {
      errorCapturado = err;
      await client.query("ROLLBACK");
    } finally {
      client.release();
    }

    expect(errorCapturado).toBeDefined();
    expect(errorCapturado.message).toBe("Error de integridad o fallo de energía");
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalled();
  });
});
