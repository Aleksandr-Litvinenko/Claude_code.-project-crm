import { Router } from 'express';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', async (_req, res) => {
  const projects = await prisma.project.findMany({
    include: { tasks: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(projects);
});

router.post('/', async (req, res) => {
  const { title, client, configTypes, description, modeDefault } = req.body;
  const project = await prisma.project.create({
    data: { title, client, configTypes: configTypes || [], description: description || '', modeDefault: modeDefault || 'AUTO' },
  });
  res.status(201).json(project);
});

router.get('/:id/tasks', async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { projectId: req.params.id },
    include: { messages: true, executions: { orderBy: { startedAt: 'desc' }, take: 1 } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(tasks);
});

router.get('/:id', async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { tasks: { include: { messages: true, executions: { orderBy: { startedAt: 'desc' }, take: 5 } }, orderBy: { createdAt: 'asc' } } },
  });
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
});

router.patch('/:id', async (req, res) => {
  const { title, client, configTypes, description, modeDefault } = req.body;
  const project = await prisma.project.update({
    where: { id: req.params.id },
    data: {
      ...(title !== undefined && { title }),
      ...(client !== undefined && { client }),
      ...(configTypes !== undefined && { configTypes }),
      ...(description !== undefined && { description }),
      ...(modeDefault !== undefined && { modeDefault }),
    },
  });
  res.json(project);
});

router.delete('/:id', async (req, res) => {
  await prisma.project.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
