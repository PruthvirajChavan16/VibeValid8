import sqlite3
from typing import Any, Dict
import json
import base64  # NEW: handle base64 inputs for BLOBs

def get_conn():
    conn = sqlite3.connect('server.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('''
        CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            local_id TEXT UNIQUE,
            version INTEGER,
            data_hash TEXT,
            encrypted_data BLOB,
            iv BLOB,
            meta TEXT,
            modified_at INTEGER
        )
    ''')
    conn.commit()
    conn.close()

def get_record(local_id: str) -> Dict[str, Any] | None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute('SELECT * FROM records WHERE local_id = ?', (local_id,))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None

def upsert_record(item: Dict[str, Any]):
    # NEW: normalize to bytes and wrap with sqlite3.Binary; add SQLite UPSERT fallback.
    def _as_bytes(value: Any, field_name: str) -> bytes:
        if isinstance(value, (bytes, bytearray, memoryview)):
            return bytes(value)
        if isinstance(value, str):
            try:
                return base64.b64decode(value)
            except Exception as e:
                raise TypeError(f"{field_name} must be bytes or base64 string; got str that failed to decode") from e
        raise TypeError(f"{field_name} must be bytes or base64 string; got {type(value)}")

    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute('''
            INSERT INTO records (local_id, version, data_hash, encrypted_data, iv, meta, modified_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(local_id) DO UPDATE SET
                version=excluded.version,
                data_hash=excluded.data_hash,
                encrypted_data=excluded.encrypted_data,
                iv=excluded.iv,
                meta=excluded.meta,
                modified_at=excluded.modified_at
        ''', (
            item['local_id'],
            item.get('version', 1),
            item.get('data_hash', ''),
            sqlite3.Binary(_as_bytes(item['encrypted_data'], 'encrypted_data')),
            sqlite3.Binary(_as_bytes(item['iv'], 'iv')),
            json.dumps(item.get('meta', {})),
            item.get('modified_at', 0),
        ))
    except sqlite3.OperationalError as e:
        # Fallback for older SQLite versions without UPSERT support
        if 'ON CONFLICT' in str(e) or 'near "ON"' in str(e):
            cur.execute('''
                INSERT OR REPLACE INTO records (local_id, version, data_hash, encrypted_data, iv, meta, modified_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                item['local_id'],
                item.get('version', 1),
                item.get('data_hash', ''),
                sqlite3.Binary(_as_bytes(item['encrypted_data'], 'encrypted_data')),
                sqlite3.Binary(_as_bytes(item['iv'], 'iv')),
                json.dumps(item.get('meta', {})),
                item.get('modified_at', 0),
            ))
        else:
            conn.close()
            raise
    conn.commit()
    conn.close()