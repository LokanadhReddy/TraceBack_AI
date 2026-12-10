import { useState, type FormEvent } from 'react';
import { MessageSquareCode, Send, X, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export function DetectiveChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        "Hello! I'm TraceBack Detective. Ask me about reporting lost or found items, checking potential matches, or proving ownership.",
    },
  ]);

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextHistory: ChatMsg[] = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<{ reply: string }>('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text, history: messages.slice(-8) }),
      });
      setMessages([...nextHistory, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach TraceBack Detective right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open TraceBack Detective Assistant"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-xl tb-glow-purple hover:opacity-95 transition-opacity"
        >
          <MessageSquareCode className="h-5 w-5" />
          <span className="hidden sm:inline">TraceBack Detective</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="TraceBack Detective Chat"
          className="tb-card flex h-[440px] w-[340px] sm:w-[380px] flex-col rounded-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0B1124] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span className="text-sm font-bold text-white">TraceBack Detective</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-xl px-3.5 py-2.5 whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-8 bg-purple-600/30 border border-purple-500/30 text-white'
                    : 'mr-6 bg-white/5 border border-white/10 text-slate-200'
                }`}
              >
                {m.content}
              </div>
            ))}
            {loading && <div className="text-xs text-cyan-300 animate-pulse">Detective is analyzing...</div>}
          </div>

          <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-white/10 p-3 bg-[#0B1124]">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask TraceBack Detective..."
              className="flex-1 rounded-xl border border-white/10 bg-[#060918] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="rounded-xl bg-cyan-500 p-2 text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
