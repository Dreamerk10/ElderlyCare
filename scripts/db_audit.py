"""
Database audit — shows the current state of the database in a readable way.
Run this before cleanup to see what's actually in there.
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from db import query_all, query_one


def header(title):
    print('\n' + '=' * 60)
    print('  ' + title)
    print('=' * 60)


def count(table):
    row = query_one(f'SELECT COUNT(*) as c FROM {table}')
    return row['c'] if row else 0


if __name__ == '__main__':
    print('\nDATABASE AUDIT — what\'s actually in your database\n')

    # Users
    header('USERS')
    users = query_all('SELECT id, username FROM users ORDER BY id')
    if not users:
        print('  (none)')
    for u in users:
        # Which elderly people can this user see?
        linked = query_all("""
            SELECT elderly_people.id, elderly_people.name
            FROM elderly_people
            JOIN user_elderly_access ON elderly_people.id = user_elderly_access.elderlyId
            WHERE user_elderly_access.userId = ?
            ORDER BY elderly_people.name
        """, (u['id'],))
        names = ', '.join(p['name'] for p in linked) if linked else '(none linked)'
        print(f"  id={u['id']:<3}  {u['username']:<15}  → {names}")

    # Elderly people
    header('ELDERLY PEOPLE')
    people = query_all('SELECT id, name FROM elderly_people ORDER BY id')
    if not people:
        print('  (none)')
    for p in people:
        log_count = query_one(
            'SELECT COUNT(*) as c FROM logs WHERE elderlyId = ?', (p['id'],)
        )['c']
        access_count = query_one(
            'SELECT COUNT(*) as c FROM user_elderly_access WHERE elderlyId = ?', (p['id'],)
        )['c']
        print(f"  id={p['id']:<3}  {p['name']:<20}  logs={log_count:<4}  visible to {access_count} user(s)")

    # Logs summary
    header('LOGS')
    total_logs = count('logs')
    print(f'  Total log rows: {total_logs}')
    print('')
    print('  Per elderly person:')
    for p in people:
        rows = query_all("""
            SELECT day, date, movementCount, sleepHours
            FROM logs WHERE elderlyId = ?
            ORDER BY id ASC
        """, (p['id'],))
        if rows:
            days = [r['day'] for r in rows]
            dates = [r['date'] for r in rows if r['date']]
            print(f"    {p['name']:<20}  {len(rows)} rows · day range {min(days)}-{max(days)}")
            if dates:
                print(f"                        dates: {min(dates)} to {max(dates)}")
        else:
            print(f"    {p['name']:<20}  0 rows")

    # Devices
    header('DEVICES')
    devices = query_all("""
        SELECT devices.id, devices.apiKey, devices.brand, devices.active,
               elderly_people.name AS personName
        FROM devices
        LEFT JOIN elderly_people ON elderly_people.id = devices.elderlyId
        ORDER BY devices.id
    """)
    if not devices:
        print('  (none)')
    for d in devices:
        brand = d['brand'] or '(manual)'
        active = 'ACTIVE' if d['active'] else 'inactive'
        print(f"  id={d['id']:<3}  {brand:<12}  → {d['personName'] or '?':<15}  [{active}]")

    # Doctors
    header('DOCTORS')
    doctors = query_all('SELECT id, name, specialty FROM doctors ORDER BY id')
    print(f'  Total: {len(doctors)}')
    for d in doctors:
        print(f"  id={d['id']:<3}  {d['name']:<25}  {d['specialty']}")

    # Shares
    header('REPORT SHARES')
    shares_count = count('report_shares')
    print(f'  Total shares: {shares_count}')

    # Summary
    header('SUMMARY')
    print(f'  users:               {count("users")}')
    print(f'  elderly_people:      {count("elderly_people")}')
    print(f'  user_elderly_access: {count("user_elderly_access")}')
    print(f'  logs:                {count("logs")}')
    print(f'  devices:             {count("devices")}')
    print(f'  doctors:             {count("doctors")}')
    print(f'  report_shares:       {count("report_shares")}')
    print('')