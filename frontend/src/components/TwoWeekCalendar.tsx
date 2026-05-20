import { useNavigate } from 'react-router-dom';
import type { TaskStatus } from '../types';
import { STATUS_EMOJI } from '../types';

interface CalendarTask {
  id: string;
  title: string;
  status: TaskStatus;
  scheduledAt?: string;
}

interface CalendarProject {
  id: string;
  title: string;
  tasks: CalendarTask[];
}

interface Props {
  projects: CalendarProject[];
}

const RU_DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const RU_MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

function formatDate(date: Date): string {
  const day = date.getDate();
  const month = RU_MONTHS[date.getMonth()];
  const dow = RU_DAYS[date.getDay()];
  return `${day} ${month} ${dow}`;
}

function isWeekend(date: Date): boolean {
  const d = date.getDay();
  return d === 0 || d === 6;
}

function isToday(date: Date, today: Date): boolean {
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function isSameDay(date: Date, isoStr: string): boolean {
  const d = new Date(isoStr);
  return (
    date.getFullYear() === d.getFullYear() &&
    date.getMonth() === d.getMonth() &&
    date.getDate() === d.getDate()
  );
}

export default function TwoWeekCalendar({ projects }: Props) {
  const navigate = useNavigate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days: Date[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }

  const visibleProjects = projects.slice(0, 6);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-28 min-w-[7rem] border-b border-gray-100">
              Дата
            </th>
            {visibleProjects.map((p) => (
              <th
                key={p.id}
                className="text-left px-3 py-2 text-xs font-bold text-gray-700 border-b border-gray-100 min-w-[10rem] max-w-[14rem]"
              >
                <span className="truncate block">{p.title}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const todayRow = isToday(day, today);
            const weekendDay = isWeekend(day);
            return (
              <tr
                key={day.toISOString()}
                className={todayRow ? 'bg-blue-50' : ''}
              >
                <td
                  className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b border-gray-50 ${
                    weekendDay ? 'bg-gray-50 text-gray-400' : 'text-gray-600'
                  } ${todayRow ? '!bg-blue-100 text-blue-700 font-semibold' : ''}`}
                >
                  {formatDate(day)}
                </td>
                {visibleProjects.map((project) => {
                  const tasks = project.tasks.filter(
                    (t) => t.scheduledAt && isSameDay(day, t.scheduledAt)
                  );
                  return (
                    <td
                      key={project.id}
                      className="px-3 py-1.5 border-b border-gray-50 align-top"
                    >
                      <div className="flex flex-col gap-1">
                        {tasks.map((task) => (
                          <button
                            key={task.id}
                            onClick={() => navigate(`/tasks/${task.id}`)}
                            className="flex items-center gap-1 text-left text-xs bg-white border border-gray-200 rounded-md px-2 py-1 hover:bg-gray-50 hover:border-gray-300 transition-colors w-full"
                          >
                            <span className="shrink-0">{STATUS_EMOJI[task.status]}</span>
                            <span className="truncate text-gray-700">{task.title}</span>
                          </button>
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
