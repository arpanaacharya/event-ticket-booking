import { createApp } from './app';
import { openDb } from './db';

const port = Number(process.env.PORT ?? 4000);
const db = openDb(process.env.DB_FILE ?? 'tickets.db');
createApp(db, {
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret',
  adminCode: process.env.ADMIN_CODE ?? 'let-me-in',
}).listen(port, () => console.log(`API running on http://localhost:${port}`));
