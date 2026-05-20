import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ProjectDetail from './pages/ProjectDetail';
import TaskDetail from './pages/TaskDetail';
import ExecutionLog from './pages/ExecutionLog';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Admin from './pages/Admin';
import { AuthProvider, useAuth } from './context/AuthContext';

function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    const stored = localStorage.getItem('sidebar_open');
    return stored === null ? true : stored === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebar_open', String(sidebarOpen));
  }, [sidebarOpen]);

  const navItems = [
    { to: '/', label: '📁 Проекты', end: true },
    { to: '/log', label: '📋 Лог выполнений', end: false },
    { to: '/settings', label: '⚙️ Настройки', end: false },
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: '👑 Администратор', end: false }] : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-56' : 'w-14'
        } bg-white border-r border-gray-200 flex flex-col shrink-0 transition-all duration-200 overflow-hidden`}
      >
        {/* Logo + toggle */}
        <div className="px-3 py-4 border-b border-gray-100 flex items-center justify-between">
          {sidebarOpen ? (
            <div className="overflow-hidden">
              <div className="font-bold text-gray-900 text-sm whitespace-nowrap">AI Project Executor</div>
              <div className="text-xs text-gray-400 mt-0.5 whitespace-nowrap">1С-консалтинг</div>
            </div>
          ) : (
            <div className="font-bold text-gray-900 text-sm w-full text-center">AI</div>
          )}
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className={`shrink-0 text-gray-400 hover:text-gray-700 transition-colors text-base leading-none ${sidebarOpen ? 'ml-2' : 'ml-auto mr-auto'}`}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? '✕' : '☰'}
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {navItems.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center rounded-lg text-sm transition-colors ${
                  sidebarOpen ? 'px-3 py-2' : 'px-0 py-2 justify-center'
                } ${
                  isActive
                    ? 'bg-accent text-white font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              {sidebarOpen ? (
                label
              ) : (
                <span title={label.slice(3)} className="text-base leading-none">
                  {label.slice(0, 2)}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User info + logout */}
        <div className="px-2 py-3 border-t border-gray-100">
          {sidebarOpen ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-700 truncate">{user?.name}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
              <button
                onClick={logout}
                className="shrink-0 text-xs text-gray-400 hover:text-red-500 transition-colors"
                title="Выйти"
              >
                ↪
              </button>
            </div>
          ) : (
            <button
              onClick={logout}
              className="w-full flex justify-center text-gray-400 hover:text-red-500 transition-colors text-base"
              title="Выйти"
            >
              ↪
            </button>
          )}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}

function AppInner() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        <div className="text-center">
          <div className="text-4xl mb-3">🤖</div>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/tasks/:id" element={<TaskDetail />} />
        <Route path="/log" element={<ExecutionLog />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </BrowserRouter>
  );
}
