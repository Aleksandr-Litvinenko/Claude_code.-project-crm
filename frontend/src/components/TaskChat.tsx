import { useState, useRef, useEffect } from 'react';
import type { TaskMessage } from '../types';
import { addMessage, deleteMessage } from '../api/client';

interface Props {
  taskId: string;
  messages: TaskMessage[];
  onUpdate: () => void;
}

export default function TaskChat({ taskId, messages, onUpdate }: Props) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleAdd = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      await addMessage(taskId, text.trim());
      setText('');
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (msgId: string) => {
    await deleteMessage(taskId, msgId);
    onUpdate();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAdd();
  };

  const formatTime = (d: string) =>
    new Date(d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-800 text-sm">💬 Контекст для агента</h3>
        <p className="text-xs text-gray-400 mt-0.5">{messages.length} сообщений</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">
            Нет сообщений. Добавьте контекст для агента.
          </p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="group flex gap-2 items-start">
              <div className="flex-1 bg-blue-50 rounded-lg px-3 py-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400">{formatTime(msg.createdAt)}</span>
                  <button
                    onClick={() => handleDelete(msg.id)}
                    className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 text-xs transition-opacity"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{msg.content}</p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="px-4 py-3 border-t border-gray-100">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Добавить контекст для агента..."
          rows={3}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-gray-400">Ctrl+Enter для отправки</span>
          <button
            onClick={handleAdd}
            disabled={loading || !text.trim()}
            className="px-4 py-1.5 bg-accent text-white text-sm rounded-lg hover:bg-accent-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Добавляю...' : 'Добавить'}
          </button>
        </div>
      </div>
    </div>
  );
}
