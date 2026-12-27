// Checklistor hämtas per dag. Uppgiftens ägare och status kan ändras var för sig.
const express = require("express");
const router = express.Router();
const pool = require("../db");

const validOwner = (value) => [null, "T", "M", "T-M"].includes(value);

function taskError(res, error) {
  console.error("Fel vid hantering av uppgift", error);
  if (error.code === "42703") {
    return res
      .status(503)
      .json({ error: "Kontrollera migreringen för ansvariga." });
  }
  return res.status(500).json({ error: "Kunde inte hantera uppgiften." });
}

router.get("/:date", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM tasks WHERE date = $1 ORDER BY task_id",
      [req.params.date],
    );
    res.json({ task: result.rows });
  } catch (error) {
    taskError(res, error);
  }
});

// Nya uppgifter utan ansvarig fungerar även före migreringen.
router.post("/", async (req, res) => {
  const { task, date, assignee = null } = req.body || {};
  if (
    typeof task !== "string" ||
    !task.trim() ||
    !date ||
    !validOwner(assignee)
  ) {
    return res
      .status(400)
      .json({ error: "Ogiltig uppgift, dag eller ansvarig." });
  }
  try {
    const result =
      assignee === null
        ? await pool.query(
            "INSERT INTO tasks (task, date) VALUES ($1, $2) RETURNING *",
            [task.trim(), date],
          )
        : await pool.query(
            "INSERT INTO tasks (task, date, assignee) VALUES ($1, $2, $3) RETURNING *",
            [task.trim(), date, assignee],
          );
    res.json({ message: "Uppgift sparad", task: result.rows[0] });
  } catch (error) {
    taskError(res, error);
  }
});

// Uppdatera bara valt fält så att en avbockning inte skriver över någon annans tilldelning.
router.put("/:id", async (req, res) => {
  const { completed, assignee } = req.body || {};
  const assigning = assignee !== undefined;
  if (
    assigning
      ? !validOwner(assignee) || completed !== undefined
      : typeof completed !== "boolean"
  ) {
    return res
      .status(400)
      .json({ error: "Ange antingen status eller ansvarig." });
  }
  try {
    const result = await pool.query(
      assigning
        ? "UPDATE tasks SET assignee = $1 WHERE task_id = $2 RETURNING *"
        : "UPDATE tasks SET completed = $1 WHERE task_id = $2 RETURNING *",
      [assigning ? assignee : completed, req.params.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Uppgiften saknas." });
    res.json({ task: result.rows[0] });
  } catch (error) {
    taskError(res, error);
  }
});

// Rensa hela dagens lista eller ta bort en enskild uppgift.
router.delete("/date/:date", async (req, res) => {
  try {
    await pool.query("DELETE FROM tasks WHERE date = $1", [req.params.date]);
    res.json({ task: [] });
  } catch (error) {
    taskError(res, error);
  }
});

router.delete("/:task_id", async (req, res) => {
  try {
    await pool.query("DELETE FROM tasks WHERE task_id = $1", [
      req.params.task_id,
    ]);
    res.json({ task: [] });
  } catch (error) {
    taskError(res, error);
  }
});

module.exports = router;
