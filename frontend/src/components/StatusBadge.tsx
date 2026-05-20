import type { TaskStatus, ExecutionStatus } from '../types';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-600',
  RUNNING: 'bg-blue-100 text-blue-700',
  WAITING_APPROVAL: 'bg-yellow-100 text-yellow-700',
  DONE: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Ожидает',
  RUNNING: 'Выполняется',
  WAITING_APPROVAL: 'На подтверждении',
  DONE: 'Выполнено',
  FAILED: 'Ошибка',
};

const STATUS_EMOJI: Record<string, string> = {
  PENDING: '⏳',
  RUNNING: '🔄',
  WAITING_APPROVAL: '👀',
  DONE: '✅',
  FAILED: '❌',
};

interface Props {
  status: TaskStatus | ExecutionStatus;
  showEmoji?: boolean;
}

export default function StatusBadge({ status, showEmoji = false }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status] || 'bg-gray-100 text-gray-500'}`}>
      {showEmoji && <span>{STATUS_EMOJI[status]}</span>}
      {STATUS_LABELS[status] || status}
    </span>
  );
}
