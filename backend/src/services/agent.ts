import Anthropic from '@anthropic-ai/sdk';
import { DocType, Mode, TaskStatus } from '@prisma/client';
import { config } from '../config';
import logger from '../lib/logger';
import prisma from '../lib/prisma';
import { BASE_SYSTEM_PROMPT } from '../prompts/base';
import { DOC_TYPE_PROMPTS } from '../prompts/templates';
import { generateDocx } from './docx';
import * as telegramService from './telegram';

const STATUS_EMOJI: Record<string, string> = {
  PENDING: '⏳',
  RUNNING: '🔄',
  WAITING_APPROVAL: '👀',
  DONE: '✅',
  FAILED: '❌',
};

function buildUserMessage(
  project: {
    title: string;
    client: string;
    configTypes: string[];
    description: string;
    tasks: Array<{
      title: string;
      scheduledAt: Date | null;
      status: string;
    }>;
  },
  task: {
    title: string;
    docType: string;
    scheduledAt: Date | null;
    messages: Array<{ content: string; createdAt: Date }>;
  }
): string {
  const allTasks = project.tasks
    .map((t) => {
      const emoji = STATUS_EMOJI[t.status] || '❓';
      const date = t.scheduledAt
        ? t.scheduledAt.toLocaleDateString('ru-RU')
        : 'не задана';
      return `${emoji} ${t.title} | Дата: ${date} | Статус: ${t.status}`;
    })
    .join('\n');

  const chatMessages =
    task.messages.length > 0
      ? task.messages
          .map((m) => {
            const dt = m.createdAt.toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });
            return `[${dt}] ${m.content}`;
          })
          .join('\n')
      : '(чат пуст — генерируй на основе данных проекта)';

  return `=== КОНТЕКСТ ПРОЕКТА ===
Название проекта: ${project.title}
Клиент: ${project.client}
Конфигурации 1С: ${project.configTypes.join(', ')}
Описание проекта:
${project.description}

=== ВСЕ ЗАДАЧИ ПРОЕКТА ===
${allTasks}

=== ТЕКУЩАЯ ЗАДАЧА ===
Название: ${task.title}
Тип документа: ${task.docType}
Запланирована на: ${task.scheduledAt ? task.scheduledAt.toLocaleString('ru-RU') : 'не задана'}

=== ЧАТ ЗАДАЧИ (дополнительный контекст) ===
${chatMessages}

=== ИНСТРУКЦИЯ ===
Сгенерируй документ прямо сейчас.`;
}

function getSystemPrompt(docType: string): string {
  const templatePrompt = DOC_TYPE_PROMPTS[docType] || '';
  return `${BASE_SYSTEM_PROMPT}\n\n## Текущее задание\n${templatePrompt}`;
}

async function callClaude(
  systemPrompt: string,
  userMessage: string,
  apiKey: string
): Promise<string> {
  const anthropic = new Anthropic({ apiKey });

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8000,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const content = response.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude');
  return content.text;
}

export async function executeTask(taskId: string): Promise<void> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: { include: { tasks: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!task) throw new Error(`Task ${taskId} not found`);

  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
  const apiKey = settings?.anthropicKey || config.anthropicApiKey;

  if (!apiKey) throw new Error('Anthropic API key not configured');

  const execution = await prisma.execution.create({
    data: { taskId, status: 'RUNNING' },
  });

  logger.info(`Starting execution ${execution.id} for task "${task.title}"`);

  try {
    const userMessage = buildUserMessage(
      {
        title: task.project.title,
        client: task.project.client,
        configTypes: task.project.configTypes,
        description: task.project.description,
        tasks: task.project.tasks.map((t) => ({
          title: t.title,
          scheduledAt: t.scheduledAt,
          status: t.status,
        })),
      },
      {
        title: task.title,
        docType: task.docType,
        scheduledAt: task.scheduledAt,
        messages: task.messages.map((m) => ({ content: m.content, createdAt: m.createdAt })),
      }
    );

    const systemPrompt = getSystemPrompt(task.docType);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Agent timeout (600s)')), config.agentTimeoutMs)
    );

    const generatedText = await Promise.race([
      callClaude(systemPrompt, userMessage, apiKey),
      timeoutPromise,
    ]);

    // NOTIFICATION — no DOCX, text only
    if (task.docType === 'NOTIFICATION') {
      const tgMessageId = await telegramService.sendText(generatedText);
      await prisma.execution.update({
        where: { id: execution.id },
        data: { status: 'DONE', finishedAt: new Date(), tgMessageId },
      });
      await prisma.task.update({ where: { id: taskId }, data: { status: 'DONE' } });
      return;
    }

    // COMBINED — parse two blocks
    let docxContent = generatedText;
    let telegramContent: string | null = null;

    if (task.docType === 'COMBINED') {
      const parts = generatedText.split('---TELEGRAM_CONTENT---');
      if (parts.length >= 2) {
        docxContent = parts[0].replace('---DOCX_CONTENT---', '').trim();
        telegramContent = parts[1].trim();
      }
    }

    const filePath = await generateDocx(
      docxContent,
      task.docType,
      task.project.client,
      task.projectId,
      task.id,
      execution.id
    );

    await prisma.execution.update({
      where: { id: execution.id },
      data: { filePath },
    });

    const effectiveMode = task.mode;
    const date = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });

    if (effectiveMode === 'AUTO') {
      const caption = `✅ ${task.title}\nПроект: ${task.project.title}\n${date}`;
      const fullCaption = telegramContent ? `${telegramContent}\n\n${caption}` : caption;
      const tgMessageId = await telegramService.sendDocument(filePath, fullCaption);

      await prisma.execution.update({
        where: { id: execution.id },
        data: { status: 'DONE', finishedAt: new Date(), tgMessageId },
      });
      await prisma.task.update({ where: { id: taskId }, data: { status: 'DONE' } });
    } else {
      // CONFIRM mode
      const previewText = telegramContent || docxContent;
      const tgMessageId = await telegramService.sendConfirmation(
        previewText,
        execution.id,
        task.title
      );

      await prisma.execution.update({
        where: { id: execution.id },
        data: { status: 'WAITING_APPROVAL', tgMessageId },
      });
      await prisma.task.update({
        where: { id: taskId },
        data: { status: 'WAITING_APPROVAL' },
      });
    }

    logger.info(`Execution ${execution.id} completed`);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error(`Execution ${execution.id} failed: ${errorMsg}`);

    await prisma.execution.update({
      where: { id: execution.id },
      data: { status: 'FAILED', finishedAt: new Date(), error: errorMsg },
    });
    await prisma.task.update({ where: { id: taskId }, data: { status: 'FAILED' } });

    await telegramService.sendAlert(task.title, task.project.title, errorMsg);
    throw err;
  }
}

export async function approveExecution(executionId: string): Promise<void> {
  const execution = await prisma.execution.findUnique({
    where: { id: executionId },
    include: { task: { include: { project: true } } },
  });

  if (!execution) throw new Error(`Execution ${executionId} not found`);
  if (!execution.filePath) throw new Error('No file to send');

  const date = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
  const caption = `✅ ${execution.task.title}\nПроект: ${execution.task.project.title}\n${date}`;
  const tgMessageId = await telegramService.sendDocument(execution.filePath, caption);

  await prisma.execution.update({
    where: { id: executionId },
    data: { status: 'DONE', finishedAt: new Date(), tgMessageId },
  });
  await prisma.task.update({ where: { id: execution.taskId }, data: { status: 'DONE' } });
}

export async function rejectExecution(executionId: string): Promise<void> {
  const execution = await prisma.execution.findUnique({ where: { id: executionId } });
  if (!execution) throw new Error(`Execution ${executionId} not found`);

  await prisma.execution.update({
    where: { id: executionId },
    data: { status: 'FAILED', finishedAt: new Date(), error: 'Отклонено пользователем' },
  });
  await prisma.task.update({ where: { id: execution.taskId }, data: { status: 'PENDING' } });
}
