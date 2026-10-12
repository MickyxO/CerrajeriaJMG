/**
 * Script de Auditoría y Limpieza del Catálogo de Items
 * Cerrajería JMG - SoftSmith POS
 * Ejecución segura y transaccional
 */
require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:root@localhost:5432/cerrajeria_prod",
});

async function main() {
  const client = await pool.connect();
  try {
    console.log("=============================================================");
    console.log("1. AUDITORÍA DE ITEMS EXISTENTES EN LA BASE DE DATOS");
    console.log("=============================================================");

    // 1. Detectar duplicados activos por nombre normalizado
    const dupesQuery = `
      SELECT 
        LOWER(TRIM(REGEXP_REPLACE(nombre, '\\s+', ' ', 'g'))) AS norm_name,
        COUNT(*) AS total,
        array_agg(id_item ORDER BY id_item ASC) AS ids,
        array_agg(stock_actual ORDER BY id_item ASC) AS stocks,
        array_agg(COALESCE(codigo_ubicacion, 'N/A') ORDER BY id_item ASC) AS ubicaciones
      FROM items
      WHERE activo = TRUE
      GROUP BY norm_name
      HAVING COUNT(*) > 1;
    `;
    const { rows: dupes } = await client.query(dupesQuery);
    console.log(`\n🔍 Duplicados activos detectados: ${dupes.length}`);
    dupes.forEach((d) => {
      console.log(`  - "${d.norm_name}": IDs [${d.ids.join(", ")}], Stocks [${d.stocks.join(", ")}], Ubicaciones [${d.ubicaciones.join(", ")}]`);
    });

    // 2. Detectar servicios con existencias o alertas
    const servQuery = `
      SELECT id_item, nombre, stock_actual, stock_minimo, alerta_stock
      FROM items
      WHERE es_servicio = TRUE AND (stock_actual > 0 OR stock_minimo > 0 OR alerta_stock = TRUE);
    `;
    const { rows: servWithStock } = await client.query(servQuery);
    console.log(`\n⚡ Servicios con datos de stock residuales: ${servWithStock.length}`);
    servWithStock.forEach((s) => {
      console.log(`  - ID #${s.id_item} "${s.nombre}": Stock ${s.stock_actual}, Min ${s.stock_minimo}, Alerta ${s.alerta_stock}`);
    });

    // 3. Detectar nombres con espacios dobles o en los extremos
    const spaceQuery = `
      SELECT id_item, nombre, TRIM(REGEXP_REPLACE(nombre, '\\s+', ' ', 'g')) as norm
      FROM items
      WHERE nombre != TRIM(REGEXP_REPLACE(nombre, '\\s+', ' ', 'g'));
    `;
    const { rows: badSpacing } = await client.query(spaceQuery);
    console.log(`\n📐 Nombres con espacios dobles o en extremos: ${badSpacing.length}`);
    badSpacing.slice(0, 10).forEach((s) => {
      console.log(`  - ID #${s.id_item}: "${s.nombre}" -> "${s.norm}"`);
    });

    // 4. Erratas comunes detectadas
    const typoQuery = `
      SELECT id_item, nombre
      FROM items
      WHERE nombre ILIKE '%Reanult%' OR nombre ILIKE '%2btns%' OR nombre ILIKE '%3btns%';
    `;
    const { rows: typos } = await client.query(typoQuery);
    console.log(`\n🔤 Erratas tipográficas evidentes: ${typos.length}`);
    typos.forEach((t) => {
      console.log(`  - ID #${t.id_item}: "${t.nombre}"`);
    });

    console.log("\n=============================================================");
    console.log("2. EJECUTANDO LIMPIEZA SEGURA");
    console.log("=============================================================");

    await client.query("BEGIN");

    // Paso A: Corregir espacios dobles y trailing spaces en nombres
    const fixSpacesRes = await client.query(`
      UPDATE items
      SET nombre = TRIM(REGEXP_REPLACE(nombre, '\\s+', ' ', 'g'))
      WHERE nombre != TRIM(REGEXP_REPLACE(nombre, '\\s+', ' ', 'g'));
    `);
    console.log(`✔ Espacios corregidos en ${fixSpacesRes.rowCount} items.`);

    // Paso B: Corregir erratas tipográficas obvias
    const fixTypo1 = await client.query(`
      UPDATE items
      SET nombre = REPLACE(nombre, 'Reanult', 'Renault')
      WHERE nombre LIKE '%Reanult%';
    `);
    console.log(`✔ Errata 'Reanult' corregida en ${fixTypo1.rowCount} items.`);

    const fixTypo2 = await client.query(`
      UPDATE items
      SET nombre = REPLACE(nombre, '2btns', '2 BTN')
      WHERE nombre LIKE '%2btns%';
    `);
    console.log(`✔ '2btns' normalizado a '2 BTN' en ${fixTypo2.rowCount} items.`);

    const fixTypo3 = await client.query(`
      UPDATE items
      SET nombre = REPLACE(nombre, '3 btns', '3 BTN')
      WHERE nombre LIKE '%3 btns%';
    `);
    console.log(`✔ '3 btns' normalizado a '3 BTN' en ${fixTypo3.rowCount} items.`);

    // Paso C: Forzar stock = 0 en servicios
    const fixServRes = await client.query(`
      UPDATE items
      SET stock_actual = 0, stock_minimo = 0, alerta_stock = FALSE
      WHERE es_servicio = TRUE;
    `);
    console.log(`✔ Servicios saneados (stock = 0): ${fixServRes.rowCount} items.`);

    // Paso D: Consolidar y desactivar duplicados secundarios exactos
    // Para cada grupo de duplicados: se conserva el ID menor (principal),
    // se le suma el stock del ID mayor, y el ID mayor se desactiva (activo = FALSE)
    // para preservar el historial de detalle_ventas sin romper llaves foráneas.
    for (const d of dupes) {
      const [keepId, ...removeIds] = d.ids;
      // Sumar el stock de los items secundarios al principal
      const extraStock = d.stocks.slice(1).reduce((acc, curr) => acc + (Number(curr) || 0), 0);
      if (extraStock > 0) {
        await client.query(
          "UPDATE items SET stock_actual = stock_actual + $1 WHERE id_item = $2",
          [extraStock, keepId]
        );
      }
      // Desactivar los secundarios
      for (const remId of removeIds) {
        await client.query("UPDATE items SET activo = FALSE WHERE id_item = $1", [remId]);
        console.log(`✔ Duplicado ID #${remId} desactivado (stock ${extraStock} consolidado en ID #${keepId}).`);
      }
    }

    await client.query("COMMIT");
    console.log("\n🎉 ¡Limpieza de base de datos completada exitosamente!");

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Error durante la limpieza, transacción revertida:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

main();

