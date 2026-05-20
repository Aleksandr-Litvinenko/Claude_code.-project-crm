import TelegramBot from 'node-telegram-bot-api';
import * as fs from 'fs';
import { config } from '../config';
import logger from '../lib/logger';
import prisma from '../lib/prisma';

let bot: TelegramBot | null = null;

export function getBot(): TelegramBot | null {
  return bot;
}

export function initBot(token: string): TelegramBot {
  if (bot) {
    try { bot.stopPolling(); } catch {}
  }
  bot = new TelegramBot(token, { polling: false });
  logger.info('Telegram bot initialized');
  return bot;
}

export async function loadBotFromSettings(): Promise<void> {
  try {
    const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
    if (settings?.tgBotToken && settings.tgBotToken.length > 10) {
      initBot(settings.tgBotToken);
    }
  } catch (err) {
    logger.warn('Could not load Telegram bot from settings: ' + err);
  }
}

export async function getChatId(): Promise<string> {
  const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } });
  return settings?.tgChatId || config.tgChatId;
}

export async function sendDocument(
  filePath: string,
  caption: string
): Promise<number | undefined> {
  const currentBot = getBot();
  if (!currentBot) {
    logger.warn('Telegram bot not initialized, skipping sendDocument');
    return undefined;
  }
  const chatId = await getChatId();
  if (!chatId) {
    logger.warn('No Telegram chat ID configured');
    return undefined;
  }

  const fileStream = fs.createReadStream(filePath);
  const msg = await currentBot.sendDocument(chatId, fileStream, {
    caption,
    parse_mode: 'HTML',
  });
  return msg.message_id;
}

export async function sendConfirmation(
  previewText: string,
  executionId: string,
  taskTitle: string
): Promise<number | undefined> {
  const currentBot = getBot();
  if (!currentBot) {
    logger.warn('Telegram bot not initialized, skipping sendConfirmation');
    return undefined;
  }
  const chatId = await getChatId();
  if (!chatId) return undefined;

  const text = `👀 *Требуется подтверждение*\n\n📋 *${taskTitle}*\n\n${previewText.slice(0, 500)}${previewText.length > 500 ? '...' : ''}`;

  const msg = await currentBot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Подтвердить', callback_data: `approve:${executionId}` },
          { text: '✏️ Правки', callback_data: `reject:${executionId}` },
        ],
      ],
    },
  });
  return msg.message_id;
}

export async function sendAlert(
  taskTitle: string,
  projectTitle: string,
  error: string
): Promise<void> {
  const currentBot = getBot();
  if (!currentBot) return;
  const chatId = await getChatId();
  if (!chatId) return;

  const timestamp = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
  await currentBot.sendMessage(
    chatId,
    `❌ Ошибка выполнения задачи\nЗадача: ${taskTitle}\nПроект: ${projectTitle}\nОшибка: ${error}\nВремя: ${timestamp}`
  );
}

export async function sendText(text: string): Promise<number | undefined> {
  const currentBot = getBot();
  if (!currentBot) return undefined;
  const chatId = await getChatId();
  if (!chatId) return undefined;

  const msg = await currentBot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
  return msg.message_id;
}

export async function answerCallbackQuery(callbackQueryId: string, text?: string): Promise<void> {
  const currentBot = getBot();
  if (!currentBot) return;
  await currentBot.answerCallbackQuery(callbackQueryId, { text });
}
