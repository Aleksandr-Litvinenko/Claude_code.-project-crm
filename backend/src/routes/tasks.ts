import { Router } from 'express';
import prisma from '../lib/prisma';
import { executeTask } from '../services/agent';
import logger from '../lib/logger';

const router = Router();

router.post('/', async (req, res) => {
  const { projectId, title, docType, templateId, scheduledAt, cronExpr, mode } = req.body;
  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      docType,
      templateId,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      cronExpr,
      mode: mode || 'AUTO',
      status: 'PENDING',
    },
  });
  res.status(201).json(task);
});

router.get('/:id', async (req, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      executions: { orderBy: { startedAt: 'desc' } },
      project: true,
    },
  });
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

router.patch('/:id', async (req, res) => {
  const { title, docType, scheduledAt, cronExpr, mode, status, templateId } = req.body;
  const task = await prisma.task.update({
    where: { id: req.params.id },
    data: {
      ...(title !== undefined && { title }),
      ...(docType !== undefined && { docType }),
      ...(scheduledAt !== undefined && { scheduledAt: scheduledAt ? new Date(scheduledAt) : null }),
      ...(cronExpr !== undefined && { cronExpr }),
      ...(mode !== undefined && { mode }),
      ...(status !== undefined && { status }),
      ...(templateId !== undefined && { templateId }),
    },
  });
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

router.post('/:id/run-now', async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (!['PENDING', 'FAILED'].includes(task.status)) {
    return res.status(409).json({ error: `Task is in status ${task.status}` });
  }

  // Atomically claim the task
  const result = await prisma.task.updateMany({
    where: { id: task.id, status: { in: ['PENDING', 'FAILED'] } },
    data: { status: 'RUNNING' },
  });

  if (result.count === 0) {
    return res.status(409).json({ error: 'Task already running or unavailable' });
  }

  // Fire and forget — task is already RUNNING, agent creates execution and does work
  executeTask(task.id).catch((err) => {
    logger.error(`run-now task ${task.id} failed: ${err}`);
  });

  res.status(202).json({ message: 'Task started' });
});

export default router;
