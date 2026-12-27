// Kalenderns Express-rutter. Klienten använder dem via calendarApi.js.
const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', (req, res) => {
  res.send('Calender Route is working!');
});

// De tre närmaste eventen, oberoende av vilken vecka eller månad som visas.
router.get('/upcoming', async (req, res) => {
  const { start } = req.query;
  if (!validDate(start)) return res.status(400).json({ error: 'Ogiltigt startdatum.' });
  try {
    const result = await pool.query(
      'SELECT * FROM calendar_events WHERE date >= $1 ORDER BY date, id LIMIT 3',
      [start]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Fel vid hämtning av kommande event', error);
    res.status(500).json({ error: 'Kunde inte hämta kommande event.' });
  }
});

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

// Flytta bara eventet. Uppgifter hör till dagen och kan delas av flera event.
router.put('/events/:id', async (req, res) => {
  const { title, date, description = '' } = req.body || {};
  if (!validDate(date) || typeof title !== 'string' || !title.trim() ||
      typeof description !== 'string' || !/^\d+$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Kontrollera namn och datum.' });
  }
  try {
    const result = await pool.query(
      'UPDATE calendar_events SET date = $1, title = $2, description = $3 WHERE id = $4 RETURNING *',
      [date, title.trim(), description.trim(), req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Eventet saknas.' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Fel vid ändring av event', error);
    res.status(500).json({ error: 'Kunde inte ändra eventet.' });
  }
});

// Ett datumintervall används av både vecko- och månadsvyn.
router.get('/events', async (req, res) => {

  const { start, end } = req.query;

  if (!start || !end) return res.status(400).json({ err: "Missing Month parameter" });

  try {
    const result = await pool.query(`
      SELECT * FROM calendar_events WHERE date BETWEEN $1 AND $2 ORDER BY date
      `, [start, end]);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching events", err);
    res.status(500).json({ err: "Internal server error." })
  }
});

router.get('/monthly-note', async (req, res) => {
  const { year, month } = req.query;

  if (!year || !month) return res.status(400).json({ err: "Missing year or month parameters" });
  try {
    const result = await pool.query(`
       SELECT * FROM monthly_notes WHERE year = $1 AND month = $2 LIMIT 1
      `, [year, month])
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching monthly note:", err);
    res.status(500).json({ err: "Internal server error" })


  }
});

router.get('/details', async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({ err: "Date parameter missing" });
  }

  try {
    const result = await pool.query(`
        SELECT * FROM calendar_events WHERE date = $1
        
        `, [date])

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "No events for this date." });

    }

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching event details:", err);
    res.status(500).json({ err: "Internal server error" })


  }
});

router.post('/monthly-note', async (req, res) => {
  const { year, month, date, note } = req.body;

  if (!year || !month || !date || !note) {
    return res.status(400).json({ err: "Missing required fields: year, month, date, note" });
  }
  try {
    const existingNote = await pool.query(`
      SELECT * FROM monthly_notes WHERE year = $1 AND month = $2 AND date = $3
      `, [year, month, date]);

    if (existingNote.rows.length > 0) {
      await pool.query(`
          INSERT INTO monthly_notes (year, month, date, note) VALUES ($1, $2, $3, $4)
          `, [year, month, date, note]
      );

    } else {
      await pool.query(`
           INSERT INTO monthly_notes (year, month, date, note) VALUES ($1, $2, $3, $4)
          `, [year, month, date, note]
      );
      return res.status(201).json({ message: 'Note added successfully' }
      );

    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ err: "Internal server error." })

  }


});

router.post('/events', async (req, res) => {
  const { date, title, description } = req.body;

  if (!date || !title) {
    return res.status(400).json({ err: "Missing required fields: date and title" });
  }
  try {
    await pool.query(`
      INSERT INTO calendar_events (date, title, description) VALUES ($1, $2, $3)`,
      [date, title, description]
    );
    res.status(201).json({ message: "Event created!" });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Internal Server Error."
    });


  }


});

router.delete("/:id", async (req, res) => {

  const { id } = req.params;

  try {
    await pool.query(
      "DELETE FROM calendar_events WHERE id = $1", [id]
    )
    res.status(200).json({ message: "Borttagning lyckad!" });
  } catch (err) {
    console.error("Misslyckades att ta bort event", err);
  }

})



module.exports = router;