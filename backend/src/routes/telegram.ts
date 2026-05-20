import { Router } from 'express';
import prisma from '../lib/prisma';
import { approveExecution, rejectExecution } from '../services/agent';
import { answerCallbackQuery, sendText } from '../services/telegram';
import logger from '../lib/logger';

const router = Router();

router.post('/webhook', async (req, res) => {
  // Always respond 200 to Telegram immediately
  res.sendStatus(200);

  try {
    const body = req.body;

    if (body.callback_query) {
      const cq = body.callback_query;
      const data: string = cq.data || '';
      const callbackQueryId: string = cq.id;

      if (data.startsWith('approve:')) {
        const executionId = data.split(':')[1];
        await answerCallbackQuery(callbackQueryId, '✅ Подтверждено!');
        await approveExecution(executionId);
        logger.info(`Execution ${executionId} approved via Telegram`);
      } else if (data.startsWith('reject:')) {
        const executionId = data.split(':')[1];
        await answerCallbackQuery(callbackQueryId, '✏️ Задача ждёт правок');
        await rejectExecution(executionId);
        await sendText('Добавьте правки в чат задачи и запустите заново');
        logger.info(`Execution ${executionId} rejected via Telegram`);
      }
    }
  } catch (err) {
    logger.error(`Telegram webhook error: ${err}`);
  }
});

export default router;
