import { useState, useEffect } from 'react';
import type { UserRole } from '../types';
import { ROLE_LABELS } from '../types';
import { getUsers, updateUserRole, createUser, deleteUser } from '../api/client';

interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

const ALL_ROLES: UserRole[] = ['ADMIN', 'EXECUTOR', 'CO_EXECUTOR', 'OBSERVER'];

export default function Admin() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'EXECUTOR' as UserRole });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const load = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err?.response?.data?.error || String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRoleChange = async (id: string, role: string) => {
    try {
      await updateUserRole(id, role);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: role as UserRole } : u));
      showSuccess('Роль обновлена');
    } catch (err: any) {
      setError(err?.response?.data?.error || String(err));
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Удалить пользователя "${name}"?`)) return;
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      showSuccess('Пользователь удалён');
    } catch (err: any) {
      setError(err?.response?.data?.error || String(err));
    }
  };

  const handleCreate = async () => {
    setFormError('');
    if (!form.name || !form.email || !form.password) {
      setFormError('Заполните все поля');
      return;
    }
    setFormLoading(true);
    try {
      await createUser(form);
      await load();
      setShowForm(false);
      setForm({ name: '', email: '', password: '', role: 'EXECUTOR' });
      showSuccess('Пользователь создан');
    } catch (err: any) {
      setFormError(err?.response?.data?.error || String(err));
    } finally {
      setFormLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Загрузка...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">👑 Администратор</h1>

      {success && (
        <div className="mb-4 bg-green-50 text-green-700 px-4 py-3 rounded-lg text-sm">
          ✅ {success}
        </div>
      )}
      {error && (
        <div className="mb-4 bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
          ❌ {error}
        </div>
      )}

      {/* Users table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Пользователи</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-accent text-white text-sm rounded-lg hover:bg-accent-dark transition-colors"
          >
            + Добавить пользователя
          </button>
        </div>

        {showForm && (
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Новый пользователь</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Имя</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Иван Иванов"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="ivan@example.com"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Пароль</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Роль</label>
                <select
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                >
                  {ALL_ROLES.map(r => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
            </div>
            {formError && (
              <p className="text-red-600 text-xs mb-3">❌ {formError}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleCreate}
                disabled={formLoading}
                className="px-4 py-2 bg-accent text-white text-sm rounded-lg hover:bg-accent-dark disabled:opacity-50 transition-colors"
              >
                {formLoading ? 'Создаю...' : 'Создать'}
              </button>
              <button
                onClick={() => { setShowForm(false); setFormError(''); }}
                className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 transition-colors"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500">Имя</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500">Email</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500">Роль</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500">Создан</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-gray-50/50">
                <td className="px-6 py-3 font-medium text-gray-800">{u.name}</td>
                <td className="px-6 py-3 text-gray-500">{u.email}</td>
                <td className="px-6 py-3">
                  <select
                    value={u.role}
                    onChange={e => handleRoleChange(u.id, e.target.value)}
                    className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                  >
                    {ALL_ROLES.map(r => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-3 text-gray-400 text-xs">
                  {new Date(u.createdAt).toLocaleDateString('ru-RU')}
                </td>
                <td className="px-6 py-3 text-right">
                  <button
                    onClick={() => handleDelete(u.id, u.name)}
                    className="text-red-400 hover:text-red-600 text-xs transition-colors"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                  Нет пользователей
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
