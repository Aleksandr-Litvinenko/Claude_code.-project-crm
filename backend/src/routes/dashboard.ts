import { Router } from 'express';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', async (_req, res) => {
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [projects, upcoming, recent, todayTasks, weekDone, errors] = await Promise.all([
    prisma.project.findMany({
      include: { tasks: { select: { status: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.task.findMany({
      where: { scheduledAt: { gte: now, lte: weekAhead } },
      include: { project: { select: { title: true } } },
      orderBy: { scheduledAt: 'asc' },
      take: 20,
    }),
    prisma.execution.findMany({
      where: { status: 'DONE' },
      include: { task: { include: { project: true } } },
      orderBy: { finishedAt: 'desc' },
      take: 10,
    }),
    prisma.task.count({
      where: {
        scheduledAt: {
          gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
        },
      },
    }),
    prisma.task.count({ where: { status: 'DONE', updatedAt: { gte: weekAgo } } }),
    prisma.execution.count({ where: { status: 'FAILED', startedAt: { gte: weekAgo } } }),
  ]);

  res.json({
    stats: {
      totalProjects: projects.length,
      tasksToday: todayTasks,
      donePastWeek: weekDone,
      errorsPastWeek: errors,
    },
    projects,
    upcoming,
    recent,
  });
});

export default router;
