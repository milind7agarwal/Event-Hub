import path from 'node:path';
import dotenv from 'dotenv';
import { createDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

dotenv.config();

const port = Number(process.env.PORT) || 4001;
const dbPath = process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'events.db');

const db = createDatabase(dbPath);
seedDatabase(db);

const app = createApp(db);

app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port}`);
});
