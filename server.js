// server.js
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors()); // allow all origins; adjust in prod
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');

async function ensureDataFile() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    // if file doesn't exist, create as empty array
    try {
      await fs.access(EVENTS_FILE);
    } catch {
      await fs.writeFile(EVENTS_FILE, JSON.stringify([], null, 2));
    }
  } catch (err) {
    console.error('Error ensuring data file:', err);
    throw err;
  }
}

async function readEvents() {
  await ensureDataFile();
  try {
    const raw = await fs.readFile(EVENTS_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('events.json content is not an array');
    return data;
  } catch (err) {
    // If file corrupted, back it up and recreate
    console.error('Error reading events file:', err);
    try {
      const backupPath = EVENTS_FILE + '.bak.' + Date.now();
      await fs.rename(EVENTS_FILE, backupPath);
      console.warn('events.json was corrupted — backed up to', backupPath, 'and re-created');
      await fs.writeFile(EVENTS_FILE, JSON.stringify([], null, 2));
      return [];
    } catch (innerErr) {
      console.error('Error during recovery of events.json:', innerErr);
      throw innerErr;
    }
  }
}

async function writeEvents(events) {
  // write to temp file and rename for basic atomicity
  const tmpPath = EVENTS_FILE + '.tmp';
  await fs.writeFile(tmpPath, JSON.stringify(events, null, 2));
  await fs.rename(tmpPath, EVENTS_FILE);
}

// GET /api/events
app.get('/api/events', async (req, res) => {
  try {
    const events = await readEvents();
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to read events' });
  }
});

// POST /api/events
app.post('/api/events', async (req, res) => {
  try {
    const { title, description, date, location, maxAttendees } = req.body;

    // Validation: required fields except description
    const missing = [];
    if (!title) missing.push('title');
    if (!date) missing.push('date');
    if (!location) missing.push('location');
    if (maxAttendees === undefined || maxAttendees === null) missing.push('maxAttendees');

    if (missing.length) {
      return res.status(400).json({ error: 'Missing required fields', missing });
    }

    // maxAttendees must be positive integer
    const maxNum = Number(maxAttendees);
    if (!Number.isInteger(maxNum) || maxNum <= 0) {
      return res.status(400).json({ error: 'maxAttendees must be a positive integer' });
    }

    const newEvent = {
      eventId: 'EVT-' + Date.now(),
      title: String(title),
      description: description ? String(description) : '',
      date: String(date),
      location: String(location),
      maxAttendees: maxNum,
      currentAttendees: 0,
      status: 'upcoming'
    };

    // read-modify-write
    const events = await readEvents();
    events.push(newEvent);
    await writeEvents(events);

    // Return created event and 201
    res.status(201).json(newEvent);
  } catch (err) {
    console.error('Error creating event:', err);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// health check
app.get('/', (req, res) => res.send('Event API is live'));

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Event API listening on port ${PORT}`);
});
