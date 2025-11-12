import express from 'express';
import cors from 'cors';
import compressionRouter from './routes/compressionRoutes';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/compression', compressionRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

