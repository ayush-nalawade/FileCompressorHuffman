import path from 'path';
import fs from 'fs';

const projectRoot = path.resolve(__dirname, '..', '..');
const uploadsRoot = path.join(projectRoot, 'uploads');
const compressedDir = path.join(uploadsRoot, 'compressed');

export const storagePaths = {
  projectRoot,
  uploadsRoot,
  compressedDir,
};

export const ensureStoragePaths = (): void => {
  [uploadsRoot, compressedDir].forEach((dirPath) => {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
};

