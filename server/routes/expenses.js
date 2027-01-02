// Utgifter ligger i en egen tabell och ändrar aldrig försäljningar eller Inventory.
const express = require("express");
const router = express.Router();
const pool = require("../db");
const { parseExpense, positiveInteger } = require("../utils/expenseData");

// Returnera alltid datum som YYYY-MM-DD så att ingen tidszon kan byta dag.
const columns =
  "id, title, amount, to_char(expense_date, 'YYYY-MM-DD') AS expense_date, maker, notes, version";

function invalidExpense(res) {
  return res
    .status(400)
    .json({ error: "Kontrollera utgiftens namn, belopp, datum och maker." });
}

function mutationKey(req, res) {
  const id = positiveInteger(req.params.id);
  const version = positiveInteger(req.body?.version);
  if (!id || !version) {
    res.status(400).json({ error: "Ogiltig utgift eller version." });
    return null;
  }
  return { id, version };
}

function conflict(res) {
  return res.status(409).json({
    code: "EXPENSE_CHANGED",
    error: "Utgiften har ändrats eller saknas. Uppdatera listan.",
  });
}

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${columns} FROM expenses ORDER BY expenses.expense_date DESC, id DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Kunde inte hämta utgifter", error);
    res.status(500).json({ error: "Kunde inte hämta utgifter." });
  }
});

router.post("/", async (req, res) => {
  const data = parseExpense(req.body);
  if (!data) return invalidExpense(res);
  try {
    const result = await pool.query(
      `INSERT INTO expenses (title, amount, expense_date, maker, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${columns}`,
      [data.title, data.amount, data.expense_date, data.maker, data.notes],
    );
    res.status(201).json({ expense: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte skapa utgift", error);
    res.status(500).json({ error: "Kunde inte skapa utgift." });
  }
});

// Versionskontrollen hindrar att någon skriver över en nyare ändring från den andre.
router.put("/:id", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  const data = parseExpense(req.body);
  if (!data) return invalidExpense(res);
  try {
    const result = await pool.query(
      `UPDATE expenses SET title = $1, amount = $2, expense_date = $3,
       maker = $4, notes = $5, version = version + 1
       WHERE id = $6 AND version = $7 RETURNING ${columns}`,
      [
        data.title,
        data.amount,
        data.expense_date,
        data.maker,
        data.notes,
        key.id,
        key.version,
      ],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ expense: result.rows[0] });
  } catch (error) {
    console.error("Kunde inte redigera utgift", error);
    res.status(500).json({ error: "Kunde inte redigera utgift." });
  }
});

router.delete("/:id", async (req, res) => {
  const key = mutationKey(req, res);
  if (!key) return;
  try {
    const result = await pool.query(
      "DELETE FROM expenses WHERE id = $1 AND version = $2 RETURNING id",
      [key.id, key.version],
    );
    if (!result.rows.length) return conflict(res);
    res.json({ id: key.id });
  } catch (error) {
    console.error("Kunde inte ta bort utgift", error);
    res.status(500).json({ error: "Kunde inte ta bort utgift." });
  }
});

module.exports = router;
