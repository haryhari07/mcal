import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database file path
const dbPath = path.join(process.cwd(), 'data', 'users.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create users table if it doesn't exist
const createUsersTable = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar TEXT,
    phone TEXT,
    date_of_birth DATE,
    gender TEXT,
    occupation TEXT,
    bio TEXT,
    preferences TEXT, -- JSON string for user preferences
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`;

// Create user sessions table for better session management
const createSessionsTable = `
  CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`;

// Create saved calculations table
const createCalculationsTable = `
  CREATE TABLE IF NOT EXISTS saved_calculations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    calculator_type TEXT NOT NULL,
    calculation_data TEXT NOT NULL, -- JSON string
    title TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )
`;

// Execute table creation
db.exec(createUsersTable);
db.exec(createSessionsTable);
db.exec(createCalculationsTable);

// Prepared statements for better performance
export const statements = {
  // User operations
  createUser: db.prepare(`
    INSERT INTO users (name, email, password, avatar, phone, date_of_birth, gender, occupation, bio, preferences)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),
  
  getUserByEmail: db.prepare(`
    SELECT * FROM users WHERE email = ?
  `),
  
  getUserById: db.prepare(`
    SELECT * FROM users WHERE id = ?
  `),
  
  updateUser: db.prepare(`
    UPDATE users 
    SET name = ?, phone = ?, date_of_birth = ?, gender = ?, occupation = ?, bio = ?, preferences = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),
  
  updateUserPassword: db.prepare(`
    UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `),
  
  // Session operations
  createSession: db.prepare(`
    INSERT INTO user_sessions (user_id, token, expires_at)
    VALUES (?, ?, ?)
  `),
  
  getSession: db.prepare(`
    SELECT us.*, u.id as user_id, u.name, u.email, u.avatar 
    FROM user_sessions us
    JOIN users u ON us.user_id = u.id
    WHERE us.token = ? AND us.expires_at > CURRENT_TIMESTAMP
  `),
  
  deleteSession: db.prepare(`
    DELETE FROM user_sessions WHERE token = ?
  `),
  
  deleteExpiredSessions: db.prepare(`
    DELETE FROM user_sessions WHERE expires_at <= CURRENT_TIMESTAMP
  `),
  
  // Calculation operations
  saveCalculation: db.prepare(`
    INSERT INTO saved_calculations (user_id, calculator_type, calculation_data, title, notes)
    VALUES (?, ?, ?, ?, ?)
  `),
  
  getUserCalculations: db.prepare(`
    SELECT * FROM saved_calculations 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `),
  
  deleteCalculation: db.prepare(`
    DELETE FROM saved_calculations WHERE id = ? AND user_id = ?
  `)
};

// Clean up expired sessions periodically
setInterval(() => {
  statements.deleteExpiredSessions.run();
}, 60 * 60 * 1000); // Run every hour

export default db;