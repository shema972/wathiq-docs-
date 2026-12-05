import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, ArrowDown } from 'lucide-react';
import { ChatPanel } from './components/ChatPanel';
import { PassportFormPanel } from './components/PassportFormPanel';
import { PrintSheet } from './components/PrintSheet';
import checklistConfigRaw from './config/passportChecklist.json';
import type {
  ChatMessage,
  FormFieldKey,
  PassportChecklistConfig,
  PassportFormData,
} from './types/passport';

const checklistConfig = checklistConfigRaw as PassportChecklistConfig;

const INITIAL_FORM: PassportFormData = {
  fullName: '',
  birthDate: '',
  wilaya: '',
  requestType: '',
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'model',
    text: 'Salam! Marhba bik f Wathiq (simulation passeport DZ). Wach rak hab dir: passeport jdid (première demande) wella renouvellement? مرحبا، تحب دير جواز سفر جديد ولا تجديد؟',
  },
];

function makeFakeDossierId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${checklistConfig.simulatedDossierPrefix}-${num}`;
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [form, setForm] = useState<PassportFormData>(INITIAL_FORM);
  const [highlightedFields, setHighlightedFields] = useState<
    Record<FormFieldKey, boolean>
  >({
    fullName: false,
    birthDate: false,
    wilaya: false,
    requestType: false,
  });
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [simulatedDossierId, setSimulatedDossierId] = useState<string>(() =>
    makeFakeDossierId()
  );

  const highlightTimersRef = useRef<Partial<Record<FormFieldKey, number>>>({});
  const lastRetryRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => {
        if (timerId) window.clearTimeout(timerId);
      });
    };
  }, []);

  const triggerFieldHighlight = useCallback((fields: FormFieldKey[]) => {
    if (fields.length === 0) return;

    setHighlightedFields((prev) => {
      const next = { ...prev };
      for (const field of fields) {
        next[field] = true;
      }
      return next;
    });

    for (const field of fields) {
      const existing = highlightTimersRef.current[field];
      if (existing) {
        window.clearTimeout(existing);
      }
      highlightTimersRef.current[field] = window.setTimeout(() => {
        setHighlightedFields((prev) => ({ ...prev, [field]: false }));
      }, 2100);
    }
  }, []);

  const sendConversationToApi = useCallback(
    async (conversationHistory: ChatMessage[], currentFormState: PassportFormData) => {
      setIsLoading(true);
      setErrorMessage(null);
      lastRetryRef.current = () =>
        sendConversationToApi(conversationHistory, currentFormState);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: conversationHistory.map((m) => ({
              role: m.role,
              text: m.text,
            })),
            currentForm: currentFormState,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          updatedForm?: PassportFormData;
          updatedFields?: FormFieldKey[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Failed to get response from assistant.');
        }

        if (data.updatedForm) {
          setForm(data.updatedForm);
        }

        const changed = Array.isArray(data.updatedFields) ? data.updatedFields : [];
        if (changed.length > 0) {
          triggerFieldHighlight(changed);
        }

        const modelMessage: ChatMessage = {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply || 'Mafhoum, nkammlo?',
          updatedFields: changed,
        };

        setMessages((prev) => [...prev, modelMessage]);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to reach passport assistant.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [triggerFieldHighlight]
  );

  const sendAudioToApi = useCallback(
    async (
      audioBase64: string,
      mimeType: string,
      conversationSnapshot: ChatMessage[],
      currentFormState: PassportFormData
    ) => {
      setIsLoading(true);
      setErrorMessage(null);
      lastRetryRef.current = () =>
        sendAudioToApi(audioBase64, mimeType, conversationSnapshot, currentFormState);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: conversationSnapshot.map((m) => ({
              role: m.role,
              text: m.text,
            })),
            currentForm: currentFormState,
            audio: {
              data: audioBase64,
              mimeType,
            },
          }),
        });

        const data = (await res.json()) as {
          transcript?: string;
          reply?: string;
          updatedForm?: PassportFormData;
          updatedFields?: FormFieldKey[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Failed to process voice message.');
        }

        if (data.updatedForm) {
          setForm(data.updatedForm);
        }

        const changed = Array.isArray(data.updatedFields) ? data.updatedFields : [];
        if (changed.length > 0) {
          triggerFieldHighlight(changed);
        }

        const newMessages: ChatMessage[] = [];
        if (data.transcript && data.transcript.trim()) {
          newMessages.push({
            id: `user-voice-${Date.now()}`,
            role: 'user',
            text: data.transcript.trim(),
            isVoice: true,
          });
        }
        newMessages.push({
          id: `model-${Date.now() + 1}`,
          role: 'model',
          text: data.reply || 'Mafhoum, nkammlo?',
          updatedFields: changed,
        });

        setMessages((prev) => [...prev, ...newMessages]);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to process voice recording.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [triggerFieldHighlight]
  );

  const handleSendMessage = useCallback(
    (text: string) => {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text,
      };
      const updatedHistory = [...messages, userMsg];
      setMessages(updatedHistory);
      void sendConversationToApi(updatedHistory, form);
    },
    [messages, form, sendConversationToApi]
  );

  const handleSendAudio = useCallback(
    (audioBase64: string, mimeType: string) => {
      void sendAudioToApi(audioBase64, mimeType, messages, form);
    },
    [messages, form, sendAudioToApi]
  );

  const handleRetryLast = useCallback(() => {
    if (!lastRetryRef.current || isLoading) return;
    void lastRetryRef.current();
  }, [isLoading]);

  const handleFieldChange = useCallback((field: FormFieldKey, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]:
        field === 'requestType'
          ? value === 'first' || value === 'renewal'
            ? value
            : ''
          : value,
    }));
  }, []);

  const handleToggleDoc = useCallback((docId: string) => {
    setCheckedDocs((prev) => ({
      ...prev,
      [docId]: !prev[docId],
    }));
  }, []);

  const handleReset = useCallback(() => {
    setMessages(INITIAL_MESSAGES);
    setForm(INITIAL_FORM);
    setCheckedDocs({});
    setErrorMessage(null);
    setSimulatedDossierId(makeFakeDossierId());
    setHighlightedFields({
      fullName: false,
      birthDate: false,
      wilaya: false,
      requestType: false,
    });
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const filledCount = useMemo(
    () =>
      [form.fullName, form.birthDate, form.wilaya, form.requestType].filter(
        Boolean
      ).length,
    [form]
  );

  const isComplete = filledCount === 4;

  const scrollToSummary = () => {
    document
      .getElementById('passport-summary-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones (Wordmark — Progress text — 1 Reset Action) */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleReset();
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Wathiq Passeport DZ
          </a>

          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 whitespace-nowrap">
            <span>Darija Passport Assistant</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {filledCount}/4 completed
            </span>
            <span aria-hidden="true">·</span>
            <span>Indicative list - verify officially</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isComplete && (
              <button
                type="button"
                onClick={scrollToSummary}
                className="lg:hidden min-h-[40px] px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Summary</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Request</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace: Chat on left, Form on right (stacked on phones) */}
      <main className="no-print max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          <div className="lg:col-span-6">
            <ChatPanel
              messages={messages}
              isLoading={isLoading}
              errorMessage={errorMessage}
              onSendMessage={handleSendMessage}
              onSendAudio={handleSendAudio}
              onRetryLast={handleRetryLast}
            />
          </div>

          <div className="lg:col-span-6">
            <PassportFormPanel
              form={form}
              highlightedFields={highlightedFields}
              checkedDocs={checkedDocs}
              simulatedDossierId={simulatedDossierId}
              onFieldChange={handleFieldChange}
              onToggleDoc={handleToggleDoc}
              onPrint={handlePrint}
            />
          </div>
        </div>
      </main>

      {/* Clean Printable Sheet */}
      <PrintSheet
        form={form}
        checkedDocs={checkedDocs}
        simulatedDossierId={simulatedDossierId}
      />
    </div>
  );
}
