// Aktiva försäljningar. POST sparar försäljningen och uppdaterar lagret i samma transaktion.

const express = require('express');
const router = express.Router();
const pool = require('../db');

router.post('/', async (req, res) => {
  const { product, price, payment, conId, maker, inventoryId } = req.body || {};

  if (!product || !price || !payment || !maker) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Endast bildvalet skickar inventoryId. En gammal eller felaktig ID-koppling
  // får aldrig falla tillbaka till namnbaserad lagerjustering.
  const fromInventory = inventoryId !== undefined && inventoryId !== null;
  if (fromInventory && (
    !["number", "string"].includes(typeof inventoryId) ||
    !/^\d+$/.test(String(inventoryId)) ||
    !Number.isSafeInteger(Number(inventoryId)) ||
    Number(inventoryId) <= 0 || Number(inventoryId) > 2147483647 ||
    typeof product !== "string" || !product.trim()
  )) {
    return res.status(400).json({ error: "Ogiltig lagerprodukt." });
  }

  let client;
  let discardClient = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Keep the convention open until this sale has committed. Archiving takes
    // FOR UPDATE on the same row, so a sale cannot use a just-closed convention.
    // Lås konventet under köpet. Nästa dags försäljning kan registreras utan konvent.
    if (conId) {
      const conventionResult = await client.query(
        'SELECT id FROM cons WHERE id = $1 AND is_completed = FALSE FOR KEY SHARE',
        [conId]
      );
      if (!conventionResult.rows.length) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: "Convention is no longer active" });
      }
    }

    let saleProduct = product;
    if (fromInventory) {
      // Ett atomärt UPDATE låser rätt lagerrad och drar av ett exemplar.
      // Om två personer säljer det sista exemplaret kan endast en lyckas.
      const stock = await client.query(
        `UPDATE inventory
         SET quantity = quantity - 1
         WHERE id = $1 AND quantity > 0
           AND TRIM(LOWER(name)) = TRIM(LOWER($2))
         RETURNING inventory.name, inventory.quantity,
           (SELECT g.name FROM inventory_groups AS g WHERE g.id = inventory.group_id) AS group_name`,
        [Number(inventoryId), product]
      );
      if (!stock.rows.length) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          code: "INVENTORY_UNAVAILABLE",
          error: "Produkten har ändrats eller är slut i lager."
        });
      }
      // Spara grupp + variant som försäljningens namn (ögonblicksbild vid köpet).
      // Gruppnamnet hämtas från databasen, inte från webbläsarens formulär.
      const { name, group_name: groupName } = stock.rows[0];
      saleProduct = groupName ? `${groupName} – ${name}` : name;
    }

    const result = await client.query(
      'INSERT INTO products (product, price, payment, conId, maker) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [saleProduct, price, payment, conId || null, maker]
    );

    if (!fromInventory) {
      // Behåll det tidigare manuella flödet, även för produkter som inte finns i lagret.
      const productName = typeof product === 'string' ? product : product.name;
      await client.query(
        `UPDATE inventory
         SET quantity = quantity - 1
         WHERE TRIM(LOWER(name)) = TRIM(LOWER($1)) AND quantity > 0
         RETURNING *`,
        [productName]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({ productId: result.rows[0].id });
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        discardClient = true;
        console.error("Error rolling back sale:", rollbackError);
      }
    }
    console.error("Error adding product:", error);
    return res.status(500).json({ error: "Failed to add product" });
  } finally {
    if (client) client.release(discardClient);
  }
});

router.get('/', async (req, res) => {
  try {
    const { conId } = req.query;

    let result;

    if (conId) {
      const parsedConId = parseInt(conId);
      if (isNaN(parsedConId)) {
        console.log('Invalid conId', conId);
        return res.status(400).json({ error: "Invalid conId" })
      }
      console.log('Fetching products for conId:', parsedConId);
      result = await pool.query(`
      SELECT * FROM products WHERE conid = $1
      `, [parsedConId]);
    } else {
      /* console.log("No conId provided - fetching all products"); */
      result = await pool.query("SELECT * FROM products")
    }
    res.json(result.rows);



    /* const result = await pool.query("SELECT * FROM products");
    res.json(result.rows);
 */
  } catch (error) {

    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.delete('/cons/:conId', async (req, res) => {

  const conId = parseInt(req.params.conId);
  if (isNaN(conId)) {
    return res.status(400).json({ error: "Invalid conId" });
  }
  try {
    const result = await pool.query(`DELETE FROM products WHERE conId = $1`, [conId]);
    res.json({ message: `Deleted ${result.rowCount} products for conId ${conId}` });

  } catch (err) {
    console.error("Error deleting products by conId", err);

    res.status(500).json({ error: "Failed to delete products for this con." });
  }

})

router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const result = await pool.query("DELETE FROM products WHERE id = $1", [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

module.exports = router;
