import cron from 'node-cron';
import { parseExpression } from 'cron-parser';
import logger from '../lib/logger';
import prisma from '../lib/prisma';
import { executeTask } from './agent';
import { config } from '../config';

let runningCount = 0;

async function processScheduledTasks(): Promise<void> {
  if (runningCount >= config.maxConcurrentTasks) return;

  const now = new Date();

  const pendingTasks = await prisma.task.findMany({
    where: {
      status: 'PENDING',
      scheduledAt: { lte: now },
    },
    take: config.maxConcurrentTasks - runningCount,
  });

  for (const task of pendingTasks) {
    if (runningCount >= config.maxConcurrentTasks) break;

    // Atomic update — guard against duplicate workers
    const result = await prisma.task.updateMany({
      where: { id: task.id, status: 'PENDING' },
      data: { status: 'RUNNING' },
    });

    if (result.count === 0) continue; // Already taken

    runningCount++;
    logger.info(`Scheduler: starting task "${task.title}" (${task.id})`);

    executeTask(task.id)
      .then(async () => {
        // For recurring tasks, reset and compute next run
        if (task.cronExpr) {
          try {
            const interval = parseExpression(task.cronExpr);
            const nextDate = interval.next().toDate();
            await prisma.task.update({
              where: { id: task.id },
              data: { status: 'PENDING', scheduledAt: nextDate },
            });
            logger.info(`Recurring task "${task.title}" next run: ${nextDate.toISOString()}`);
          } catch (e) {
            logger.error(`Failed to parse cronExpr for task ${task.id}: ${e}`);
          }
        }
      })
      .catch(async (err) => {
        logger.error(`Task ${task.id} failed: ${err}`);
        // Retry logic handled in agent.ts; scheduler just decrements counter
      })
      .finally(() => {
        runningCount--;
      });
  }
}

async function processRetryTasks(): Promise<void> {
  const now = new Date();

  const executions = await prisma.execution.findMany({
    where: {
      status: 'FAILED',
      retryCount: { lt: config.maxRetries },
      nextRetryAt: { lte: now },
    },
    include: { task: true },
  });

  for (const execution of executions) {
    if (runningCount >= config.maxConcurrentTasks) break;

    // Mark task as running
    const result = await prisma.task.updateMany({
      where: { id: execution.taskId, status: { in: ['FAILED', 'PENDING'] } },
      data: { status: 'RUNNING' },
    });

    if (result.count === 0) continue;

    await prisma.execution.update({
      where: { id: execution.id },
      data: { retryCount: execution.retryCount + 1, nextRetryAt: null },
    });

    runningCount++;
    logger.info(`Retrying task "${execution.task.title}" (attempt ${execution.retryCount + 1})`);

    executeTask(execution.taskId)
      .catch((err) => {
        logger.error(`Retry of task ${execution.taskId} failed: ${err}`);
        const nextRetry = new Date(Date.now() + config.retryIntervalMs);
        prisma.execution
          .update({
            where: { id: execution.id },
            data: { nextRetryAt: nextRetry },
          })
          .catch(() => {});
      })
      .finally(() => {
        runningCount--;
      });
  }
}

export function startScheduler(): void {
  cron.schedule('* * * * *', async () => {
    try {
      await processScheduledTasks();
      await processRetryTasks();
    } catch (err) {
      logger.error(`Scheduler tick error: ${err}`);
    }
  });

  logger.info('Task scheduler started (checking every minute)');
}
