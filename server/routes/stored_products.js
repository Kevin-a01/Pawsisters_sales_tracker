// Arkivering och historik. POST /store flyttar de valda försäljningarna atomärt.
const express = require('express');
const router = express.Router();
const pool = require('../db');


// Archive the selected sales and remove them as one database operation.
router.post('/store', async (req, res) => {
  const { conId, products, conTitle, conDate } = req.body || {};

  if (!conId || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ error: "Missing conId or products" });
  }

  const destinationId = Number(conId);
  const productIds = products.map((product) => Number(product?.productId));

  if (!Number.isSafeInteger(destinationId) || destinationId <= 0 ||
      productIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(productIds).size !== productIds.length) {
    return res.status(400).json({ error: "Invalid or duplicate IDs" });
  }

  let date;
  try {
    date = conDate
      ? new Date(conDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0];
  } catch {
    return res.status(400).json({ error: "Invalid convention date" });
  }

  let client;
  let discardClient = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Serialize closing this convention with new sales for the same convention.
    // A previous convention may exist only in stored_products.
    const conventionResult = await client.query(
      'SELECT id, title FROM cons WHERE id = $1 FOR UPDATE',
      [destinationId]
    );

    let title = conTitle || conventionResult.rows[0]?.title;
    if (!title) {
      const storedConResult = await client.query(
        'SELECT title FROM stored_products WHERE "conId" = $1 LIMIT 1',
        [destinationId]
      );
      title = storedConResult.rows[0]?.title || "Con...";
    }

    // Lock the exact sales being archived. Use their database values, not the
    // price and payment sent by the browser.
    // Lås raderna och läs pris och betalning direkt från databasen.
    const productResult = await client.query(
      'SELECT id, product, price, payment, maker FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE',
      [productIds]
    );

    if (productResult.rows.length !== productIds.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: "The active sales have changed. Refresh and try again."
      });
    }

    if (productResult.rows.some((sale) =>
      !sale.product || sale.price == null || !sale.payment || !sale.maker
    )) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: "Missing required fields in product" });
    }

    for (const sale of productResult.rows) {
      await client.query(
        `INSERT INTO stored_products ("productId", "conId", title, date, product, price, payment, maker, end_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [sale.id, destinationId, title, date, sale.product, sale.price, sale.payment, sale.maker, date]
      );
    }

    await client.query(
      'UPDATE stored_products SET end_date = $1 WHERE "conId" = $2',
      [date, destinationId]
    );

    // Never delete a sale that was not included in this archive.
    const deleted = await client.query(
      'DELETE FROM products WHERE id = ANY($1)',
      [productIds]
    );
    if (deleted.rowCount !== productIds.length) {
      throw new Error("Not all archived sales could be removed");
    }

    // A successful archive closes the active convention as before. If a
    // concurrent sale arrived before we obtained the convention lock, abort
    // the whole archive instead of closing a convention with unsaved sales.
    // Avbryt hela flytten om fler försäljningar för konventet har tillkommit.
    const closed = await client.query(
      `DELETE FROM cons
       WHERE id = $1
         AND NOT EXISTS (SELECT 1 FROM products WHERE conid = $1)`,
      [destinationId]
    );

    if (conventionResult.rows.length && closed.rowCount !== 1) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: "New sales have been registered. Refresh and archive again."
      });
    }

    await client.query('COMMIT');
    return res.status(201).json({ message: "Produkter har lagrats" });
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        discardClient = true;
        console.error("Error rolling back archive:", rollbackError);
      }
    }
    console.error("Error storing products:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  } finally {
    if (client) client.release(discardClient);
  }
});

router.get('/', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM stored_products ORDER BY date DESC");
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching stored products:', error);
    res.status(500).json({ error: "Internal Server Error" })


  }

})



/* router.get('/cons', async (req, res) => {

  try {
    const result = await pool.query(`
      SELECT DISTINCT "conId" AS id, title
      FROM stored_products
      ORDER BY "conId" DESC
      `);
    res.json(result.rows);

  } catch (err) {
    console.error('Error fetching cons', err);
    res.status(500).json({ err: 'Failed to fetch stored cons' });
  }
}); */

router.get('/cons/year/:year', async (req, res) => {
  const selectedYear = req.params.year;

  try {
    const result = await pool.query(`
        SELECT "conId", title, MIN(date) AS date, MAX(end_date) AS end_date
        FROM stored_products
        WHERE LEFT(date, 4) = $1
        GROUP BY "conId", title
        ORDER BY date DESC
      `, [selectedYear]);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching cons for year', err);
    res.status(500).json({ err: "Failed to fetch date" })
  }
});

router.get('/date', async (req, res) => {
  try {

    const result = await pool.query(`
      SELECT DISTINCT EXTRACT(YEAR FROM date::DATE)::INTEGER AS year
      FROM stored_products
      ORDER BY year DESC
      `)

    res.json(result.rows);

  } catch (err) {
    console.error('Error fetching date', err);
    res.status(500).json({ err: "Failed to fetch year from date" })
  }
});


router.get('/top-products/:conId', async (req, res) => {
  try {
    const { conId } = req.params

    const parsedConId = parseInt(conId);
    if (isNaN(parsedConId)) {
      return res.status(400).json({ err: "Ogiltigt conid" });

    }

    const result = await pool.query(
      `
      SELECT product, COUNT(*) AS total_sold
      FROM stored_products
      WHERE "conId" = $1
      GROUP BY product
      ORDER BY total_sold DESC
      LIMIT 5;
      
      `,
      [parsedConId]
    );


    res.json(result.rows)
  } catch (err) {
    console.error("Hämtning av top produkter misslyckades:", err);
    res.status(500).json({ err: 'Server Error.' });

  }

});

router.get('/recent', async (req, res) => {
  try {
    const result = await pool.query(`
        SELECT "conId", title, MIN(date) AS date
        FROM stored_products
        GROUP BY "conId", title
        ORDER BY date DESC
        LIMIT 3
      
      `);
    res.json(result.rows)

  } catch (err) {
    console.error("Error fetching recent cons", err);
    res.status(500).json({ error: "Failed to fetch recent cons" });
  }
});



router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'SELECT * FROM stored_products WHERE "conId" = $1 ORDER BY date desc',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No stored products found for this con!" })
    }
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching stored products by conId:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }

});



router.delete('/:conId', async (req, res) => {
  const { conId } = req.params;
  /*  const { password } = req.body;
 
   const DELETE_PASSWORD = process.env.DELETE_PASSWORD;
 
   if (!password || password !== DELETE_PASSWORD) {
     return res.status(401).json({ error: "Fel lösenord" });
 
   } */


  try {
    const result = await pool.query(
      'DELETE FROM stored_products WHERE "conId" = $1',
      [conId]
    );

    res.status(200).json({ message: 'Bortaggning lyckades' });


  } catch (err) {
    console.error('Error deleting stored products:', err);
    res.status(500).json({ error: 'Internal Server Error' });

  }


});






module.exports = router;
