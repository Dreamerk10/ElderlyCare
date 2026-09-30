# Family Care — Remote Elderly Monitoring System

A full-stack web app that learns an elderly person's daily activity patterns
and alerts family members when a day deviates meaningfully from that person's
own recent baseline.

Built as a first-year college project, 2026.

---

## What it does

- **Family accounts** — multiple family members can log in and monitor the same person
- **Multi-person** — one account can monitor several elderly relatives
- **Daily logs** — movement, sleep hours, wake-ups, meals, medicine taken
- **Adaptive anomaly detection** — learns each person's own normal, flags deviations
- **Transparency page** — shows exactly how the detection math decided each flag
- **Doctor sharing** — generate a report and share it with a specialist
- **IoT-ready API** — device-authenticated endpoint for real or simulated sensors
- **Phone sensor** — real accelerometer input from a browser
- **Wearable simulator** — demonstrates how a Fitbit/Apple Watch would connect

---

## Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+ · Flask |
| Database | SQLite (via Python's built-in `sqlite3`) |
| Templates | Jinja2 |
| Styling | Plain CSS (with dark mode) |
| Charts | Chart.js (CDN) |
| Client JS | ~330 lines total, no framework |

---

## How to run it

### First time

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Seed the database with demo data
python scripts/init_db.py
python scripts/seed_demo.py

# 3. (Optional) Hash any plaintext passwords
python scripts/hash_passwords.py