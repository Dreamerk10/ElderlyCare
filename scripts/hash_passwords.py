"""
One-time migration: hash any plaintext passwords still in the users table.

Safe to run multiple times — already-hashed rows are skipped.
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from werkzeug.security import generate_password_hash
from db import query_all, execute

HASH_PREFIXES = ('pbkdf2:', 'scrypt:')


def is_hashed(value):
    return isinstance(value, str) and value.startswith(HASH_PREFIXES)


if __name__ == '__main__':
    users = query_all('SELECT id, username, password FROM users ORDER BY id')
    if not users:
        print('No users found.')
        sys.exit(0)

    migrated = 0
    skipped = 0
    for u in users:
        if is_hashed(u['password']):
            skipped += 1
            print(f"  skip  {u['username']:<20} (already hashed)")
            continue
        new_hash = generate_password_hash(u['password'])
        execute(
            'UPDATE users SET password = ? WHERE id = ?',
            (new_hash, u['id'])
        )
        migrated += 1
        print(f"  hash  {u['username']:<20} ✓")

    print('')
    print(f'Done. Migrated {migrated}, skipped {skipped}.')
    if migrated:
        print('Note: users keep logging in with the same password — the hash '
              'is checked behind the scenes.')