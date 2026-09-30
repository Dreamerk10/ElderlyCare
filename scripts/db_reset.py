"""
Database reset — wipes everything and seeds a clean demo state.

After running this, the database will have:
  - 2 users:       family / 1234, sister / abcd
  - 2 elderly:     Kamla Devi, Ramesh Kumar
  - Access:        family sees both, sister sees only Ramesh
  - 1 device:      demo-device-key-123 → Kamla Devi
  - 5 doctors
  - 30 clean days for Kamla (unusual on days 10 and 22)
  - 10 clean days for Ramesh (all normal)

WARNING: this DELETES all existing data.
"""

import sys
import os
import random
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from db import get_conn, execute, init_db


def seed_logs(elderly_id, days, inject_anomalies_at=None):
    inject_anomalies_at = inject_anomalies_at or []
    today = datetime.now().date()
    first_date = today - timedelta(days=days - 1)

    for i in range(days):
        day_num = i + 1
        date_str = (first_date + timedelta(days=i)).isoformat()
        is_anomaly_day = (i + 1) in inject_anomalies_at

        if is_anomaly_day:
            wake_up, meals, movement = 11, 0, 15
            sleep, wakes, medicine = 3.0, 5, 0
        else:
            wake_up  = random.randint(6, 8)
            meals    = random.randint(2, 3)
            movement = random.randint(80, 120)
            sleep    = random.randint(6, 8)
            wakes    = random.randint(0, 2)
            medicine = 1

        execute("""
            INSERT INTO logs
                (elderlyId, day, date, wakeUpTime, mealsEaten,
                 movementCount, sleepHours, timesWokenAtNight, medicineTaken)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (elderly_id, day_num, date_str, wake_up, meals,
              movement, sleep, wakes, medicine))


if __name__ == '__main__':
    print('\n' + '=' * 60)
    print('  DATABASE RESET')
    print('=' * 60)
    print('\nThis will DELETE all existing data and start fresh.')
    answer = input('Type "yes" to continue: ').strip().lower()
    if answer != 'yes':
        print('Cancelled.')
        sys.exit(0)

    print('\nWiping all tables...')
    init_db()  # ensures tables exist
    with get_conn() as conn:
        conn.executescript("""
            DELETE FROM report_shares;
            DELETE FROM devices;
            DELETE FROM user_elderly_access;
            DELETE FROM logs;
            DELETE FROM elderly_people;
            DELETE FROM users;
            DELETE FROM doctors;
            DELETE FROM sqlite_sequence;
        """)
        conn.commit()
    print('  ✓ All tables cleared')

    print('\nSeeding fresh demo data...')

    family_id = execute('INSERT INTO users (username, password) VALUES (?, ?)', ('family', '1234'))
    sister_id = execute('INSERT INTO users (username, password) VALUES (?, ?)', ('sister', 'abcd'))
    print(f'  ✓ Users: family (id={family_id}), sister (id={sister_id})')

    kamla_id  = execute('INSERT INTO elderly_people (name) VALUES (?)', ('Kamla Devi',))
    ramesh_id = execute('INSERT INTO elderly_people (name) VALUES (?)', ('Ramesh Kumar',))
    print(f'  ✓ Elderly: Kamla Devi (id={kamla_id}), Ramesh Kumar (id={ramesh_id})')

    execute('INSERT INTO user_elderly_access (userId, elderlyId) VALUES (?, ?)', (family_id, kamla_id))
    execute('INSERT INTO user_elderly_access (userId, elderlyId) VALUES (?, ?)', (family_id, ramesh_id))
    execute('INSERT INTO user_elderly_access (userId, elderlyId) VALUES (?, ?)', (sister_id, ramesh_id))
    print('  ✓ Access: family → both, sister → Ramesh only')

    execute(
        'INSERT INTO devices (apiKey, elderlyId) VALUES (?, ?)',
        ('demo-device-key-123', kamla_id)
    )
    print('  ✓ Device: demo-device-key-123 → Kamla Devi')

    doctors = [
        ('Dr. Anjali Sharma',   'Geriatric Medicine', 'Apollo Hospital, Delhi',     'anjali.sharma@example.com', 15),
        ('Dr. Rajesh Verma',    'Cardiology',         'Fortis, Mumbai',             'rajesh.verma@example.com',  22),
        ('Dr. Meera Iyer',      'Neurology',          'AIIMS, Delhi',               'meera.iyer@example.com',    18),
        ('Dr. Suresh Nair',     'General Physician',  'Manipal Hospital, Bangalore','suresh.nair@example.com',   12),
        ('Dr. Priya Deshpande', 'Sleep Medicine',     'Kokilaben, Mumbai',          'priya.d@example.com',        9),
    ]
    for d in doctors:
        execute("""
            INSERT INTO doctors (name, specialty, hospital, email, experience_years)
            VALUES (?, ?, ?, ?, ?)
        """, d)
    print(f'  ✓ Doctors: {len(doctors)} added')

    seed_logs(kamla_id,  days=30, inject_anomalies_at=[10, 22])
    seed_logs(ramesh_id, days=10)
    print('  ✓ Logs: 30 days for Kamla (anomalies on 10, 22) + 10 days for Ramesh')

    print('\n' + '=' * 60)
    print('  RESET COMPLETE')
    print('=' * 60)
    print('')
    print('  Log in with:')
    print('    family / 1234   →  sees Kamla Devi + Ramesh Kumar')
    print('    sister / abcd   →  sees Ramesh Kumar only')
    print('')
    print('  Restart Flask and refresh your browser.')
    print('')