import { useState } from 'react';
import type { Task, DocType, Mode } from '../types';
import { DOC_TYPE_LABELS } from '../types';
import { createTask, updateTask } from '../api/client';

interface Props {
  projectId?: string;
  task?: Task;
  onClose: () => void;
  onSave: () => void;
}

const DOC_TYPES: DocType[] = ['CHARTER', 'TZ', 'KP', 'REPORT', 'PROTOCOL', 'NOTIFICATION', 'COMBINED'];

export default function TaskModal({ projectId, task, onClose, onSave }: Props) {
  const [title, setTitle] = useState(task?.title || '');
  const [docType, setDocType] = useState<DocType>(task?.docType || 'REPORT');
  const [scheduledAt, setScheduledAt] = useState(
    task?.scheduledAt ? new Date(task.scheduledAt).toISOString().slice(0, 16) : ''
  );
  const [cronExpr, setCronExpr] = useState(task?.cronExpr || '');
  const [mode, setMode] = useState<Mode>(task?.mode || 'AUTO');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) { setError('Введите название задачи'); return; }
    setSaving(true);
    setError('');
    try {
      const data: Partial<Task> = {
        title: title.trim(),
        docType,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        cronExpr: cronExpr.trim() || undefined,
        mode,
        ...(projectId && { projectId }),
      };

      if (task) {
        await updateTask(task.id, data);
      } else {
        await createTask({ ...data, projectId });
      }
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{task ? 'Редактировать задачу' : 'Новая задача'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="px-6 py-4 space-y-4">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              placeholder="Напр.: Устав проекта"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Тип документа</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocType)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt} value={dt}>{DOC_TYPE_LABELS[dt]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Дата выполнения</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cron расписание <span className="text-gray-400 font-normal">(необязательно)</span>
            </label>
            <input
              type="text"
              value={cronExpr}
              onChange={(e) => setCronExpr(e.target.value)}
              placeholder="0 8 * * 1 — каждый понедельник в 8:00"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Режим выполнения</label>
            <div className="flex gap-3">
              {(['AUTO', 'CONFIRM'] as Mode[]).map((m) => (
                <label key={m} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mode"
                    value={m}
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="accent-accent"
                  />
                  <span className="text-sm text-gray-700">
                    {m === 'AUTO' ? '⚡ Авто' : '👀 С подтверждением'}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 px-6 py-4 border-t border-gray-100">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50">
            Отмена
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2 bg-accent text-white rounded-lg text-sm hover:bg-accent-dark disabled:opacity-50 transition-colors"
          >
            {saving ? 'Сохраняю...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}
