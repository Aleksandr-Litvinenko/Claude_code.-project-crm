export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  databaseUrl: process.env.DATABASE_URL || '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  tgBotToken: process.env.TG_BOT_TOKEN || '',
  tgChatId: process.env.TG_CHAT_ID || '',
  filesDir: process.env.FILES_DIR || './files',
  nodeEnv: process.env.NODE_ENV || 'development',
  maxConcurrentTasks: 5,
  agentTimeoutMs: 600_000,
  retryIntervalMs: 15 * 60 * 1000,
  maxRetries: 3,
};
