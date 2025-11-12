/**
 * Sync Manager: Handle offline-to-online synchronization
 */

import { getPendingRecords, updateRecordStatus } from './dexieDB';
import { decryptData, getEncryptionKey } from './dexieDB';

export type SyncResult = {
  success: boolean;
  synced: number;
  conflicts: string[];
  errors: string[];
};

/**
 * Convert ArrayBuffer to base64 for JSON transport
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// base64ToArrayBuffer function removed - not currently used

/**
 * Check if online
 */
export function isOnline(): boolean {
  return navigator.onLine;
}

/**
 * Sync pending records to server
 */
export async function syncToServer(
  apiBase: string = 'http://localhost:8000'
): Promise<SyncResult> {
  console.log('🔄 syncToServer called, checking online status...');
  
  if (!isOnline()) {
    console.log('❌ Device is offline, cannot sync');
    return {
      success: false,
      synced: 0,
      conflicts: [],
      errors: ['Device is offline'],
    };
  }

  console.log('✅ Device is online, fetching pending records...');
  const pending = await getPendingRecords();
  console.log(`📋 Found ${pending.length} pending record(s) to sync`);
  
  if (pending.length === 0) {
    console.log('✅ No pending records to sync');
    return {
      success: true,
      synced: 0,
      conflicts: [],
      errors: [],
    };
  }

  const key = await getEncryptionKey();
  const errors: string[] = [];
  const conflicts: string[] = [];
  let synced = 0;

  // Decrypt and prepare payload
  const payload = await Promise.all(
    pending.map(async (record) => {
      try {
        const decrypted = await decryptData(
          record.encryptedData!,
          record.iv!,
          key
        );
        const fields = JSON.parse(decrypted);

        return {
          local_id: record.localId,
          form_name: record.formName,
          fields,
          data_hash: record.dataHash,
          encrypted_data: arrayBufferToBase64(record.encryptedData!),
          iv: arrayBufferToBase64(record.iv!),
          meta: {
            status: record.status,
            createdAt: record.createdAt,
            modifiedAt: record.modifiedAt,
          },
          version: record.version,
        };
      } catch (error) {
        errors.push(`Failed to decrypt record ${record.localId}: ${error}`);
        return null;
      }
    })
  );

  const validPayload = payload.filter(p => p !== null) as any[];

  if (validPayload.length === 0) {
    return {
      success: false,
      synced: 0,
      conflicts,
      errors,
    };
  }

  try {
    console.log(`🚀 Sending ${validPayload.length} record(s) to ${apiBase}/sync...`);
    
    const response = await fetch(`${apiBase}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ records: validPayload }),
    });

    console.log(`📡 Server response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('📦 Server response:', result);

    // Process results
    for (const item of result.results || []) {
      if (item.status === 'success') {
        console.log(`✅ Record ${item.local_id} synced successfully`);
        await updateRecordStatus(item.local_id, 'synced', Date.now());
        synced++;
      } else if (item.status === 'conflict') {
        console.log(`⚠️ Record ${item.local_id} has conflict`);
        conflicts.push(item.local_id);
        await updateRecordStatus(item.local_id, 'flagged');
      } else {
        console.log(`❌ Record ${item.local_id} failed: ${item.error}`);
        errors.push(`Record ${item.local_id}: ${item.error || 'Unknown error'}`);
      }
    }

    console.log(`✅ Sync complete: ${synced} synced, ${conflicts.length} conflicts, ${errors.length} errors`);

    return {
      success: true,
      synced,
      conflicts,
      errors,
    };
  } catch (error) {
    return {
      success: false,
      synced,
      conflicts,
      errors: [...errors, `Network error: ${error}`],
    };
  }
}

/**
 * Auto-sync on online event
 */
export function setupAutoSync(
  apiBase: string = 'http://localhost:8000',
  onSyncComplete?: (result: SyncResult) => void
): () => void {
  const handleOnline = async () => {
    console.log('Device came online, attempting sync...');
    const result = await syncToServer(apiBase);
    if (onSyncComplete) {
      onSyncComplete(result);
    }
  };

  window.addEventListener('online', handleOnline);

  // Return cleanup function
  return () => {
    window.removeEventListener('online', handleOnline);
  };
}

