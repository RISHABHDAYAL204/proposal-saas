// Simple JSON-file database. No native build tools needed — works anywhere Node runs.
// For bigger scale later (1000s of pages/day), swap this for MongoDB/Postgres —
// the rest of the app only talks to the functions below, so swapping is easy.

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'pages.json');

function ensureDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ pages: [] }, null, 2));
  }
}

function readAll() {
  ensureDB();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function writeAll(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function createPage(page) {
  const db = readAll();
  db.pages.push(page);
  writeAll(db);
  return page;
}

function getPageBySlug(slug) {
  const db = readAll();
  return db.pages.find(p => p.slug === slug) || null;
}

function getPageById(id) {
  const db = readAll();
  return db.pages.find(p => p.id === id) || null;
}

function updatePage(id, updates) {
  const db = readAll();
  const idx = db.pages.findIndex(p => p.id === id);
  if (idx === -1) return null;
  db.pages[idx] = { ...db.pages[idx], ...updates };
  writeAll(db);
  return db.pages[idx];
}

module.exports = { createPage, getPageBySlug, getPageById, updatePage };
