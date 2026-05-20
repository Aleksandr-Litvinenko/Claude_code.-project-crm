import { Router } from 'express';
import prisma from '../lib/prisma';
import { initBot } from '../services/telegram';
import Anthropic from '@anthropic-ai/sdk';
import TelegramBot from 'node-telegram-bot-api';

const router = Router();

function maskToken(value: string): string {
  if (!value || value.length < 8) return '****';
  return '****' + value.slice(-4);
}

function isMasked(value: string): boolean {
  return value.startsWith('****');
}

router.get('/', async (_req, res) => {
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
  if (!settings) {
    return res.json({ id: 'singleton', tgBotToken: '', tgChatId: '', anthropicKey: '', modeDefault: 'AUTO' });
  }

  res.json({
    id: settings.id,
    tgBotToken: maskToken(settings.tgBotToken),
    tgChatId: settings.tgChatId,
    anthropicKey: maskToken(settings.anthropicKey),
    modeDefault: settings.modeDefault,
  });
});

router.patch('/', async (req, res) => {
  const { tgBotToken, tgChatId, anthropicKey, modeDefault } = req.body;

  const current = await prisma.settings.findUnique({ where: { id: 'singleton' } });

  const data: Record<string, any> = {};
  if (modeDefault) data.modeDefault = modeDefault;
  if (tgChatId !== undefined) data.tgChatId = tgChatId;

  if (tgBotToken && !isMasked(tgBotToken)) {
    data.tgBotToken = tgBotToken;
    initBot(tgBotToken);
  }
  if (anthropicKey && !isMasked(anthropicKey)) {
    data.anthropicKey = anthropicKey;
  }

  const settings = await prisma.settings.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      tgBotToken: data.tgBotToken || '',
      tgChatId: data.tgChatId || '',
      anthropicKey: data.anthropicKey || '',
      modeDefault: data.modeDefault || 'AUTO',
    },
    update: data,
  });

  res.json({
    id: settings.id,
    tgBotToken: maskToken(settings.tgBotToken),
    tgChatId: settings.tgChatId,
    anthropicKey: maskToken(settings.anthropicKey),
    modeDefault: settings.modeDefault,
  });
});

router.post('/test-telegram', async (_req, res) => {
  try {
    const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
    if (!settings?.tgBotToken) return res.status(400).json({ error: 'Token not configured' });
    const testBot = new TelegramBot(settings.tgBotToken, { polling: false });
    const me = await testBot.getMe();
    res.json({ ok: true, botName: me.username });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

router.post('/test-anthropic', async (_req, res) => {
  try {
    const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
    const key = settings?.anthropicKey;
    if (!key) return res.status(400).json({ error: 'API key not configured' });
    const anthropic = new Anthropic({ apiKey: key });
    await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 10,
      messages: [{ role: 'user', content: 'ping' }],
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: String(err) });
  }
});

export default router;
