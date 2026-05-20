import { useState } from 'react';
import type { Project, Mode } from '../types';
import { createProject, updateProject } from '../api/client';

interface Props {
  project?: Project;
  onClose: () => void;
  onSave: () => void;
}

export default function ProjectModal({ project, onClose, onSave }: Props) {
  const [title, setTitle] = useState(project?.title || '');
  const [client, setClient] = useState(project?.client || '');
  const [configTypesStr, setConfigTypesStr] = useState((project?.configTypes || []).join(', '));
  const [description, setDescription] = useState(project?.description || '');
  const [modeDefault, setModeDefault] = useState<Mode>(project?.modeDefault || 'AUTO');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) { setError('Введите название проекта'); return; }
    if (!client.trim()) { setError('Введите название клиента'); return; }
    setSaving(true);
    setError('');
    try {
      const data = {
        title: title.trim(),
        client: client.trim(),
        configTypes: configTypesStr.split(',').map((s) => s.trim()).filter(Boolean),
        description: description.trim(),
        modeDefault,
      };
      if (project) {
        await updateProject(project.id, data);
      } else {
        await createProject(data);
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
          <h2 className="font-semibold text-gray-900">{project ? 'Редактировать проект' : 'Новый проект'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="px-6 py-4 space-y-4">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Название проекта *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              placeholder="Внедрение 1С:Шина" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Клиент *</label>
            <input type="text" value={client} onChange={(e) => setClient(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              placeholder="ООО Компания" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Конфигурации 1С <span className="text-gray-400 font-normal">(через запятую)</span></label>
            <input type="text" value={configTypesStr} onChange={(e) => setConfigTypesStr(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              placeholder="1С:БП, 1С:ЗУП, 1С:УТ" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Описание проекта</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              placeholder="Краткое описание целей, рисков, особенностей..." />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Режим по умолчанию</label>
            <div className="flex gap-3">
              {(['AUTO', 'CONFIRM'] as Mode[]).map((m) => (
                <label key={m} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="modeDefault" value={m} checked={modeDefault === m}
                    onChange={() => setModeDefault(m)} className="accent-accent" />
                  <span className="text-sm text-gray-700">{m === 'AUTO' ? '⚡ Авто' : '👀 С подтверждением'}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 px-6 py-4 border-t border-gray-100">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50">Отмена</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2 bg-accent text-white rounded-lg text-sm hover:bg-accent-dark disabled:opacity-50 transition-colors">
            {saving ? 'Сохраняю...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}
