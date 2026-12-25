const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('./config');

const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role_title TEXT DEFAULT 'Team Member',
    bio TEXT DEFAULT '',
    theme TEXT NOT NULL DEFAULT 'light' CHECK(theme IN ('light', 'dark', 'system')),
    notify_in_app INTEGER NOT NULL DEFAULT 1,
    notify_browser INTEGER NOT NULL DEFAULT 0,
    reminder_days INTEGER NOT NULL DEFAULT 3,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#4F46E5',
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, name COLLATE NOCASE),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Personal',
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'In Progress', 'Completed')),
    start_date TEXT,
    due_date TEXT,
    due_time TEXT DEFAULT '23:59',
    completed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(user_id, due_date);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(user_id, status);
  CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(user_id, priority);
  CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(user_id, category);
  CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);
`);

const DEFAULT_CATEGORIES = [
  { name: 'Personal', color: '#8B5CF6' },
  { name: 'Work', color: '#3B82F6' },
  { name: 'Education', color: '#10B981' },
  { name: 'Projects', color: '#F59E0B' },
  { name: 'Other', color: '#64748B' },
];

function ensureDefaultCategories(userId) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO categories (user_id, name, color, is_default)
    VALUES (?, ?, ?, 1)
  `);
  for (const cat of DEFAULT_CATEGORIES) {
    insert.run(userId, cat.name, cat.color);
  }
}

module.exports = {
  db,
  DEFAULT_CATEGORIES,
  ensureDefaultCategories,
};

