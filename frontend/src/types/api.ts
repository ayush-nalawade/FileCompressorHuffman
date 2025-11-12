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

