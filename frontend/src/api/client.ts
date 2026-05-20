import axios from 'axios';
import type {
  Project,
  Task,
  TaskMessage,
  Execution,
  Settings,
  DashboardData,
  User,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

// Projects
export const getProjects = () => api.get<Project[]>('/projects').then((r) => r.data);
export const getProject = (id: string) => api.get<Project & { tasks: Task[] }>(`/projects/${id}`).then((r) => r.data);
export const createProject = (data: Partial<Project>) => api.post<Project>('/projects', data).then((r) => r.data);
export const updateProject = (id: string, data: Partial<Project>) => api.patch<Project>(`/projects/${id}`, data).then((r) => r.data);
export const deleteProject = (id: string) => api.delete(`/projects/${id}`);

// Tasks
export const getProjectTasks = (projectId: string) =>
  api.get<Task[]>(`/projects/${projectId}/tasks`).then((r) => r.data);
// Note: tasks are also embedded in getProject() response
export const getTask = (id: string) =>
  api.get<Task & { messages: TaskMessage[]; executions: Execution[]; project: Project }>(`/tasks/${id}`).then((r) => r.data);
export const createTask = (data: Partial<Task>) => api.post<Task>('/tasks', data).then((r) => r.data);
export const updateTask = (id: string, data: Partial<Task>) => api.patch<Task>(`/tasks/${id}`, data).then((r) => r.data);
export const deleteTask = (id: string) => api.delete(`/tasks/${id}`);
export const runTask = (id: string) =>
  api.post<{ executionId: string; message: string }>(`/tasks/${id}/run-now`).then((r) => r.data);

// Messages
export const getMessages = (taskId: string) =>
  api.get<TaskMessage[]>(`/tasks/${taskId}/messages`).then((r) => r.data);
export const addMessage = (taskId: string, content: string) =>
  api.post<TaskMessage>(`/tasks/${taskId}/messages`, { content }).then((r) => r.data);
export const deleteMessage = (taskId: string, msgId: string) =>
  api.delete(`/tasks/${taskId}/messages/${msgId}`);

// Executions
export const getExecutions = (params?: { projectId?: string; status?: string; limit?: number }) =>
  api.get<Execution[]>('/executions', { params }).then((r) => r.data);
export const getExecution = (id: string) => api.get<Execution>(`/executions/${id}`).then((r) => r.data);
export const approveExecution = (id: string) => api.post(`/executions/${id}/approve`).then((r) => r.data);

// Settings
export const getSettings = () => api.get<Settings>('/settings').then((r) => r.data);
export const updateSettings = (data: Partial<Settings>) => api.patch<Settings>('/settings', data).then((r) => r.data);
export const testTelegram = () => api.post<{ ok: boolean; botName?: string; error?: string }>('/settings/test-telegram').then((r) => r.data);
export const testAnthropic = () => api.post<{ ok: boolean; error?: string }>('/settings/test-anthropic').then((r) => r.data);

// Dashboard
export const getDashboard = () => api.get<DashboardData>('/dashboard').then((r) => r.data);

// Files
export const getFileUrl = (executionId: string) => `/api/files/${executionId}`;

// Auth
export const login = (email: string, password: string) =>
  api.post<{ token: string; user: User }>('/auth/login', { email, password }).then(r => r.data);
export const register = (name: string, email: string, password: string) =>
  api.post<{ token: string; user: User }>('/auth/register', { name, email, password }).then(r => r.data);
export const getMe = () => api.get<User>('/auth/me').then(r => r.data);
export const getUsers = () => api.get<(User & { createdAt: string })[]>('/users').then(r => r.data);
export const updateUserRole = (id: string, role: string) =>
  api.patch<User>(`/users/${id}/role`, { role }).then(r => r.data);
export const createUser = (data: { name: string; email: string; password: string; role: string }) =>
  api.post<User>('/users', data).then(r => r.data);
export const deleteUser = (id: string) => api.delete(`/users/${id}`);

export default api;
