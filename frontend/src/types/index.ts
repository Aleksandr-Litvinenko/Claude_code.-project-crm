export type Mode = 'AUTO' | 'CONFIRM';

export type UserRole = 'ADMIN' | 'EXECUTOR' | 'CO_EXECUTOR' | 'OBSERVER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: '👑 Администратор',
  EXECUTOR: '⚙️ Исполнитель',
  CO_EXECUTOR: '🤝 Соисполнитель',
  OBSERVER: '👁️ Наблюдатель',
};
export type DocType = 'CHARTER' | 'TZ' | 'KP' | 'REPORT' | 'PROTOCOL' | 'NOTIFICATION' | 'COMBINED';
export type TaskStatus = 'PENDING' | 'RUNNING' | 'WAITING_APPROVAL' | 'DONE' | 'FAILED';
export type ExecutionStatus = 'RUNNING' | 'WAITING_APPROVAL' | 'DONE' | 'FAILED';

export interface Project {
  id: string;
  title: string;
  client: string;
  configTypes: string[];
  description: string;
  modeDefault: Mode;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
}

export interface Task {
  id: string;
  projectId: string;
  project?: Project;
  title: string;
  docType: DocType;
  templateId?: string;
  scheduledAt?: string;
  cronExpr?: string;
  mode: Mode;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  messages?: TaskMessage[];
  executions?: Execution[];
}

export interface TaskMessage {
  id: string;
  taskId: string;
  content: string;
  createdAt: string;
}

export interface Execution {
  id: string;
  taskId: string;
  task?: Task;
  startedAt: string;
  finishedAt?: string;
  status: ExecutionStatus;
  filePath?: string;
  tgMessageId?: number;
  error?: string;
  retryCount: number;
  nextRetryAt?: string;
}

export interface Settings {
  id: string;
  tgBotToken: string;
  tgChatId: string;
  anthropicKey: string;
  modeDefault: Mode;
}

export interface DashboardData {
  stats: {
    totalProjects: number;
    tasksToday: number;
    donePastWeek: number;
    errorsPastWeek: number;
  };
  projects: (Project & { tasks: Task[] })[];
  upcoming: (Omit<Task, 'project'> & { project: { title: string } })[];
  recent: (Execution & { task: Task & { project: Project } })[];
}

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  CHARTER: 'Устав',
  TZ: 'Тех. задание',
  KP: 'Ком. предложение',
  REPORT: 'Отчёт',
  PROTOCOL: 'Протокол',
  NOTIFICATION: 'Уведомление',
  COMBINED: 'Документ + анонс',
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'Ожидает',
  RUNNING: 'Выполняется',
  WAITING_APPROVAL: 'Ожидает подтверждения',
  DONE: 'Выполнено',
  FAILED: 'Ошибка',
};

export const STATUS_EMOJI: Record<TaskStatus, string> = {
  PENDING: '⏳',
  RUNNING: '🔄',
  WAITING_APPROVAL: '👀',
  DONE: '✅',
  FAILED: '❌',
};
