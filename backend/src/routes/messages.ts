import { Router, Request } from 'express';
import prisma from '../lib/prisma';

interface TaskParams {
  taskId: string;
  msgId?: string;
}

const router = Router({ mergeParams: true });

router.get('/', async (req: Request<TaskParams>, res) => {
  const { taskId } = req.params;
  const messages = await prisma.taskMessage.findMany({
    where: { taskId },
    orderBy: { createdAt: 'asc' },
  });
  res.json(messages);
});

router.post('/', async (req: Request<TaskParams>, res) => {
  const { taskId } = req.params;
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'content is required' });

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const message = await prisma.taskMessage.create({
    data: { taskId, content: content.trim() },
  });
  res.status(201).json(message);
});

router.delete('/:msgId', async (req: Request<TaskParams>, res) => {
  await prisma.taskMessage.delete({ where: { id: req.params.msgId } });
  res.status(204).send();
});

export default router;
