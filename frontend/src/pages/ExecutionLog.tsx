import { useState, useEffect } from 'react';
import type { Execution, Project } from '../types';
import { getExecutions, getProjects, getFileUrl } from '../api/client';
import StatusBadge from '../components/StatusBadge';

type FullExecution = Execution & { task: { title: string; project: Project } };

export default function ExecutionLog() {
  const [executions, setExecutions] = useState<FullExecution[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [execs, projs] = await Promise.all([
        getExecutions({ projectId: filterProject || undefined, status: filterStatus || undefined, limit: 200 }),
        getProjects(),
      ]);
      setExecutions(execs as FullExecution[]);
      setProjects(projs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filterProject, filterStatus]);

  const filtered = executions.filter((e) =>
    search ? e.task.title.toLowerCase().includes(search.toLowerCase()) : true
  );

  const formatDuration = (exec: Execution): string => {
    if (!exec.finishedAt) return '—';
    const ms = new Date(exec.finishedAt).getTime() - new Date(exec.startedAt).getTime();
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}с`;
    return `${Math.floor(s / 60)}м ${s % 60}с`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Лог выполнений</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="Поиск по задаче..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
        />
        <select
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
        >
          <option value="">Все проекты</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
        >
          <option value="">Все статусы</option>
          <option value="RUNNING">Выполняется</option>
          <option value="WAITING_APPROVAL">На подтверждении</option>
          <option value="DONE">Выполнено</option>
          <option value="FAILED">Ошибка</option>
        </select>
        <button onClick={load} className="px-3 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">
          Обновить
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400">Загрузка...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">Нет выполнений</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Дата запуска</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Задача</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Проект</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Статус</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Время</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Файл</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ошибка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((exec) => (
                  <tr key={exec.id} className={exec.status === 'FAILED' ? 'bg-red-50' : ''}>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(exec.startedAt).toLocaleString('ru-RU')}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px] truncate">
                      {exec.task.title}
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-[160px] truncate">
                      {exec.task.project.title}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={exec.status} showEmoji />
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {formatDuration(exec)}
                    </td>
                    <td className="px-4 py-3">
                      {exec.status === 'DONE' && exec.filePath ? (
                        <a
                          href={getFileUrl(exec.id)}
                          download
                          className="text-xs text-accent hover:underline"
                        >
                          ⬇ Скачать
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-red-500 text-xs max-w-[200px] truncate" title={exec.error || ''}>
                      {exec.error || ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
