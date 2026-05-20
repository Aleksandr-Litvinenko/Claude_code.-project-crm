import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DashboardData, TaskStatus } from '../types';
import { getDashboard, runTask } from '../api/client';
import { STATUS_EMOJI, STATUS_LABELS } from '../types';
import ProjectModal from '../components/ProjectModal';
import TaskModal from '../components/TaskModal';

const RU_MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const RU_DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${RU_MONTHS[d.getMonth()]} (${RU_DAYS[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const STATUS_COLOR: Record<TaskStatus, string> = {
  PENDING:          'bg-gray-100 text-gray-600',
  RUNNING:          'bg-blue-100 text-blue-700',
  WAITING_APPROVAL: 'bg-yellow-100 text-yellow-700',
  DONE:             'bg-green-100 text-green-700',
  FAILED:           'bg-red-100 text-red-700',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [addTaskForProject, setAddTaskForProject] = useState<string | null>(null);
  const [runningTask, setRunningTask] = useState<string | null>(null);

  const load = async () => {
    try {
      const d = await getDashboard();
      setData(d);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRun = async (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    setRunningTask(taskId);
    try {
      await runTask(taskId);
      await load();
    } catch (err) {
      console.error(err);
    } finally {
      setRunningTask(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Загрузка...
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">AI Project Executor — управление проектами 1С</p>
        </div>
        <button
          onClick={() => setShowProjectModal(true)}
          className="px-4 py-2 bg-accent text-white rounded-lg text-sm hover:bg-accent-dark transition-colors"
        >
          + Новый проект
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Всего проектов',    value: stats?.totalProjects  ?? 0, icon: '📁' },
          { label: 'Задач сегодня',     value: stats?.tasksToday     ?? 0, icon: '📅' },
          { label: 'Выполнено за неделю', value: stats?.donePastWeek ?? 0, icon: '✅' },
          { label: 'Ошибок за неделю',  value: stats?.errorsPastWeek ?? 0, icon: '❌' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Projects + tasks below each */}
      {data?.projects.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl p-16 text-center text-gray-400">
          <div className="text-5xl mb-3">📁</div>
          <p className="text-base">Нет проектов. Создайте первый!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {data?.projects.map((project) => {
            const total = project.tasks.length;
            const done = project.tasks.filter((t) => t.status === 'DONE').length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            // Sort tasks: RUNNING first, then PENDING, then by scheduledAt
            const sorted = [...project.tasks].sort((a, b) => {
              const order: Record<TaskStatus, number> = {
                RUNNING: 0, WAITING_APPROVAL: 1, PENDING: 2, FAILED: 3, DONE: 4,
              };
              const od = order[a.status] - order[b.status];
              if (od !== 0) return od;
              if (a.scheduledAt && b.scheduledAt)
                return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
              return 0;
            });

            return (
              <div key={project.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                {/* Project header */}
                <div className="px-5 py-4 border-b border-gray-100">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2
                          className="font-semibold text-gray-900 hover:text-accent cursor-pointer transition-colors"
                          onClick={() => navigate(`/projects/${project.id}`)}
                        >
                          {project.title}
                        </h2>
                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                          {project.modeDefault === 'CONFIRM' ? '👀 Confirm' : '⚡ Auto'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{project.client}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="px-3 py-1.5 bg-accent text-white text-xs rounded-lg hover:bg-accent-dark transition-colors"
                      >
                        Открыть
                      </button>
                      <button
                        onClick={() => setAddTaskForProject(project.id)}
                        className="px-3 py-1.5 border border-gray-200 text-gray-600 text-xs rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        + Задача
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3">
                    {project.configTypes.map((cfg) => (
                      <span key={cfg} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-md font-medium">
                        {cfg}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>Прогресс</span>
                      <span>{done}/{total} выполнено</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                {/* Tasks list */}
                {sorted.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-gray-400 text-center">
                    Нет задач — <button className="text-accent hover:underline" onClick={() => setAddTaskForProject(project.id)}>добавить</button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {sorted.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 cursor-pointer group transition-colors"
                        onClick={() => navigate(`/tasks/${task.id}`)}
                      >
                        <span className="text-base shrink-0">{STATUS_EMOJI[task.status]}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                          {task.scheduledAt && (
                            <p className="text-xs text-gray-400 mt-0.5">{fmtDate(task.scheduledAt)}</p>
                          )}
                          {task.cronExpr && !task.scheduledAt && (
                            <p className="text-xs text-gray-400 mt-0.5 font-mono">{task.cronExpr}</p>
                          )}
                        </div>
                        <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[task.status]}`}>
                          {STATUS_LABELS[task.status]}
                        </span>
                        {['PENDING', 'FAILED'].includes(task.status) && (
                          <button
                            onClick={(e) => handleRun(e, task.id)}
                            disabled={runningTask === task.id}
                            className="shrink-0 opacity-0 group-hover:opacity-100 px-2 py-1 text-xs bg-accent text-white rounded-lg hover:bg-accent-dark disabled:opacity-50 transition-all"
                          >
                            {runningTask === task.id ? '...' : '▶'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recent executions */}
      {(data?.recent?.length ?? 0) > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Последние выполнения</h2>
          <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-50">
            {data?.recent.map((exec) => (
              <div
                key={exec.id}
                className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50 cursor-pointer"
                onClick={() => navigate(`/tasks/${exec.task.id}`)}
              >
                <span className="text-base">{STATUS_EMOJI[exec.status as TaskStatus]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{exec.task.title}</p>
                  <p className="text-xs text-gray-400">{exec.task.project.title}</p>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {exec.finishedAt ? new Date(exec.finishedAt).toLocaleString('ru-RU') : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showProjectModal && (
        <ProjectModal
          onClose={() => setShowProjectModal(false)}
          onSave={() => { setShowProjectModal(false); load(); }}
        />
      )}

      {addTaskForProject && (
        <TaskModal
          projectId={addTaskForProject}
          onClose={() => setAddTaskForProject(null)}
          onSave={() => { setAddTaskForProject(null); load(); }}
        />
      )}
    </div>
  );
}
