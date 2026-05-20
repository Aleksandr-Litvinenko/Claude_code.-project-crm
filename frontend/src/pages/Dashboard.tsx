import { useState, useEffect } from 'react';
import type { DashboardData } from '../types';
import { getDashboard } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import ProjectModal from '../components/ProjectModal';
import TaskModal from '../components/TaskModal';
import TwoWeekCalendar from '../components/TwoWeekCalendar';

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [addTaskForProject, setAddTaskForProject] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Загрузка...
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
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
          { label: 'Всего проектов', value: stats?.totalProjects ?? 0, icon: '📁' },
          { label: 'Задач сегодня', value: stats?.tasksToday ?? 0, icon: '📅' },
          { label: 'Выполнено за неделю', value: stats?.donePastWeek ?? 0, icon: '✅' },
          { label: 'Ошибок за неделю', value: stats?.errorsPastWeek ?? 0, icon: '❌' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projects — 2/3 */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Проекты</h2>
          {data?.projects.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-200 rounded-xl p-12 text-center text-gray-400">
              <div className="text-4xl mb-3">📁</div>
              <p>Нет проектов. Создайте первый!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data?.projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onAddTask={(pid) => setAddTaskForProject(pid)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Calendar + recent — 1/3 */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📅 Расписание на 2 недели</h2>
          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <TwoWeekCalendar projects={data?.projects || []} />
          </div>

          {(data?.recent?.length ?? 0) > 0 && (
            <>
              <h2 className="text-lg font-semibold text-gray-800 mb-4 mt-6">Последние выполнения</h2>
              <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-50">
                {data?.recent.map((exec) => (
                  <div key={exec.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800 truncate">{exec.task.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{exec.task.project.title}</p>
                    <p className="text-xs text-gray-400">
                      {exec.finishedAt ? new Date(exec.finishedAt).toLocaleString('ru-RU') : ''}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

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
