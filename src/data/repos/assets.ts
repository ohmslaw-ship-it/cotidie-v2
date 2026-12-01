import { db } from '../db';
import type { AssetRecord } from '../types';
import { nowIso } from '../ids';
import { makeId, onFirstWrite } from './helpers';

export const assetsRepo = {
  async createFromBlob(blob: Blob, dims?: { w: number | null; h: number | null }): Promise<AssetRecord> {
    await onFirstWrite();
    const row: AssetRecord = {
      id: makeId(),
      blob,
      mime: blob.type || 'application/octet-stream',
      w: dims?.w ?? null,
      h: dims?.h ?? null,
      createdAt: nowIso(),
    };
    await db.assets.add(row);
    return row;
  },

  async get(id: string): Promise<AssetRecord | undefined> {
    return db.assets.get(id);
  },

  async hardDelete(id: string): Promise<void> {
    await db.assets.delete(id);
  },
};

export function assetObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof blob.arrayBuffer === 'function') {
    try {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (bytes.length) {
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
        return btoa(binary);
      }
    } catch {
      /* fall through */
    }
  }
  if (typeof blob.text === 'function') {
    const text = await blob.text();
    return btoa(text);
  }
  const buffer = await new Response(blob).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
}

export function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}