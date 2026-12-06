import React, { useEffect, useRef, useState } from 'react';
import { Send, AlertCircle, RotateCcw, Mic, Square, X } from 'lucide-react';
import type { ChatMessage, FormFieldKey } from '../types/passport';

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  onSendMessage: (text: string) => void;
  onSendAudio: (base64Data: string, mimeType: string) => void;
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

function getSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

function getFriendlyMicError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : '';

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    msg.includes('permission') ||
    msg.includes('denied')
  ) {
    return 'Microphone access is blocked. Please allow microphone permission in your browser settings and try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found on this device.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is busy or unavailable. Close other apps using it and try again.';
  }
  if (name === 'SecurityError') {
    return 'Microphone access is blocked in this browser context (requires HTTPS and microphone permission).';
  }
  return 'Could not access the microphone. Please check your device permissions or type your message.';
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ChatPanel({
  messages,
  isLoading,
  errorMessage,
  onSendMessage,
  onSendAudio,
  onRetryLast,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const discardRecordingRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const cleanupRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      discardRecordingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupRecording();
    };
  }, []);

  const stopRecordingAndSend = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      discardRecordingRef.current = false;
      recorder.stop();
    } else {
      cleanupRecording();
    }
  };

  const cancelRecording = () => {
    discardRecordingRef.current = true;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupRecording();
    }
  };

  const startRecording = async () => {
    if (isLoading || isRecording) return;
    setMicError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('Voice recording is not supported in this browser. Please type your message instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      discardRecordingRef.current = false;

      const chosenMimeType = getSupportedAudioMimeType();
      const recorder = chosenMimeType
        ? new MediaRecorder(stream, { mimeType: chosenMimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setMicError('Recording failed unexpectedly. Please try again or type your message.');
        cleanupRecording();
      };

      recorder.onstop = () => {
        const shouldDiscard = discardRecordingRef.current;
        const mimeType = (recorder.mimeType || chosenMimeType || 'audio/webm')
          .split(';')[0]
          .trim();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        cleanupRecording();

        if (shouldDiscard) return;

        if (blob.size < 400) {
          setMicError('Recording was too short. Tap the mic and speak clearly, then tap stop.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const commaIndex = result.indexOf(',');
          const base64Data = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
          if (!base64Data) {
            setMicError('Could not read recorded audio. Please try again.');
            return;
          }
          onSendAudio(base64Data, mimeType);
        };
        reader.onerror = () => {
          setMicError('Could not process recorded audio. Please try again.');
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= 45) {
            stopRecordingAndSend();
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      cleanupRecording();
      setMicError(getFriendlyMicError(err));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || isRecording) return;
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

              {msg.isVoice && (
                <div className="mt-1 text-[11px] text-slate-500 px-1">
                  Voice transcript
                </div>
              )}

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
      {!hasUserMessages && !isLoading && !isRecording && (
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

      {/* Microphone Error Banner */}
      {micError && (
        <div
          role="alert"
          className="px-4 py-2.5 border-t border-red-200 bg-red-50 text-red-900 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{micError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMicError(null)}
            aria-label="Dismiss microphone error"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-red-700 hover:bg-red-100 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Message Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
      >
        {isRecording ? (
          <div className="flex-1 min-h-[44px] px-3.5 py-2 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-red-900">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
              <span>Recording</span>
              <span className="font-mono-tabular text-red-700">
                {formatDuration(recordingSeconds)}
              </span>
            </div>
            <button
              type="button"
              onClick={cancelRecording}
              aria-label="Cancel recording"
              className="min-h-[36px] px-2.5 text-xs font-medium text-red-700 hover:bg-red-100 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        ) : (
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
        )}

        <button
          type="button"
          onClick={isRecording ? stopRecordingAndSend : startRecording}
          disabled={isLoading}
          aria-label={isRecording ? 'Stop and send recording' : 'Record voice message'}
          className={`min-h-[44px] min-w-[44px] px-3.5 py-2.5 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            isRecording
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {isRecording ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">Stop</span>
            </>
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>

        {!isRecording && (
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] px-4 py-2.5 bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors inline-flex items-center justify-center gap-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        )}
      </form>
    </section>
  );
}
