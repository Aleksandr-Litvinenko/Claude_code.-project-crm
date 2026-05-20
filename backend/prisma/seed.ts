import { PrismaClient, DocType, Mode } from '@prisma/client';
import { DOC_TYPE_PROMPTS } from '../src/prompts/templates';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ====== ADMIN USER ======
  const adminPassword = await bcrypt.hash('123456', 10);
  await prisma.user.upsert({
    where: { email: 'admin@admin.admin' },
    create: {
      id: 'user-admin-default',
      email: 'admin@admin.admin',
      name: 'Admin',
      password: adminPassword,
      role: 'ADMIN',
    },
    update: { password: adminPassword, role: 'ADMIN' },
  });

  // Settings
  await prisma.settings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton', tgBotToken: '', tgChatId: '', anthropicKey: '', modeDefault: 'AUTO' },
    update: {},
  });

  // DocTemplates
  for (const [docType, systemPrompt] of Object.entries(DOC_TYPE_PROMPTS)) {
    const nameMap: Record<string, string> = {
      CHARTER: 'Устав проекта',
      TZ: 'Техническое задание',
      KP: 'Коммерческое предложение',
      REPORT: 'Статусный отчёт',
      PROTOCOL: 'Протокол совещания',
      NOTIFICATION: 'Telegram-уведомление',
      COMBINED: 'Документ + анонс',
    };
    await prisma.docTemplate.upsert({
      where: { id: docType.toLowerCase() },
      create: { id: docType.toLowerCase(), name: nameMap[docType] || docType, docType: docType as DocType, systemPrompt },
      update: { name: nameMap[docType] || docType, systemPrompt },
    });
  }

  // ====== PROJECT 1: 1С:Шина для Insitech ======
  const project1 = await prisma.project.upsert({
    where: { id: 'proj-insitech-shina' },
    create: {
      id: 'proj-insitech-shina',
      title: 'Внедрение 1С:Шина для Insitech',
      client: 'ООО Insitech',
      configTypes: ['1С:Шина', '1С:Бухгалтерия предприятия', '1С:УТ', 'Adminка'],
      description:
        'Проект по внедрению шины данных 1С:Шина для синхронизации 11 баз 1С.\n' +
        'Интеграция с внешней системой Adminка через REST API.\n' +
        'Ключевая задача — исключить ручной обмен данными между базами.\n' +
        'Особый риск: нет документации на API Adminки.',
      modeDefault: 'CONFIRM',
    },
    update: {},
  });

  // Task 1.1 — Устав
  const task11 = await prisma.task.upsert({
    where: { id: 'task-insitech-charter' },
    create: {
      id: 'task-insitech-charter',
      projectId: project1.id,
      title: 'Написать Устав проекта',
      docType: 'CHARTER',
      scheduledAt: new Date('2026-06-01T02:00:00.000Z'),
      mode: 'CONFIRM',
      status: 'PENDING',
    },
    update: {},
  });

  const charter_msgs = [
    'Клиент — ООО Insitech, контакт Иванов Сергей Петрович',
    'Бюджет проекта ~400к руб., срок 3 месяца',
    'Акцентировать риск: нет документации на API Adminки',
    'Участники со стороны клиента: Макс (IT) и Юлия (бухгалтерия)',
  ];
  for (const content of charter_msgs) {
    await prisma.taskMessage.create({ data: { taskId: task11.id, content } });
  }

  // Task 1.2 — ТЗ на интеграцию
  const task12 = await prisma.task.upsert({
    where: { id: 'task-insitech-tz' },
    create: {
      id: 'task-insitech-tz',
      projectId: project1.id,
      title: 'ТЗ на интеграцию 1С:Шины с Adminкой',
      docType: 'TZ',
      scheduledAt: new Date('2026-06-05T02:00:00.000Z'),
      mode: 'AUTO',
      status: 'PENDING',
    },
    update: {},
  });

  const tz_msgs = [
    'Направления интеграции: 1С БП → Шина → Adminка и обратно',
    'Adminка — внешняя веб-система на PHP, REST JSON API',
    'Документы для обмена: контрагенты, номенклатура, заказы, счета',
  ];
  for (const content of tz_msgs) {
    await prisma.taskMessage.create({ data: { taskId: task12.id, content } });
  }

  // Task 1.3 — КП
  const task13 = await prisma.task.upsert({
    where: { id: 'task-insitech-kp' },
    create: {
      id: 'task-insitech-kp',
      projectId: project1.id,
      title: 'Коммерческое предложение для Insitech',
      docType: 'KP',
      scheduledAt: new Date('2026-06-10T02:00:00.000Z'),
      mode: 'CONFIRM',
      status: 'PENDING',
    },
    update: {},
  });

  const kp_msgs = [
    'Ставка 3500 руб/час, оплата по актам',
    'Этапы: обследование (20ч), разработка (80ч), тестирование (20ч), обучение (10ч)',
  ];
  for (const content of kp_msgs) {
    await prisma.taskMessage.create({ data: { taskId: task13.id, content } });
  }

  // Task 1.4 — Еженедельный отчёт
  const task14 = await prisma.task.upsert({
    where: { id: 'task-insitech-report' },
    create: {
      id: 'task-insitech-report',
      projectId: project1.id,
      title: 'Еженедельный статусный отчёт',
      docType: 'REPORT',
      cronExpr: '0 8 * * 1',
      scheduledAt: new Date('2026-05-26T08:00:00.000Z'),
      mode: 'AUTO',
      status: 'PENDING',
    },
    update: {},
  });

  await prisma.taskMessage.create({
    data: { taskId: task14.id, content: 'Отчёт для внутреннего использования, отправлять каждый понедельник' },
  });

  // ====== PROJECT 2: Моделирование УТ под ГИИС ДМДК ======
  const project2 = await prisma.project.upsert({
    where: { id: 'proj-ut-dmdк' },
    create: {
      id: 'proj-ut-dmdк',
      title: 'Моделирование УТ под ГИИС ДМДК',
      client: 'Ювелирная компания (конфиденциально)',
      configTypes: ['1С:УТ 11', 'ГИИС ДМДК'],
      description:
        'Этап 2 проекта внедрения. Моделирование бизнес-процессов в 1С:УТ\n' +
        'для передачи данных в ГИИС ДМДК (ювелирные изделия).\n' +
        'Сроки этапа: 12.05.2026 – 26.05.2026',
      modeDefault: 'CONFIRM',
    },
    update: {},
  });

  // Task 2.1 — Протокол моделирования
  const task21 = await prisma.task.upsert({
    where: { id: 'task-dmdk-protocol' },
    create: {
      id: 'task-dmdk-protocol',
      projectId: project2.id,
      title: 'Протокол моделирования — Блок А (Поступление УИН)',
      docType: 'PROTOCOL',
      scheduledAt: new Date('2026-06-15T02:00:00.000Z'),
      mode: 'CONFIRM',
      status: 'PENDING',
    },
    update: {},
  });

  const protocol_msgs = [
    'Сценарий: поступление ювелирных изделий от поставщика с загрузкой УИН из ГИИС',
    'Тестовые позиции: 7 позиций номенклатуры, 2 поставщика',
    'Статус: моделирование прошло успешно, замечаний нет',
  ];
  for (const content of protocol_msgs) {
    await prisma.taskMessage.create({ data: { taskId: task21.id, content } });
  }

  // Task 2.2 — ТЗ по итогам
  const task22 = await prisma.task.upsert({
    where: { id: 'task-dmdk-tz' },
    create: {
      id: 'task-dmdk-tz',
      projectId: project2.id,
      title: 'ТЗ на доработки по итогам моделирования',
      docType: 'TZ',
      scheduledAt: new Date('2026-06-20T02:00:00.000Z'),
      mode: 'CONFIRM',
      status: 'PENDING',
    },
    update: {},
  });

  const tz2_msgs = [
    'Разрыв 1: ТТН с УИН — нет печатной формы (критично)',
    'Разрыв 2: Атрибуты номенклатуры ГИИС не отображаются в РМК (высокий)',
    'Два терминала эквайринга — ЗАКРЫТ, решено использовать Атол + Сбер',
  ];
  for (const content of tz2_msgs) {
    await prisma.taskMessage.create({ data: { taskId: task22.id, content } });
  }

  console.log('✅ Seed completed successfully!');
  console.log(`  Projects: 2`);
  console.log(`  Tasks: 6`);
  console.log(`  Messages: ${charter_msgs.length + tz_msgs.length + kp_msgs.length + 1 + protocol_msgs.length + tz2_msgs.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
