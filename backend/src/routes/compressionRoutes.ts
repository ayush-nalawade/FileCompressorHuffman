import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { ApplicationError } from '../middleware/errorHandler';
import { handleCompression, resolveDownload } from '../services/compressionService';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB
  },
});

router.post(
  '/compress',
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.file) {
      next(new ApplicationError('No file provided for compression.', 400));
      return;
    }

    try {
      const summary = await handleCompression(req.file);
      res.status(201).json(summary);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/download/:id',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const id = req.params.id;

    if (!id) {
      next(new ApplicationError('A download identifier is required.', 400));
      return;
    }
    const download = resolveDownload(id);

    if (!download) {
      next(new ApplicationError(`No compressed file found for id ${id}.`, 404));
      return;
    }

    res.download(download.absolutePath, download.downloadName, (error) => {
      if (error) {
        next(error);
      }
    });
  },
);

export default router;

