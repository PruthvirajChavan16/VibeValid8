import time
from db import init_db, upsert_record, get_record

def main():
    init_db()
    item = {
        'local_id': 'demo-1',
        'version': 1,
        'data_hash': 'hash123',
        'encrypted_data': b'\x01\x02\x03\x04',
        'iv': b'\x05' * 12,
        'meta': {'status': 'valid'},
        'modified_at': int(time.time() * 1000),
    }
    upsert_record(item)
    row = get_record('demo-1')
    print('Inserted row:', row)

    # Update path
    item['version'] = 2
    item['data_hash'] = 'hash456'
    upsert_record(item)
    row = get_record('demo-1')
    print('Updated row:', row)

if __name__ == '__main__':
    main()