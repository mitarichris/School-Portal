import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send } from 'lucide-react';
import api from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  greeting?: boolean;
}

export default function AgentWidget() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(() => [
    { role: 'assistant', content: t('agent.greeting'), greeting: true },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, error]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const history = messages.filter((m) => !m.greeting);
    const next: Msg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/agent/chat', { message: text, history });
      setMessages([...next, { role: 'assistant', content: res.data.reply }]);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || t('agent.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('agent.title')}
        className="fixed bottom-16 right-4 z-50 w-14 h-14 rounded-full bg-sky-600 hover:bg-sky-700 text-white shadow-xl flex items-center justify-center transition-colors"
      >
        {open ? <X size={24} /> : <Bot size={26} />}
      </button>

      {open && (
        <div className="fixed bottom-36 right-4 z-50 w-[24rem] max-w-[calc(100vw-2rem)] h-[32rem] max-h-[calc(100vh-7rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-sky-900 text-white px-4 py-3 flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 bg-white/10 border border-white/20 rounded-full flex items-center justify-center shrink-0">
              <Bot size={18} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm leading-tight">{t('agent.title')}</p>
              <p className="text-xs text-sky-300 leading-tight truncate">{t('agent.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('common.close')}
              className="ml-auto w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 bg-slate-50">
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === 'user'
                    ? 'ml-auto max-w-[85%] bg-sky-600 text-white rounded-2xl rounded-br-md px-3.5 py-2 text-sm whitespace-pre-wrap break-words'
                    : 'mr-auto max-w-[85%] bg-white border border-slate-200 text-slate-800 rounded-2xl rounded-bl-md px-3.5 py-2 text-sm whitespace-pre-wrap break-words shadow-sm'
                }
              >
                {m.content}
              </div>
            ))}

            {loading && (
              <div className="mr-auto bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-2.5 shadow-sm">
                <span className="text-slate-400 text-sm">{t('agent.thinking')}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-2 bg-red-50 text-red-700 text-xs border-t border-red-100 shrink-0">{error}</div>
          )}

          <div className="border-t border-slate-200 p-3 flex gap-2 bg-white shrink-0">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('agent.placeholder')}
              disabled={loading}
              className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={send}
              disabled={loading || !input.trim()}
              aria-label={t('agent.send')}
              className="w-10 h-10 rounded-lg bg-sky-600 hover:bg-sky-700 text-white flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
