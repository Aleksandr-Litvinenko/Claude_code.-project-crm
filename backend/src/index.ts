import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import logger from './lib/logger';
import { loadBotFromSettings } from './services/telegram';
import { startScheduler } from './services/scheduler';

import projectsRouter from './routes/projects';
import tasksRouter from './routes/tasks';
import messagesRouter from './routes/messages';
import executionsRouter from './routes/executions';
import filesRouter from './routes/files';
import settingsRouter from './routes/settings';
import telegramRouter from './routes/telegram';
import dashboardRouter from './routes/dashboard';
import authRouter from './routes/auth';
import usersRouter from './routes/users';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Auth
app.use('/api/auth', authRouter);

// Users (admin)
app.use('/api/users', usersRouter);

// Dashboard
app.use('/api/dashboard', dashboardRouter);

// Projects
app.use('/api/projects', projectsRouter);

// Tasks
app.use('/api/tasks', tasksRouter);

// Task messages
app.use('/api/tasks/:taskId/messages', messagesRouter);

// Executions
app.use('/api/executions', executionsRouter);

// File download
app.use('/api/files', filesRouter);

// Settings
app.use('/api/settings', settingsRouter);

// Telegram webhook
app.use('/api/tg', telegramRouter);

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function main() {
  await loadBotFromSettings();
  startScheduler();

  app.listen(config.port, () => {
    logger.info(`Server running on port ${config.port}`);
  });
}

main().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
