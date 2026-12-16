import fs from 'node:fs';
import path from 'node:path';

const dbPath = path.join(process.cwd(), 'data', 'vovelle.db');
if (process.argv.includes('--reset') && fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('Removed existing database at', dbPath);
}
console.log('Database auto-seeds cleanly on first request or Next.js boot at:', dbPath);
