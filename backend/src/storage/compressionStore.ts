import { promises as fs } from 'fs';
import path from 'path';
import { CompressionMetadata } from '../services/huffmanService';

export interface CompressionRecord {
  id: string;
  filePath: string;
  downloadName: string;
  originalName: string;
  mimeType: string;
  createdAt: Date;
  metadata: CompressionMetadata;
}

const compressionRecords = new Map<string, CompressionRecord>();

export const addCompressionRecord = (record: CompressionRecord): void => {
  compressionRecords.set(record.id, record);
};

export const getCompressionRecord = (id: string): CompressionRecord | undefined => {
  return compressionRecords.get(id);
};

export const removeCompressionRecord = async (id: string): Promise<void> => {
  const record = compressionRecords.get(id);

  if (record) {
    compressionRecords.delete(id);

    try {
      await fs.unlink(record.filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }
};

export const resolveDownloadFileName = (record: CompressionRecord): string => {
  const parsed = path.parse(record.originalName);
  return `${parsed.name}.huff`;
};

export const listActiveRecords = (): CompressionRecord[] => {
  return Array.from(compressionRecords.values());
};

