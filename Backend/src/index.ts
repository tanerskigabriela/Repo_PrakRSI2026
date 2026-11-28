
import dotenv from 'dotenv';
dotenv.config();

import { pathToFileURL } from 'node:url';
import express, { type Application } from 'express';
import cors from 'cors';
import { sql } from 'drizzle-orm';
import swaggerUi from 'swagger-ui-express';

import { getDb } from './db/index.ts';
import { getJwtSecret } from './services/tokenService.ts';

import { authRouter } from './routes/authRouter.ts';
import { stallRouter } from './routes/stallRouter.ts';
import { adminRouter } from './routes/adminRouter.ts';
import { userRouter } from './routes/userRouter.ts';
import { menuItemRouter } from './routes/menuItemRouter.ts';
import { reviewRouter } from './routes/reviewRouter.ts';
import { likeRouter } from './routes/likeRouter.ts';
import { flagRouter } from './routes/flagRouter.ts';
import { auditLogRouter } from './routes/auditLogRouter.ts';

import { notFoundHandler } from './middlewares/notFound.ts';
import { errorHandler } from './middlewares/errorHandler.ts';

import { openApiDocument } from './docs/openapi.ts';

export const app: Application = express();

export function startServer(port = Number(process.env.PORT ?? 3000)) {
  getJwtSecret();

  app.use(
    cors({
      origin: 'http://localhost:5173',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  app.use(express.json());

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.get('/health', async (_req, res, next) => {
    try {
      const db = await getDb();
      await db.execute(sql`SELECT 1 AS ok`);

      res.status(200).json({
        status: 'success',
        message: 'Server dan database terhubung',
      });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/stalls', stallRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/menu-items', menuItemRouter);
  app.use('/api/v1/reviews', reviewRouter);
  app.use('/api/v1/likes', likeRouter);
  app.use('/api/v1/flags', flagRouter);
  app.use('/api/v1/audit-logs', auditLogRouter);

  // Alias tanpa prefix v1 agar kompatibel dengan kontrak endpoint Tugas 5 (/api/audit-logs)
  app.use('/api/auth', authRouter);
  app.use('/api/audit-logs', auditLogRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });
}

const isDirectExecution = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectExecution) {
  startServer();
}
