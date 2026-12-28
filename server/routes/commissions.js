// Specialbeställningar: pågående och lagrade commissions ligger i samma tabell.
const express = require("express");
const router = express.Router();
const pool = require("../db");

// Validera även i backend; databasen ska aldrig behöva lita på formuläret.
function parseCommission(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : body.description === undefined
        ? ""
        : null;
  const price = ["string", "number"].includes(typeof body.price)
    ? String(body.price).trim().replace(",", ".")
    : "";
  if (
    !title ||
    title.length > 160 ||
    description === null ||
    description.length > 4000 ||
    !/^\d+(?:\.\d{1,2})?$/.test(price) ||
    !Number.isFinite(Number(price)) ||
    Number(price) > 99999999.99 ||
    !["T", "M", "T-M"].includes(body.maker)
  )
    return null;
  return { title, description, price: Number(price), maker: body.maker };
}

function positiveInteger(value) {
  if (
    !["string", "number"].includes(typeof value) ||
    !/^\d+$/.test(String(value))
  )
    return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

// Versionen skyddar mot att två personer redigerar eller lagrar samma gamla rad.
function mutationKey(req, res) {
  const id = positiveInteger(req.params.id);
  const version = positiveInteger(req.body?.version);
  if (!id || !version) {
    res.status(400).json({ error: "Ogiltig commission eller version." });
    return null;
  }
  return { id, version };
}

function conflict(res) {
  return res.status(409).json({
    code: "COMMISSION_CHANGED",
    error: "Beställningen har ändrats eller saknas. Uppdatera listan.",
  });
}

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM commissions ORDER BY created_at DESC, id DESC",
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Kunde inte hämta commissions", error);
    res.status(500).json({ error: "Kunde inte hämta commissions." });
  }
});

router.post("/", async (req, res) => {
  const data = parseCommission(req.body || {});
  if (!data)
    return res
      .status(400)
      .json({ error: "Kontrollera beställningens namn, pris och ansvarig." });
  try {
    const result = await pool.query(
      "INSERT INTO commissions (title, description, price, maker) VALUES ($1, $2, $3, $4) RETURNING *",
      [data.title, data.description, data.price, data.maker],
    );
    res.status(201).json({ commission: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte skapa commission", error);
    res.status(500).json({ error: "Kunde inte skapa commission." });
  }
});

router.put("/:id", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  const data = parseCommission(req.body || {});
  if (!data)
    return res
      .status(400)
      .json({ error: "Kontrollera beställningens namn, pris och ansvarig." });
  try {
    const result = await pool.query(
      `UPDATE commissions SET title = $1, description = $2, price = $3, maker = $4, version = version + 1
       WHERE id = $5 AND version = $6 AND archived_at IS NULL RETURNING *`,
      [
        data.title,
        data.description,
        data.price,
        data.maker,
        key.id,
        key.version,
      ],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ commission: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte redigera commission", error);
    res.status(500).json({ error: "Kunde inte redigera commission." });
  }
});

// Inga rader kopieras eller raderas vid lagring. Statusen byts atomärt på samma rad.
router.post("/:id/archive", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  try {
    const result = await pool.query(
      `UPDATE commissions SET archived_at = CURRENT_TIMESTAMP, version = version + 1
       WHERE id = $1 AND version = $2 AND archived_at IS NULL RETURNING *`,
      [key.id, key.version],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ commission: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte lagra commission", error);
    res.status(500).json({ error: "Kunde inte lagra commission." });
  }
});

router.post("/:id/restore", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  try {
    const result = await pool.query(
      `UPDATE commissions SET archived_at = NULL, version = version + 1
       WHERE id = $1 AND version = $2 AND archived_at IS NOT NULL RETURNING *`,
      [key.id, key.version],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ commission: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte återställa commission", error);
    res.status(500).json({ error: "Kunde inte återställa commission." });
  }
});

// En lagrad commission kan inte raderas direkt; återställ först om det verkligen behövs.
router.delete("/:id", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  try {
    const result = await pool.query(
      "DELETE FROM commissions WHERE id = $1 AND version = $2 AND archived_at IS NULL RETURNING id",
      [key.id, key.version],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ id: result.rows[0].id });
  } catch (error) {
    console.error("Kunde inte ta bort commission", error);
    res.status(500).json({ error: "Kunde inte ta bort commission." });
  }
});

module.exports = router;
