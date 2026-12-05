import React, { useEffect, useRef, useState } from 'react';
import { Send, AlertCircle, RotateCcw } from 'lucide-react';
import type { ChatMessage, FormFieldKey } from '../types/passport';

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  onSendMessage: (text: string) => void;
  onRetryLast: () => void;
}

const FIELD_LABELS: Record<FormFieldKey, string> = {
  fullName: 'Full Name',
  birthDate: 'Birth Date',
  wilaya: 'Wilaya',
  requestType: 'Request Type',
};

const QUICK_STARTERS = [
  {
    label: 'Arabizi · First passport',
    text: 'Salam, hab ndir passeport jdid',
  },
  {
    label: 'العربية · تجديد',
    text: 'سلام، حاب نجدد الباسبور تاعي',
  },
  {
    label: 'Sample multi-info (fake)',
    text: 'Ana Yacine Brahimi, zedt 14/05/1998 f 16 Alger, renouvellement',
  },
];

export function ChatPanel({
  messages,
  isLoading,
  errorMessage,
  onSendMessage,
  onRetryLast,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <section
      aria-label="Darija Passport Chat"
      className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden h-[520px] lg:h-[calc(100vh-8.25rem)] lg:min-h-[560px]"
    >
      {/* Chat Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Assistant Darija
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Arabic script, Arabizi, or French · One question at a time
          </p>
        </div>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Fake data only
        </span>
      </div>

      {/* Message List */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-slate-50/40"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                dir="auto"
                className={`max-w-[88%] sm:max-w-[82%] px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed ${
                  isUser
                    ? 'bg-emerald-700 text-white rounded-br-sm'
                    : msg.isError
                    ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-sm'
                    : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>

              {msg.updatedFields && msg.updatedFields.length > 0 && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 px-1">
                  <span>
                    Form updated:{' '}
                    {msg.updatedFields.map((f) => FIELD_LABELS[f]).join(' · ')}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start">
            <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-500 text-sm flex items-center gap-2">
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
              </span>
              <span>Yekteb...</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onRetryLast}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] text-xs font-medium text-red-800 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Starter Suggestions (shown before user sends first message) */}
      {!hasUserMessages && !isLoading && (
        <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 bg-white flex flex-wrap gap-2">
          {QUICK_STARTERS.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => {
                onSendMessage(starter.text);
                inputRef.current?.focus();
              }}
              className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-left"
            >
              <span className="text-slate-500 mr-1.5">{starter.label}:</span>
              <span dir="auto" className="text-slate-900">
                {starter.text}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Message Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2.5 shrink-0"
      >
        <input
          ref={inputRef}
          type="text"
          dir="auto"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ektob b Darija / اكتب بالدارجة..."
          aria-label="Message in Darija, Arabizi, or French"
          disabled={isLoading}
          className="flex-1 min-h-[44px] px-4 py-2.5 text-[15px] bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600 transition-colors disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] px-4 py-2.5 bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors inline-flex items-center justify-center gap-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </section>
  );
}
