import { Router } from 'express';
import prisma from '../lib/prisma';
import { approveExecution } from '../services/agent';

const router = Router();

router.get('/', async (req, res) => {
  const { projectId, status, limit } = req.query;

  const executions = await prisma.execution.findMany({
    where: {
      ...(projectId && { task: { projectId: String(projectId) } }),
      ...(status && { status: String(status) as any }),
    },
    include: { task: { include: { project: true } } },
    orderBy: { startedAt: 'desc' },
    take: limit ? parseInt(String(limit)) : 100,
  });

  res.json(executions);
});

router.get('/:id', async (req, res) => {
  const execution = await prisma.execution.findUnique({
    where: { id: req.params.id },
    include: { task: { include: { project: true } } },
  });
  if (!execution) return res.status(404).json({ error: 'Execution not found' });
  res.json(execution);
});

router.post('/:id/approve', async (req, res) => {
  await approveExecution(req.params.id);
  res.json({ message: 'Approved' });
});

export default router;
