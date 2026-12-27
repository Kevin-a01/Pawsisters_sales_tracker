// API för lagerprodukter, bildbyte och samtidighetssäker saldojustering.
const express = require('express');
const router = express.Router();
const pool = require('../db');
const upload = require("../middleware/upload");


router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM inventory"
    )
    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ err: "Kunde inte hämta alla produkter:", err });
  }
});




router.post('/', upload.single("image"), async (req, res) => {

  try {
    const { name, quantity, category, maker, price } = req.body;
    const file = req.file;

    if (!name || !quantity || !category || !file || !maker || !price) {
      return res.status(400).json({ error: " Missing required fields" });
    }

    const imageUrl = file.path

    const result = await pool.query(
      `
      INSERT INTO inventory ( name, quantity, category, image, maker, price)
      VALUES($1, $2, $3, $4 , $5, $6) RETURNING *
      `, [name, quantity, category, imageUrl, maker, price]
    )
    res.status(201).json({ message: "Produkt är sparad", product: result.rows[0], image: imageUrl });

  } catch (err) {
    console.error('Error adding to inventory', err);
    res.status(500).json({ err: "Kunde inte lägga till produkt i inventering." });
  }

});

// Ändra saldo relativt till databasens aktuella värde, även vid samtidiga köp.
router.post('/:id/adjust-stock', async (req, res) => {
  const { delta } = req.body || {};
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 2147483647) {
    return res.status(400).json({ error: "Ogiltig saldoändring." });
  }
  try {
    const result = await pool.query(
      `UPDATE inventory SET quantity = quantity::bigint + $1::bigint
       WHERE id = $2 AND quantity::bigint + $1::bigint BETWEEN 0 AND 2147483647
       RETURNING *`,
      [delta, req.params.id]
    );
    if (!result.rows.length) return res.status(409).json({ error: "Saldot har ändrats eller produkten saknas." });
    res.json({ product: result.rows[0] });
  } catch (error) {
    console.error("Fel vid saldoändring", error);
    res.status(500).json({ error: "Kunde inte ändra lagersaldo." });
  }
});

// Redigera endast ändrade fält. Bild är valfri och skickas till samma Cloudinary-uppladdning som vid skapande.
router.put('/:id', upload.single("image"), async (req, res) => {
  const body = req.body || {};
  const values = [];
  const assignments = [];
  const set = (column, value) => {
    values.push(value);
    assignments.push(column + " = $" + values.length);
  };

  // Kolumnnamnen kommer enbart från den fasta listan här nedanför.
  for (const column of ["name", "category", "maker"]) {
    if (body[column] === undefined) continue;
    const value = typeof body[column] === "string" ? body[column].trim() : "";
    if (!value || (column === "maker" && !["T", "M", "T+M", "T-M"].includes(value))) {
      return res.status(400).json({ error: "Ogiltig produktinformation." });
    }
    set(column, value);
  }

  if (body.price !== undefined) {
    const value = String(body.price).trim().replace(",", ".");
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value))) {
      return res.status(400).json({ error: "Ogiltigt pris." });
    }
    set("price", Number(value));
  }

  const validQuantity = value => /^\d+$/.test(String(value)) && Number(value) <= 2147483647;
  if (body.quantity !== undefined) {
    if (!validQuantity(body.quantity)) return res.status(400).json({ error: "Ogiltigt antal." });
    set("quantity", Number(body.quantity));
  }

  if (req.file) set("image", req.file.path);
  if (!assignments.length) return res.status(400).json({ error: "Inga ändringar." });

  values.push(req.params.id);
  let where = "id = $" + values.length;
  // Vid manuell inventering får ett gammalt saldo inte skriva över en försäljning.
  if (body.quantity !== undefined && body.expectedQuantity !== undefined) {
    if (!validQuantity(body.expectedQuantity)) return res.status(400).json({ error: "Ogiltigt tidigare saldo." });
    values.push(Number(body.expectedQuantity));
    where += " AND quantity = $" + values.length;
  }
  try {
    const result = await pool.query(
      "UPDATE inventory SET " + assignments.join(", ") + " WHERE " + where + " RETURNING *",
      values
    );
    if (!result.rows.length) return res.status(409).json({ error: "Produkten eller saldot har ändrats." });
    res.json({ product: result.rows[0] });
  } catch (error) {
    console.error("Fel vid redigering av lagerprodukt", error);
    res.status(500).json({ error: "Kunde inte uppdatera produkten." });
  }
});

router.delete('/:id', async (req, res) => {

  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM inventory WHERE id = $1", [id]
    )


    res.status(200).json({ message: "Borttagning lyckades!" })
  } catch (err) {
    console.error("Misslyckades att ta bort inventerings produkt", err);
    res.status(500).json({ err: "Internal Server Error." });
  }
});

module.exports = router;
