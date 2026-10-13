"""
Database helpers for the Family Care project.
"""

import sqlite3
import os
import threading

DB_PATH = os.path.join(os.path.dirname(__file__), 'elderly.db')

LOCK_TIMEOUT = 10.0
_write_lock = threading.Lock()


def get_conn():
    conn = sqlite3.connect(DB_PATH, timeout=LOCK_TIMEOUT, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    conn.execute(f'PRAGMA busy_timeout = {int(LOCK_TIMEOUT * 1000)}')
    try:
        mode = conn.execute('PRAGMA journal_mode = WAL').fetchone()
        if mode and mode[0] != 'wal':
            print(f'[db] WARNING: could not set WAL mode (current: {mode[0]})')
    except sqlite3.OperationalError:
        pass
    return conn


def query_one(sql, params=()):
    conn = get_conn()
    try:
        row = conn.execute(sql, params).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def query_all(sql, params=()):
    conn = get_conn()
    try:
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def execute(sql, params=()):
    with _write_lock:
        conn = get_conn()
        try:
            cur = conn.execute(sql, params)
            return cur.lastrowid
        finally:
            conn.close()


def init_db():
    with _write_lock:
        conn = get_conn()
        try:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE,
                    password TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS elderly_people (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    age INTEGER,
                    gender TEXT,
                    relationship TEXT,
                    height_cm INTEGER,
                    weight_kg REAL,
                    medical_conditions TEXT,
                    previous_hospitalizations TEXT
                );

                CREATE TABLE IF NOT EXISTS user_elderly_access (
                    userId INTEGER NOT NULL,
                    elderlyId INTEGER NOT NULL,
                    FOREIGN KEY (userId) REFERENCES users(id),
                    FOREIGN KEY (elderlyId) REFERENCES elderly_people(id)
                );

                CREATE TABLE IF NOT EXISTS logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    elderlyId INTEGER NOT NULL,
                    day INTEGER NOT NULL,
                    date TEXT,
                    wakeUpTime INTEGER,
                    mealsEaten INTEGER,
                    movementCount INTEGER,
                    sleepHours REAL,
                    timesWokenAtNight INTEGER,
                    medicineTaken INTEGER,
                    FOREIGN KEY (elderlyId) REFERENCES elderly_people(id)
                );

                CREATE TABLE IF NOT EXISTS day_notes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    elderlyId INTEGER NOT NULL,
                    logId INTEGER NOT NULL,
                    userId INTEGER NOT NULL,
                    category TEXT NOT NULL DEFAULT 'general',
                    noteText TEXT NOT NULL,
                    createdAt TEXT NOT NULL,
                    FOREIGN KEY (elderlyId) REFERENCES elderly_people(id),
                    FOREIGN KEY (logId) REFERENCES logs(id),
                    FOREIGN KEY (userId) REFERENCES users(id)
                );

                CREATE TABLE IF NOT EXISTS devices (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    apiKey TEXT UNIQUE NOT NULL,
                    elderlyId INTEGER NOT NULL,
                    FOREIGN KEY (elderlyId) REFERENCES elderly_people(id)
                );

                CREATE TABLE IF NOT EXISTS doctors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    specialty TEXT NOT NULL,
                    hospital TEXT,
                    email TEXT,
                    experience_years INTEGER
                );

                CREATE TABLE IF NOT EXISTS report_shares (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    elderlyId INTEGER NOT NULL,
                    doctorId INTEGER NOT NULL,
                    sharedAt TEXT NOT NULL,
                    summary TEXT,
                    FOREIGN KEY (elderlyId) REFERENCES elderly_people(id),
                    FOREIGN KEY (doctorId) REFERENCES doctors(id)
                );
            """)
        finally:
            conn.close()