import { useNavigate } from 'react-router-dom';
import type { Project, Task } from '../types';

interface Props {
  project: Project & { tasks: Task[] };
  onAddTask: (projectId: string) => void;
}

export default function ProjectCard({ project, onAddTask }: Props) {
  const navigate = useNavigate();
  const total = project.tasks.length;
  const done = project.tasks.filter((t) => t.status === 'DONE').length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{project.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{project.client}</p>
        </div>
        <span className="ml-2 text-xs text-gray-400 whitespace-nowrap">
          {project.modeDefault === 'CONFIRM' ? '👀 Confirm' : '⚡ Auto'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1 mb-4">
        {project.configTypes.map((cfg) => (
          <span key={cfg} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-md font-medium">
            {cfg}
          </span>
        ))}
      </div>

      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Прогресс задач</span>
          <span>{done}/{total} выполнено</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => navigate(`/projects/${project.id}`)}
          className="flex-1 py-1.5 px-3 bg-accent text-white text-sm rounded-lg hover:bg-accent-dark transition-colors"
        >
          Открыть
        </button>
        <button
          onClick={() => onAddTask(project.id)}
          className="py-1.5 px-3 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 transition-colors"
        >
          + Задача
        </button>
      </div>
    </div>
  );
}
