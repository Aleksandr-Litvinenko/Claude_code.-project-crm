import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import prisma from '../lib/prisma';

const router = Router();

router.get('/:executionId', async (req, res) => {
  const execution = await prisma.execution.findUnique({
    where: { id: req.params.executionId },
    include: { task: { include: { project: true } } },
  });

  if (!execution) return res.status(404).json({ error: 'Execution not found' });
  if (!execution.filePath) return res.status(404).json({ error: 'No file for this execution' });
  if (!fs.existsSync(execution.filePath)) {
    return res.status(404).json({ error: 'File not found on disk' });
  }

  const docTypeMap: Record<string, string> = {
    CHARTER: 'Ustav',
    TZ: 'TZ',
    KP: 'KP',
    REPORT: 'Otchet',
    PROTOCOL: 'Protokol',
    NOTIFICATION: 'Uvedomlenie',
    COMBINED: 'Dokument',
  };

  const prefix = docTypeMap[execution.task.docType] || execution.task.docType;
  const cleanClient = execution.task.project.client.replace(/[^\wЀ-ӿ]/g, '_').slice(0, 30);
  const dateStr = execution.startedAt.toISOString().slice(0, 10).replace(/-/g, '');
  const fileName = `${prefix}_${cleanClient}_${dateStr}.docx`;

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);

  fs.createReadStream(execution.filePath).pipe(res);
});

export default router;
