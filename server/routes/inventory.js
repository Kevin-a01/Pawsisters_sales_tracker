// API för lagerprodukter, bildbyte och samtidighetssäker saldojustering.
const express = require("express");
const router = express.Router();
const pool = require("../db");
const upload = require("../middleware/upload");

// En grupp är bara en samling. Varje variant ligger kvar som en egen rad i inventory.
const groupIdValue = (value) => {
  if (value === null || value === "") return null;
  if (
    !["string", "number"].includes(typeof value) ||
    !/^\d+$/.test(String(value))
  )
    return undefined;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : undefined;
};
// Lagermålet är ett positivt heltal eller NULL (inget mål). Samma typ som group_id.
const stockGoalValue = groupIdValue;
const groupName = (value) =>
  typeof value === "string" && value.trim().length <= 100 ? value.trim() : "";

router.get("/groups", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name FROM inventory_groups ORDER BY name, id",
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Kunde inte hämta produktgrupper", error);
    res.status(500).json({
      error: "Kunde inte hämta produktgrupper. Kontrollera migreringen.",
    });
  }
});

// Skapa gruppen och flytta eventuell första produkt i samma transaktion.
router.post("/groups", async (req, res) => {
  const name = groupName(req.body?.name);
  const productId = groupIdValue(req.body?.productId ?? null);
  if (!name || productId === undefined)
    return res.status(400).json({ error: "Ogiltig produktgrupp." });
  let client;
  let discard = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const result = await client.query(
      "INSERT INTO inventory_groups (name) VALUES ($1) RETURNING id, name",
      [name],
    );
    const group = result.rows[0];
    let product = null;
    if (productId !== null) {
      const updated = await client.query(
        "UPDATE inventory SET group_id = $1 WHERE id = $2 AND group_id IS NULL RETURNING *",
        [group.id, productId],
      );
      if (!updated.rows.length) {
        await client.query("ROLLBACK");
        return res
          .status(409)
          .json({ error: "Produkten saknas eller tillhör redan en grupp." });
      }
      product = updated.rows[0];
    }
    await client.query("COMMIT");
    res.status(201).json({ group, product });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        discard = true;
      }
    }
    if (error.code === "23505")
      return res
        .status(409)
        .json({ error: "En grupp med detta namn finns redan." });
    console.error("Kunde inte skapa produktgrupp", error);
    res.status(500).json({ error: "Kunde inte skapa produktgrupp." });
  } finally {
    if (client) client.release(discard);
  }
});

router.put("/groups/:id", async (req, res) => {
  const id = groupIdValue(req.params.id),
    name = groupName(req.body?.name);
  if (!id || !name)
    return res.status(400).json({ error: "Ogiltig produktgrupp." });
  try {
    const result = await pool.query(
      "UPDATE inventory_groups SET name = $1 WHERE id = $2 RETURNING id, name",
      [name, id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Gruppen saknas." });
    res.json({ group: result.rows[0] });
  } catch (error) {
    if (error.code === "23505")
      return res
        .status(409)
        .json({ error: "En grupp med detta namn finns redan." });
    console.error("Kunde inte byta gruppnamn", error);
    res.status(500).json({ error: "Kunde inte byta gruppnamn." });
  }
});

router.delete("/groups/:id", async (req, res) => {
  const id = groupIdValue(req.params.id);
  if (!id) return res.status(400).json({ error: "Ogiltig produktgrupp." });
  try {
    // FK ON DELETE SET NULL frigör varianterna utan att radera en enda produkt.
    const result = await pool.query(
      "DELETE FROM inventory_groups WHERE id = $1 RETURNING id",
      [id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Gruppen saknas." });
    res.json({ message: "Gruppen har tagits bort. Produkterna finns kvar." });
  } catch (error) {
    console.error("Kunde inte ta bort gruppen", error);
    res.status(500).json({ error: "Kunde inte ta bort gruppen." });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM inventory");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ err: "Kunde inte hämta alla produkter:", err });
  }
});

router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { name, quantity, category, maker, price } = req.body || {};
    const file = req.file;

    // Noll är ett giltigt lagersaldo; en tom sträng eller ett negativt tal är det inte.
    const validQuantity =
      ["number", "string"].includes(typeof quantity) &&
      /^\d+$/.test(String(quantity).trim()) &&
      Number(quantity) <= 2147483647;
    const validPrice =
      ["number", "string"].includes(typeof price) &&
      /^\d+(?:\.\d{1,2})?$/.test(String(price).trim()) &&
      Number.isFinite(Number(price));
    if (!name || !category || !maker || !validQuantity || !validPrice) {
      return res.status(400).json({ error: "Ogiltig produktinformation." });
    }

    const groupId = groupIdValue(req.body.group_id ?? null);
    if (groupId === undefined)
      return res.status(400).json({ error: "Ogiltig produktgrupp." });
    const goal = stockGoalValue(req.body.stock_goal ?? null);
    if (goal === undefined)
      return res.status(400).json({ error: "Ogiltigt lagermål." });

    // Tom sträng ger samma bildfallback som i demoläget och fungerar även med NOT NULL.
    const imageUrl = file?.path || "";
    // Kolumnerna är fasta; värdena skickas som SQL-parametrar.
    // Inget mål eller grupp: gamla INSERT fungerar även före respektive migrering.
    const columns = ["name", "quantity", "category", "image", "maker", "price"];
    const values = [name, quantity, category, imageUrl, maker, price];
    if (groupId !== null) {
      columns.push("group_id");
      values.push(groupId);
    }
    if (goal !== null) {
      columns.push("stock_goal");
      values.push(goal);
    }
    const placeholders = values.map((_, index) => "$" + (index + 1));
    const result = await pool.query(
      `INSERT INTO inventory (${columns.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
      values,
    );
    res.status(201).json({
      message: "Produkt är sparad",
      product: result.rows[0],
      image: imageUrl,
    });
  } catch (err) {
    if (err.code === "23503")
      return res.status(409).json({ error: "Produktgruppen saknas." });
    if (err.code === "42703" && /stock_goal/i.test(err.message ?? ""))
      return res.status(409).json({
        code: "STOCK_GOAL_MIGRATION_REQUIRED",
        error: "Kolumnen stock_goal saknas.",
      });
    console.error("Error adding to inventory", err);
    res
      .status(500)
      .json({ err: "Kunde inte lägga till produkt i inventering." });
  }
});

// Ändra saldo relativt till databasens aktuella värde, även vid samtidiga köp.
router.post("/:id/adjust-stock", async (req, res) => {
  const { delta } = req.body || {};
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 2147483647) {
    return res.status(400).json({ error: "Ogiltig saldoändring." });
  }
  try {
    const result = await pool.query(
      `UPDATE inventory SET quantity = quantity::bigint + $1::bigint
       WHERE id = $2 AND quantity::bigint + $1::bigint BETWEEN 0 AND 2147483647
       RETURNING *`,
      [delta, req.params.id],
    );
    if (!result.rows.length)
      return res
        .status(409)
        .json({ error: "Saldot har ändrats eller produkten saknas." });
    res.json({ product: result.rows[0] });
  } catch (error) {
    console.error("Fel vid saldoändring", error);
    res.status(500).json({ error: "Kunde inte ändra lagersaldo." });
  }
});

// Redigera endast ändrade fält. Bild är valfri och skickas till samma Cloudinary-uppladdning som vid skapande.
router.put("/:id", upload.single("image"), async (req, res) => {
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
    if (
      !value ||
      (column === "maker" && !["T", "M", "T+M", "T-M"].includes(value))
    ) {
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

  const validQuantity = (value) =>
    /^\d+$/.test(String(value)) && Number(value) <= 2147483647;
  if (body.quantity !== undefined) {
    if (!validQuantity(body.quantity))
      return res.status(400).json({ error: "Ogiltigt antal." });
    set("quantity", Number(body.quantity));
  }

  if (body.group_id !== undefined) {
    const groupId = groupIdValue(body.group_id);
    if (groupId === undefined)
      return res.status(400).json({ error: "Ogiltig produktgrupp." });
    set("group_id", groupId);
  }
  if (body.stock_goal !== undefined) {
    const goal = stockGoalValue(body.stock_goal);
    if (goal === undefined)
      return res.status(400).json({ error: "Ogiltigt lagermål." });
    set("stock_goal", goal);
  }
  if (req.file) set("image", req.file.path);
  if (!assignments.length)
    return res.status(400).json({ error: "Inga ändringar." });

  values.push(req.params.id);
  let where = "id = $" + values.length;
  // Vid manuell inventering får ett gammalt saldo inte skriva över en försäljning.
  if (body.quantity !== undefined && body.expectedQuantity !== undefined) {
    if (!validQuantity(body.expectedQuantity))
      return res.status(400).json({ error: "Ogiltigt tidigare saldo." });
    values.push(Number(body.expectedQuantity));
    where += " AND quantity = $" + values.length;
  }
  // Förhindra att en gammal redigeringsruta skriver över en samtidig gruppflytt.
  if (body.group_id !== undefined && body.expectedGroupId !== undefined) {
    const expected = groupIdValue(body.expectedGroupId);
    if (expected === undefined)
      return res.status(400).json({ error: "Ogiltig tidigare grupp." });
    values.push(expected);
    where += " AND group_id IS NOT DISTINCT FROM $" + values.length;
  }
  // Två makers får inte av misstag skriva över varandras mål.
  if (body.stock_goal !== undefined && body.expectedStockGoal !== undefined) {
    const expected = stockGoalValue(body.expectedStockGoal);
    if (expected === undefined)
      return res.status(400).json({ error: "Ogiltigt tidigare lagermål." });
    values.push(expected);
    where += " AND stock_goal IS NOT DISTINCT FROM $" + values.length;
  }
  try {
    const result = await pool.query(
      "UPDATE inventory SET " +
        assignments.join(", ") +
        " WHERE " +
        where +
        " RETURNING *",
      values,
    );
    if (!result.rows.length)
      return res
        .status(409)
        .json({ error: "Produkten eller saldot har ändrats." });
    res.json({ product: result.rows[0] });
  } catch (error) {
    if (error.code === "23503")
      return res.status(409).json({ error: "Produktgruppen saknas." });
    console.error("Fel vid redigering av lagerprodukt", error);
    res.status(500).json({ error: "Kunde inte uppdatera produkten." });
  }
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query("DELETE FROM inventory WHERE id = $1", [
      id,
    ]);

    res.status(200).json({ message: "Borttagning lyckades!" });
  } catch (err) {
    console.error("Misslyckades att ta bort inventerings produkt", err);
    res.status(500).json({ err: "Internal Server Error." });
  }
});

module.exports = router;
