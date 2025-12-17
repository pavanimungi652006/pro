const NODE_ENV = process.env.NODE_ENV || 'development';

let db;
let isPg = false;

if (NODE_ENV === 'production' && process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  isPg = true;
} else {
  const path = require('path');
  const sqlite3 = require('sqlite3').verbose();
  const DATABASE_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'data.sqlite');
  db = new sqlite3.Database(DATABASE_PATH);
}

/**
 * A unified query function that works for both pg and sqlite3.
 * @param {string} text - The SQL query string. For pg, use $1, $2, etc. For sqlite3, use ?.
 * @param {Array} params - The parameters to pass to the query.
 * @returns {Promise<Object>} - An object with { rows, lastID, changes }.
 */
async function query(text, params = []) {
  if (isPg) {
    const result = await db.query(text, params);
    return {
      rows: result.rows,
      lastID: result.rows.length > 0 ? result.rows[result.rows.length - 1].id : null,
      changes: result.rowCount,
    };
  } else {
    // Promisify sqlite3 methods
    return new Promise((resolve, reject) => {
      db.all(text, params, function (err, rows) {
        if (err) return reject(err);
        resolve({ rows, lastID: this.lastID, changes: this.changes });
      });
    });
  }
}

module.exports = { db, query, isPg };