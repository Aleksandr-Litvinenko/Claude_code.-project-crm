import { useNavigate } from 'react-router-dom';
import type { Task, TaskStatus, Mode, DocType } from '../types';
import { STATUS_EMOJI } from '../types';
import { runTask } from '../api/client';

interface UpcomingTask {
  id: string;
  projectId: string;
  title: string;
  docType: DocType;
  scheduledAt?: string;
  cronExpr?: string;
  mode: Mode;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  project: { title: string };
}

interface Props {
  tasks: UpcomingTask[];
  onRefresh: () => void;
}

function groupByDay(tasks: UpcomingTask[]): Map<string, UpcomingTask[]> {
  const map = new Map<string, UpcomingTask[]>();
  for (const task of tasks) {
    if (!task.scheduledAt) continue;
    const day = new Date(task.scheduledAt).toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    const existing = map.get(day) || [];
    existing.push(task);
    map.set(day, existing);
  }
  return map;
}

export default function UpcomingTasks({ tasks, onRefresh }: Props) {
  const navigate = useNavigate();
  const grouped = groupByDay(tasks);

  const handleRun = async (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    try {
      await runTask(taskId);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        Нет задач на ближайшие 7 дней
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {Array.from(grouped.entries()).map(([day, dayTasks]) => (
        <div key={day}>
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 capitalize">
            {day}
          </div>
          <div className="space-y-1">
            {dayTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer group"
                onClick={() => navigate(`/tasks/${task.id}`)}
              >
                <span className="text-base">{STATUS_EMOJI[task.status]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                  <p className="text-xs text-gray-400 truncate">{task.project.title}</p>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">
                    {task.scheduledAt
                      ? new Date(task.scheduledAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </span>
                  {['PENDING', 'FAILED'].includes(task.status) && (
                    <button
                      onClick={(e) => handleRun(e, task.id)}
                      className="opacity-0 group-hover:opacity-100 px-2 py-0.5 text-xs bg-accent text-white rounded hover:bg-accent-dark transition-all"
                    >
                      ▶
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
