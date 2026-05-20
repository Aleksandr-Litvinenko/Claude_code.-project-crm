import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Project, Task } from '../types';
import { getProject, deleteTask, runTask, deleteProject } from '../api/client';
import TaskRow from '../components/TaskRow';
import ProjectModal from '../components/ProjectModal';
import TaskModal from '../components/TaskModal';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<(Project & { tasks: Task[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditProject, setShowEditProject] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);

  const load = async () => {
    if (!id) return;
    try {
      const p = await getProject(id);
      setProject(p);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleRun = async (task: Task) => {
    if (!['PENDING', 'FAILED'].includes(task.status)) return;
    try {
      await runTask(task.id);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Ошибка запуска');
    }
  };

  const handleDelete = async (task: Task) => {
    if (!confirm(`Удалить задачу "${task.title}"?`)) return;
    await deleteTask(task.id);
    load();
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    if (!confirm(`Удалить проект "${project.title}"? Все задачи будут удалены.`)) return;
    await deleteProject(project.id);
    navigate('/');
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Загрузка...</div>;
  if (!project) return <div className="p-6 text-red-500">Проект не найден</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <button onClick={() => navigate('/')} className="hover:text-accent">Dashboard</button>
        <span>/</span>
        <span className="text-gray-700">{project.title}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
          <p className="text-gray-500 mt-1">{project.client}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            {project.configTypes.map((cfg) => (
              <span key={cfg} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-md font-medium">{cfg}</span>
            ))}
          </div>
          {project.description && (
            <p className="text-sm text-gray-600 mt-3 max-w-2xl whitespace-pre-wrap">{project.description}</p>
          )}
        </div>
        <div className="flex gap-2 ml-4">
          <button onClick={() => setShowEditProject(true)} className="px-3 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">
            ✏ Редактировать
          </button>
          <button onClick={() => setShowAddTask(true)} className="px-3 py-2 bg-accent text-white text-sm rounded-lg hover:bg-accent-dark">
            + Добавить задачу
          </button>
          <button onClick={handleDeleteProject} className="px-3 py-2 border border-red-200 text-red-500 text-sm rounded-lg hover:bg-red-50">
            🗑
          </button>
        </div>
      </div>

      {/* Tasks table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {project.tasks.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-3xl mb-2">📋</div>
            <p>Нет задач. Добавьте первую!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="w-1" />
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Статус</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Задача</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Тип</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Дата</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Режим</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Сообщ.</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {project.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onRun={handleRun}
                    onEdit={(t) => setEditTask(t)}
                    onDelete={handleDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showEditProject && (
        <ProjectModal project={project} onClose={() => setShowEditProject(false)} onSave={() => { setShowEditProject(false); load(); }} />
      )}
      {showAddTask && (
        <TaskModal projectId={project.id} onClose={() => setShowAddTask(false)} onSave={() => { setShowAddTask(false); load(); }} />
      )}
      {editTask && (
        <TaskModal task={editTask} onClose={() => setEditTask(null)} onSave={() => { setEditTask(null); load(); }} />
      )}
    </div>
  );
}
