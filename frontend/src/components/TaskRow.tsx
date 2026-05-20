import { useNavigate } from 'react-router-dom';
import type { Task } from '../types';
import { DOC_TYPE_LABELS, STATUS_EMOJI } from '../types';
import StatusBadge from './StatusBadge';

interface Props {
  task: Task & { messages?: { id: string }[] };
  onRun: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const STATUS_BAR_COLOR: Record<string, string> = {
  PENDING: 'bg-gray-300',
  RUNNING: 'bg-accent',
  WAITING_APPROVAL: 'bg-yellow-400',
  DONE: 'bg-green-500',
  FAILED: 'bg-red-500',
};

export default function TaskRow({ task, onRun, onEdit, onDelete }: Props) {
  const navigate = useNavigate();

  const formatDate = (d?: string) => {
    if (!d) return '—';
    return new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <tr
      className="hover:bg-gray-50 cursor-pointer"
      onClick={() => navigate(`/tasks/${task.id}`)}
    >
      <td className="pl-4 py-3 w-1">
        <div className={`w-1 h-8 rounded-full ${STATUS_BAR_COLOR[task.status]}`} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={task.status} showEmoji />
      </td>
      <td className="px-4 py-3">
        <span className="font-medium text-gray-900 text-sm">{task.title}</span>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {DOC_TYPE_LABELS[task.docType] || task.docType}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {task.cronExpr ? `🔁 ${task.cronExpr}` : formatDate(task.scheduledAt)}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {task.mode === 'CONFIRM' ? '👀 Confirm' : '⚡ Auto'}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {task.messages?.length ?? 0}
      </td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex gap-1">
          <button
            onClick={() => onRun(task)}
            disabled={!['PENDING', 'FAILED'].includes(task.status)}
            className="px-2 py-1 text-xs bg-accent text-white rounded hover:bg-accent-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            ▶ Запуск
          </button>
          <button
            onClick={() => onEdit(task)}
            className="px-2 py-1 text-xs border border-gray-200 text-gray-600 rounded hover:bg-gray-50 transition-colors"
          >
            ✏
          </button>
          <button
            onClick={() => onDelete(task)}
            className="px-2 py-1 text-xs border border-red-200 text-red-500 rounded hover:bg-red-50 transition-colors"
          >
            🗑
          </button>
        </div>
      </td>
    </tr>
  );
}
