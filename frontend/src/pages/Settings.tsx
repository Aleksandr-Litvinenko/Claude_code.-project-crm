import { useState, useEffect } from 'react';
import type { Settings as SettingsType, Mode } from '../types';
import { getSettings, updateSettings, testTelegram, testAnthropic } from '../api/client';

export default function Settings() {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [tgBotToken, setTgBotToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [modeDefault, setModeDefault] = useState<Mode>('AUTO');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tgTest, setTgTest] = useState<{ ok: boolean; botName?: string; error?: string } | null>(null);
  const [apiTest, setApiTest] = useState<{ ok: boolean; error?: string } | null>(null);
  const [testing, setTesting] = useState<'tg' | 'api' | null>(null);

  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s);
      setTgBotToken(s.tgBotToken);
      setTgChatId(s.tgChatId);
      setAnthropicKey(s.anthropicKey);
      setModeDefault(s.modeDefault);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings({ tgBotToken, tgChatId, anthropicKey, modeDefault });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleTestTg = async () => {
    setTesting('tg');
    setTgTest(null);
    try {
      // Save first so the backend uses current token
      await updateSettings({ tgBotToken, tgChatId });
      const res = await testTelegram();
      setTgTest(res);
    } catch (err: any) {
      setTgTest({ ok: false, error: err?.response?.data?.error || String(err) });
    } finally {
      setTesting(null);
    }
  };

  const handleTestApi = async () => {
    setTesting('api');
    setApiTest(null);
    try {
      await updateSettings({ anthropicKey });
      const res = await testAnthropic();
      setApiTest(res);
    } catch (err: any) {
      setApiTest({ ok: false, error: err?.response?.data?.error || String(err) });
    } finally {
      setTesting(null);
    }
  };

  if (!settings) return <div className="flex items-center justify-center h-64 text-gray-400">Загрузка...</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Настройки</h1>

      {saved && (
        <div className="mb-4 bg-green-50 text-green-700 px-4 py-3 rounded-lg text-sm">
          ✅ Настройки сохранены
        </div>
      )}

      {/* Telegram */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-xl">✈️</span> Telegram
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bot Token</label>
            <input
              type="password"
              value={tgBotToken}
              onChange={(e) => setTgBotToken(e.target.value)}
              placeholder="1234567890:AAF..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent font-mono"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Chat ID <span className="text-gray-400 font-normal">(опционально)</span>
            </label>
            <input
              type="text"
              value={tgChatId}
              onChange={(e) => setTgChatId(e.target.value)}
              placeholder="-1001234567890"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent font-mono"
            />
            <p className="text-xs text-gray-400 mt-1">Если не указан — документы не отправляются автоматически в Telegram</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleTestTg}
              disabled={testing === 'tg'}
              className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              {testing === 'tg' ? 'Тестирую...' : '▶ Тест соединения'}
            </button>
            {tgTest && (
              <span className={`text-sm ${tgTest.ok ? 'text-green-600' : 'text-red-600'}`}>
                {tgTest.ok ? `✅ Бот: @${tgTest.botName}` : `❌ ${tgTest.error}`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Anthropic */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-xl">🤖</span> Anthropic API
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
            <input
              type="password"
              value={anthropicKey}
              onChange={(e) => setAnthropicKey(e.target.value)}
              placeholder="sk-ant-..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent font-mono"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleTestApi}
              disabled={testing === 'api'}
              className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              {testing === 'api' ? 'Тестирую...' : '▶ Тест соединения'}
            </button>
            {apiTest && (
              <span className={`text-sm ${apiTest.ok ? 'text-green-600' : 'text-red-600'}`}>
                {apiTest.ok ? '✅ API работает' : `❌ ${apiTest.error}`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mode */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-xl">⚙️</span> Режим по умолчанию
        </h2>
        <div className="flex gap-6">
          {(['AUTO', 'CONFIRM'] as Mode[]).map((m) => (
            <label key={m} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="modeDefault"
                value={m}
                checked={modeDefault === m}
                onChange={() => setModeDefault(m)}
                className="accent-accent w-4 h-4"
              />
              <div>
                <p className="text-sm font-medium text-gray-700">
                  {m === 'AUTO' ? '⚡ Авто' : '👀 С подтверждением'}
                </p>
                <p className="text-xs text-gray-400">
                  {m === 'AUTO'
                    ? 'Файл сразу отправляется в Telegram'
                    : 'Сначала показывает превью с кнопками'}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent-dark disabled:opacity-50 transition-colors"
      >
        {saving ? 'Сохраняю...' : '💾 Сохранить настройки'}
      </button>
    </div>
  );
}
