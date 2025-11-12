import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuid } from 'uuid';
import { compressBuffer } from './huffmanService';
import { ensureStoragePaths, storagePaths } from '../utils/paths';
import {
  addCompressionRecord,
  getCompressionRecord,
  resolveDownloadFileName,
} from '../storage/compressionStore';

ensureStoragePaths();

export interface CompressionSummary {
  id: string;
  originalName: string;
  mimeType: string;
  downloadUrl: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  originalBitLength: number;
  compressedBitLength: number;
}

export const handleCompression = async (file: Express.Multer.File): Promise<CompressionSummary> => {
  if (!file) {
    throw new Error('A file is required for compression.');
  }

  const { buffer: inputBuffer, originalname, mimetype } = file;
  const { buffer: compressedBuffer, metadata } = compressBuffer(inputBuffer);

  const identifier = uuid();
  const storedFileName = `${identifier}.huff`;
  const storedFilePath = path.join(storagePaths.compressedDir, storedFileName);

  await fs.writeFile(storedFilePath, compressedBuffer);

  addCompressionRecord({
    id: identifier,
    filePath: storedFilePath,
    downloadName: storedFileName,
    originalName: originalname,
    mimeType: mimetype,
    createdAt: new Date(),
    metadata,
  });

  return {
    id: identifier,
    originalName: originalname,
    mimeType: mimetype,
    downloadUrl: `/api/compression/download/${identifier}`,
    originalSize: metadata.originalSize,
    compressedSize: metadata.compressedSize,
    compressionRatio: metadata.compressionRatio,
    originalBitLength: metadata.originalBitLength,
    compressedBitLength: metadata.compressedBitLength,
  };
};

export const resolveDownload = (id: string):
  | { absolutePath: string; downloadName: string; mimeType: string }
  | undefined => {
  const record = getCompressionRecord(id);

  if (!record) {
    return undefined;
  }

  const downloadName = resolveDownloadFileName(record);

  return {
    absolutePath: record.filePath,
    downloadName,
    mimeType: record.mimeType,
  };
};

