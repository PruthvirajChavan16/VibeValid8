/**
 * Dexie.js IndexedDB wrapper for offline storage
 */

import Dexie, { Table } from 'dexie';
import { FieldFeatures } from './features';
import { ValidationResult } from './ValidationEngine';

export type FormRecord = {
  id?: number; // Dexie auto-increment
  localId: string; // unique client-side ID
  formName: string;
  fields: Record<string, {
    value: string;
    features: FieldFeatures;
    validation: ValidationResult;
  }>;
  encryptedData?: ArrayBuffer; // AES-GCM encrypted
  iv?: ArrayBuffer; // initialization vector
  dataHash: string; // SHA-256 hash of plaintext
  status: 'pending' | 'flagged' | 'synced';
  createdAt: number;
  modifiedAt: number;
  syncedAt?: number;
  version: number;
};

class VibeValid8DB extends Dexie {
  records!: Table<FormRecord, number>;

  constructor() {
    super('VibeValid8DB');
    this.version(1).stores({
      records: '++id, localId, status, createdAt, modifiedAt, syncedAt',
    });
  }
}

export const db = new VibeValid8DB();

/**
 * Encrypt data using Web Crypto API (AES-GCM)
 */
export async function encryptData(
  data: string,
  key: CryptoKey
): Promise<{ encrypted: ArrayBuffer; iv: ArrayBuffer }> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    dataBuffer
  );

  return { encrypted: encrypted as ArrayBuffer, iv: iv.buffer };
}

/**
 * Decrypt data using Web Crypto API
 */
export async function decryptData(
  encrypted: ArrayBuffer,
  iv: ArrayBuffer,
  key: CryptoKey
): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    encrypted
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

/**
 * Generate or retrieve encryption key
 */
export async function getEncryptionKey(): Promise<CryptoKey> {
  const keyName = 'vibevalid8-encryption-key';
  const keyData = localStorage.getItem(keyName);

  if (keyData) {
    // Import existing key
    const keyBuffer = Uint8Array.from(JSON.parse(keyData));
    return await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  } else {
    // Generate new key
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    const exported = await crypto.subtle.exportKey('raw', key);
    localStorage.setItem(keyName, JSON.stringify(Array.from(new Uint8Array(exported))));
    return key;
  }
}

/**
 * Compute SHA-256 hash
 */
export async function computeHash(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Save form record to IndexedDB
 */
export async function saveRecord(
  record: Omit<FormRecord, 'id' | 'createdAt' | 'modifiedAt' | 'version' | 'dataHash' | 'encryptedData' | 'iv'>
): Promise<number> {
  const now = Date.now();
  const key = await getEncryptionKey();

  // Serialize fields to JSON for encryption
  const plaintext = JSON.stringify(record.fields);
  const { encrypted, iv } = await encryptData(plaintext, key);
  const dataHash = await computeHash(plaintext);

  const fullRecord: FormRecord = {
    ...record,
    encryptedData: encrypted,
    iv: iv,
    dataHash,
    createdAt: now,
    modifiedAt: now,
    version: 1,
  };

  return await db.records.add(fullRecord);
}

/**
 * Get all records by status
 */
export async function getRecordsByStatus(
  status: FormRecord['status']
): Promise<FormRecord[]> {
  return await db.records.where('status').equals(status).toArray();
}

/**
 * Get pending records for sync
 */
export async function getPendingRecords(): Promise<FormRecord[]> {
  return await db.records
    .where('status')
    .anyOf(['pending', 'flagged'])
    .toArray();
}

/**
 * Update record status after sync
 */
export async function updateRecordStatus(
  localId: string,
  status: FormRecord['status'],
  syncedAt?: number
): Promise<void> {
  await db.records
    .where('localId')
    .equals(localId)
    .modify({
      status,
      syncedAt: syncedAt || Date.now(),
      modifiedAt: Date.now(),
    });
}

/**
 * Mark record as flagged
 */
export async function flagRecord(localId: string): Promise<void> {
  await db.records
    .where('localId')
    .equals(localId)
    .modify({
      status: 'flagged',
      modifiedAt: Date.now(),
    });
}

/**
 * Accept a flagged record (move to pending for sync)
 */
export async function acceptRecord(localId: string): Promise<void> {
  await db.records
    .where('localId')
    .equals(localId)
    .modify({
      status: 'pending',
      modifiedAt: Date.now(),
    });
}

