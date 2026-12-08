import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BotMessageSquare,
  Plus,
  Send,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  Department,
  Device,
  DeviceIssue,
  IssueSeverity,
} from '../types';

export interface AssistantSuggestedIssue {
  title: string;
  severity: IssueSeverity;
  description: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedIssue?: AssistantSuggestedIssue | null;
}

interface AiAssistantWidgetProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  devices: Device[];
  issues: DeviceIssue[];
  departments: Department[];
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
  onCreateTicketFromAi: (suggestion: AssistantSuggestedIssue) => void;
}

const QUICK_PROMPTS = [
  'OPD printer jobs stuck in queue',
  'Pathology PC has no LAN internet',
  'CCTV feed offline on monitor',
];

export function AiHelpAssistant({
  isOpen,
  onToggleOpen,
  onClose,
  devices,
  issues,
  departments,
  queuedPrompt,
  onConsumeQueuedPrompt,
  onCreateTicketFromAi,
}: AiAssistantWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hi! Need IT help? Ask about any PC, printer, CCTV, router, or HIS/LIS issue and I can troubleshoot or draft a ticket.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, isOpen]);

  useEffect(() => {
    if (queuedPrompt && queuedPrompt.trim()) {
      const promptText = queuedPrompt.trim();
      onConsumeQueuedPrompt();
      void sendMessage(promptText);
    }
  }, [queuedPrompt]);

  function buildFleetContext() {
    const poweredOff = devices
      .filter((d) => d.powerStatus === 'off')
      .map((d) => `${d.name} (${d.department || d.location})`);
    const disconnected = devices
      .filter((d) => d.internetStatus === 'disconnected')
      .map((d) => `${d.name} (${d.ipAddress}, ${d.department || d.location})`);
    const openIssues = issues
      .filter((i) => i.status !== 'resolved')
      .map((i) => `${i.deviceName}: ${i.title} [${i.severity}]`);
    const deptNames = Array.from(
      new Set([
        ...departments.map((d) => d.name),
        ...devices.map((d) => d.department).filter(Boolean),
      ])
    );

    return {
      totalDevices: devices.length,
      poweredOff,
      disconnected,
      openIssues,
      departments: deptNames,
    };
  }

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    if (!textOverride) {
      setInput('');
    }
    setErrorMsg(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          context: buildFleetContext(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Assistant request failed.');
      }

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: String(data.reply || 'No response received.'),
        suggestedIssue:
          data.shouldCreateTicket && data.suggestedIssue
            ? {
                title: String(data.suggestedIssue.title || '').slice(0, 120),
                severity: (['low', 'medium', 'high', 'critical'].includes(
                  data.suggestedIssue.severity
                )
                  ? data.suggestedIssue.severity
                  : 'medium') as IssueSeverity,
                description: String(
                  data.suggestedIssue.description || ''
                ).slice(0, 1000),
              }
            : null,
      };

      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to reach the AI IT Assistant.'
      );
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="ai-widget-panel"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="AI IT Help Assistant"
            className="w-[360px] max-w-[calc(100vw-2rem)] h-[480px] max-h-[75vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg flex flex-col overflow-hidden"
          >
            {/* Compact Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-teal-600 text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <BotMessageSquare className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold truncate">
                  AI IT Help Assistant
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI IT Assistant"
                className="p-1 rounded-md text-white/90 hover:text-white hover:bg-teal-700 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'model' && (
                    <div className="w-6 h-6 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
                      <BotMessageSquare className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed space-y-2 ${
                      msg.role === 'user'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {msg.suggestedIssue && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                          {msg.suggestedIssue.title}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onCreateTicketFromAi(msg.suggestedIssue!)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-3 h-3" />
                          Raise Issue Ticket
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                      <UserIcon className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {messages.length === 1 && !sending && (
                <div className="space-y-1.5 pt-1">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="w-full text-left px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-300 rounded-md border border-slate-200 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {sending && (
                <div className="flex gap-2 justify-start">
                  <div className="w-6 h-6 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <BotMessageSquare className="w-3.5 h-3.5" />
                  </div>
                  <div className="rounded-lg px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    Checking device context...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {errorMsg && (
              <div className="mx-3 mb-2 p-2 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-[11px] text-red-700 dark:text-red-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleFormSubmit}
              className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={2000}
                placeholder="Ask about a PC, printer, or CCTV..."
                aria-label="Ask AI IT Assistant"
                className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="p-2 text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Small Animated Wiggle Launcher Button */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Minimize AI IT Assistant' : 'Open AI IT Assistant'}
        className={`animate-widget-wiggle inline-flex items-center gap-2 h-11 px-3.5 rounded-xl text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0`}
      >
        {isOpen ? (
          <X className="w-4 h-4 shrink-0" />
        ) : (
          <BotMessageSquare className="w-4 h-4 shrink-0" />
        )}
        <span>{isOpen ? 'Close AI' : 'AI IT Help'}</span>
      </button>
    </div>
  );
}
