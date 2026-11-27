"""Print support messages and registered users:  python scripts/show_support.py"""
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.db import db_path  # noqa: E402

path = db_path()
if not path.exists():
    sys.exit("No database yet - nobody has signed up or sent a message.")

conn = sqlite3.connect(path)
conn.row_factory = sqlite3.Row
print("=== SUPPORT MESSAGES (newest first) ===")
rows = conn.execute("SELECT * FROM support_messages ORDER BY id DESC").fetchall()
for r in rows:
    print(f"\n#{r['id']}  {r['created_at']}  [{r['topic']}]  {r['name']} <{r['email']}>")
    print(r["message"])
if not rows:
    print("(none)")
print("\n=== USERS ===")
for r in conn.execute("SELECT id, name, email, created_at FROM users ORDER BY id"):
    print(f"#{r['id']}  {r['name']} <{r['email']}>  joined {r['created_at']}")
