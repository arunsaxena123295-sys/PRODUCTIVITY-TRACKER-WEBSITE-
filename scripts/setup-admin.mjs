import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const STORE_PATH = path.resolve(process.cwd(), 'server', 'data', 'store.json');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('\n=== FLOWSPACE Secure Admin Setup ===\n');
    console.log('This stores ONLY a salted scrypt hash in server/data/store.json (gitignored).\n');

    const username = (await rl.question('Admin username (default: admin): ')).trim().toLowerCase() || 'admin';
    const email = (await rl.question('Admin email (e.g. you@example.com): ')).trim().toLowerCase();
    const displayName = (await rl.question('Display name (default: Administrator): ')).trim() || 'Administrator';
    const password = (await rl.question('Admin password (min 8 chars, letter + number): ')).trim();

    if (!email || !email.includes('@')) {
      console.error('Error: Please provide a valid email address.');
      process.exit(1);
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      console.error('Error: Password must be at least 8 characters and include a letter and a number.');
      process.exit(1);
    }

    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    let store = { version: 1, adminUsers: [], sessions: [], activityLogs: [] };
    if (fs.existsSync(STORE_PATH)) {
      store = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    }

    const now = new Date().toISOString();
    const existing = store.adminUsers?.find((u) => u.username === username || u.email === email);
    if (existing) {
      existing.username = username;
      existing.email = email;
      existing.displayName = displayName;
      existing.passwordHash = hashPassword(password);
      existing.passwordUpdatedAt = now;
      store.sessions = (store.sessions || []).filter((s) => s.adminId !== existing.id);
      console.log(`\nUpdated admin credentials for "${username}" and invalidated old sessions.`);
    } else {
      store.adminUsers = store.adminUsers || [];
      store.adminUsers.push({
        id: `adm-${crypto.randomUUID()}`,
        username,
        email,
        displayName,
        passwordHash: hashPassword(password),
        passwordUpdatedAt: now,
        createdAt: now,
      });
      console.log(`\nCreated admin user "${username}" (${email}).`);
    }

    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
    console.log('You can now sign in at http://localhost:5173/admin/login\n');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
