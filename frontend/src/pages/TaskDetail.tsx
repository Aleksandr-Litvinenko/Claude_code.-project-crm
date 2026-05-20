import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Task, TaskMessage, Execution, Project } from '../types';
import { DOC_TYPE_LABELS } from '../types';
import { getTask, runTask, approveExecution, getFileUrl } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import TaskChat from '../components/TaskChat';
import TaskModal from '../components/TaskModal';

type FullTask = Task & { messages: TaskMessage[]; executions: Execution[]; project: Project };

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<FullTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const load = async () => {
    if (!id) return;
    try {
      const t = await getTask(id);
      setTask(t as FullTask);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  // Poll if running
  useEffect(() => {
    if (!task) return;
    if (task.status === 'RUNNING') {
      const timer = setTimeout(() => load(), 3000);
      return () => clearTimeout(timer);
    }
  }, [task]);

  const handleRun = async () => {
    if (!task) return;
    setRunning(true);
    try {
      await runTask(task.id);
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Ошибка запуска');
    } finally {
      setRunning(false);
    }
  };

  const handleApprove = async (execId: string) => {
    await approveExecution(execId);
    load();
  };

  const formatDuration = (exec: Execution): string => {
    if (!exec.finishedAt) return '—';
    const ms = new Date(exec.finishedAt).getTime() - new Date(exec.startedAt).getTime();
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}с`;
    return `${Math.floor(s / 60)}м ${s % 60}с`;
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Загрузка...</div>;
  if (!task) return <div className="p-6 text-red-500">Задача не найдена</div>;

  const canRun = ['PENDING', 'FAILED'].includes(task.status);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <button onClick={() => navigate('/')} className="hover:text-accent">Dashboard</button>
        <span>/</span>
        <button onClick={() => navigate(`/projects/${task.projectId}`)} className="hover:text-accent">
          {task.project.title}
        </button>
        <span>/</span>
        <span className="text-gray-700 truncate">{task.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left panel — 60% */}
        <div className="lg:col-span-3 space-y-5">
          {/* Task info card */}
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-xl font-bold text-gray-900 flex-1">{task.title}</h1>
              <button onClick={() => setShowEdit(true)} className="ml-2 text-gray-400 hover:text-gray-600 text-sm">✏</button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <p className="text-xs text-gray-400 mb-1">Статус</p>
                <StatusBadge status={task.status} showEmoji />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Тип документа</p>
                <p className="text-sm font-medium text-gray-700">{DOC_TYPE_LABELS[task.docType]}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Запланирована</p>
                <p className="text-sm text-gray-700">
                  {task.cronExpr
                    ? `🔁 ${task.cronExpr}`
                    : task.scheduledAt
                    ? new Date(task.scheduledAt).toLocaleString('ru-RU')
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Режим</p>
                <p className="text-sm text-gray-700">{task.mode === 'CONFIRM' ? '👀 С подтверждением' : '⚡ Авто'}</p>
              </div>
            </div>

            <button
              onClick={handleRun}
              disabled={!canRun || running}
              className="w-full py-2.5 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {running ? '⏳ Запускаю...' : task.status === 'RUNNING' ? '🔄 Выполняется...' : '▶ Запустить сейчас'}
            </button>
          </div>

          {/* Executions */}
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="font-semibold text-gray-800 mb-4">История выполнений</h2>
            {task.executions.length === 0 ? (
              <p className="text-sm text-gray-400">Нет выполнений</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-400">
                      <th className="pb-2 pr-4">Дата</th>
                      <th className="pb-2 pr-4">Статус</th>
                      <th className="pb-2 pr-4">Время</th>
                      <th className="pb-2">Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {task.executions.map((exec) => (
                      <tr key={exec.id} className={exec.status === 'FAILED' ? 'bg-red-50' : ''}>
                        <td className="py-2 pr-4 text-gray-600 whitespace-nowrap">
                          {new Date(exec.startedAt).toLocaleString('ru-RU')}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={exec.status} showEmoji />
                        </td>
                        <td className="py-2 pr-4 text-gray-500 whitespace-nowrap">{formatDuration(exec)}</td>
                        <td className="py-2">
                          <div className="flex gap-1">
                            {exec.status === 'DONE' && exec.filePath && (
                              <a
                                href={getFileUrl(exec.id)}
                                download
                                className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                              >
                                ⬇ DOCX
                              </a>
                            )}
                            {exec.status === 'WAITING_APPROVAL' && (
                              <button
                                onClick={() => handleApprove(exec.id)}
                                className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
                              >
                                ✅ Подтвердить
                              </button>
                            )}
                            {exec.error && (
                              <span className="text-xs text-red-500 truncate max-w-[200px]" title={exec.error}>
                                {exec.error.slice(0, 50)}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right panel — 40% chat */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl h-full min-h-[500px] flex flex-col overflow-hidden">
            <TaskChat taskId={task.id} messages={task.messages} onUpdate={load} />
          </div>
        </div>
      </div>

      {showEdit && (
        <TaskModal task={task} onClose={() => setShowEdit(false)} onSave={() => { setShowEdit(false); load(); }} />
      )}
    </div>
  );
}
