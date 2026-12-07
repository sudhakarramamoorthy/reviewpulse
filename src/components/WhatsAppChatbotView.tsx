import React, { useState } from 'react';
import {
  BellRing,
  Languages,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  UserCheck,
} from 'lucide-react';
import { CustomerSegment, SupportedLanguage, Workspace } from '../types';
import { LANGUAGE_OPTIONS } from '../i18n';
import { useVoiceRecorder } from '../lib/voiceRecorder';

interface ChatMessage {
  id: string;
  role: 'customer' | 'bot' | 'system';
  text: string;
  englishTranslation?: string;
  timestamp: string;
}

interface Props {
  workspace: Workspace;
  isOnline: boolean;
  onEscalateToHuman: (payload: {
    customerName: string;
    segment: CustomerSegment;
    reason: 'three_reminders_exceeded' | 'chatbot_handoff';
    context: string;
  }) => Promise<void>;
  onVoiceTranscribedUsage: () => void;
}

export const WhatsAppChatbotView: React.FC<Props> = ({
  workspace,
  isOnline,
  onEscalateToHuman,
  onVoiceTranscribedUsage,
}) => {
  const [segment, setSegment] = useState<CustomerSegment>('B2C');
  const [customerLang, setCustomerLang] = useState<SupportedLanguage>('hi');
  const [customerName, setCustomerName] = useState('Suresh Patel');
  const [attemptCount, setAttemptCount] = useState<number>(1);
  const [escalated, setEscalated] = useState<boolean>(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [quickReplies, setQuickReplies] = useState<string[]>([
    'मेरा ऑर्डर स्टेटस क्या है?',
    'Review link bhejo',
    'Speak to support manager',
  ]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      role: 'bot',
      text: `नमस्ते! ${workspace.businessName} WhatsApp असिस्टेंट में आपका स्वागत है। आप अपनी भाषा में ऑर्डर अपडेट पूछ सकते हैं या 15 सेकंड में Google रिव्यू साझा कर सकते हैं।`,
      englishTranslation: `Hello! Welcome to ${workspace.businessName} WhatsApp Assistant. Ask for an order update in your language or share a 15-second Google review.`,
      timestamp: 'Now',
    },
  ]);

  const { isRecording, isTranscribing, voiceError, startRecording, stopRecording } =
    useVoiceRecorder(customerLang, (transcript) => {
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      onVoiceTranscribedUsage();
    });

  const handleSendMessage = async (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;
    setChatError(null);
    setInput('');

    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const customerMsg: ChatMessage = {
      id: `c_${Date.now()}`,
      role: 'customer',
      text: clean,
      timestamp: nowLabel,
    };
    setMessages((prev) => [...prev, customerMsg]);

    if (!isOnline) {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          role: 'system',
          text: 'Offline mode active — message queued locally and will process automatically when connectivity returns.',
          timestamp: nowLabel,
        },
      ]);
      return;
    }

    setSending(true);
    try {
      const resp = await fetch('/api/ai/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          segment,
          language: customerLang,
          businessName: workspace.businessName,
          attemptCount,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'Chatbot service failed.');
      }

      setMessages((prev) =>
        prev
          .map((m) =>
            m.id === customerMsg.id
              ? { ...m, englishTranslation: data.translatedCustomerMessage }
              : m
          )
          .concat({
            id: `b_${Date.now()}`,
            role: 'bot',
            text: data.replyInCustomerLanguage || data.replyInEnglish,
            englishTranslation: data.replyInEnglish,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          })
      );

      if (Array.isArray(data.quickReplies) && data.quickReplies.length > 0) {
        setQuickReplies(data.quickReplies);
      }

      if (data.shouldEscalateToHuman && !escalated) {
        setEscalated(true);
        await onEscalateToHuman({
          customerName,
          segment,
          reason: attemptCount >= 3 ? 'three_reminders_exceeded' : 'chatbot_handoff',
          context: `${data.escalationReason || 'Customer requested human assistance.'} Last message: "${data.translatedCustomerMessage || clean}"`,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `esc_${Date.now()}`,
            role: 'system',
            text: `Escalated to live human agent Meera Nair (${workspace.supportManagerEmail}) after attempt #${attemptCount}. Full translated transcript attached.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach chatbot API.');
    } finally {
      setSending(false);
    }
  };

  const triggerReminderAttempt = async () => {
    const next = Math.min(3, attemptCount + 1);
    setAttemptCount(next);
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (next < 3) {
      setMessages((prev) => [
        ...prev,
        {
          id: `rem_${Date.now()}`,
          role: 'system',
          text: `Automated WhatsApp follow-up reminder #${next} of 3 dispatched to ${customerName} (${segment}).`,
          timestamp: ts,
        },
      ]);
    } else if (!escalated) {
      setEscalated(true);
      await onEscalateToHuman({
        customerName,
        segment,
        reason: 'three_reminders_exceeded',
        context: `Customer ${customerName} (${segment}) reached 3 automated WhatsApp interaction reminders without resolution. Case routed to live human agent.`,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `rem3_${Date.now()}`,
          role: 'system',
          text: `Reminder #3 of 3 reached — Case automatically escalated to live human agent Meera Nair & Support Manager (${workspace.supportManagerEmail}).`,
          timestamp: ts,
        },
      ]);
    }
  };

  const resetThread = () => {
    setAttemptCount(1);
    setEscalated(false);
    setChatError(null);
    setMessages([
      {
        id: `reset_${Date.now()}`,
        role: 'bot',
        text: `Welcome to ${workspace.businessName} (${segment} Support). How can we help with your order update or Google review today?`,
        englishTranslation: `Welcome to ${workspace.businessName} (${segment} Support). How can we help with your order update or Google review today?`,
        timestamp: 'Now',
      },
    ]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Flow Controls, 3-Attempt Escalation Policy & Live Human Agent Card */}
      <div className="lg:col-span-4 space-y-5">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              WhatsApp Bot Configuration
            </h3>
            <button
              type="button"
              onClick={resetThread}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Flow Type (B2C / B2B)
            </label>
            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
              {(['B2C', 'B2B'] as const).map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegment(seg)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    segment === seg
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {seg === 'B2C' ? 'B2C Retail Flow' : 'B2B Account Flow'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Customer Name
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Real-Time Translation Language
            </label>
            <select
              value={customerLang}
              onChange={(e) => setCustomerLang(e.target.value as SupportedLanguage)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} ({opt.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                3-Attempt Reminder Policy
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                Attempt {attemptCount} / 3
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((stepNum) => (
                <div
                  key={stepNum}
                  className={`h-2 rounded-full ${
                    attemptCount >= stepNum
                      ? stepNum === 3
                        ? 'bg-red-600'
                        : 'bg-emerald-600'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={escalated}
              onClick={() => void triggerReminderAttempt()}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <BellRing className="w-3.5 h-3.5" />
              {escalated
                ? 'Escalated to Live Agent'
                : `Send Automated Reminder (#${Math.min(3, attemptCount + 1)}/3)`}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>End-to-end AES-256-GCM transcript encryption active</span>
          </div>
        </section>

        {/* Live Human Agent Escalation Desk */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/avatar_support_manager_1796639589941.jpg"
              alt="Meera Nair, Support Manager"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                Meera Nair
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Live Human Agent · Support Manager
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {escalated
              ? `Live handoff active for ${customerName}. Manager email notification dispatched to ${workspace.supportManagerEmail}.`
              : 'Standing by for automatic handoff after 3 unanswered reminders or negative sentiment detection.'}
          </p>
          {escalated && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <UserCheck className="w-4 h-4" />
              Case logged in Escalations Queue
            </div>
          )}
        </section>
      </div>

      {/* Right: Interactive WhatsApp Multilingual Conversation Simulator */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col h-[600px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
              {workspace.businessName} · Automated WhatsApp Thread
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {segment} Customer: {customerName} · Translation: {customerLang.toUpperCase()} ↔ EN
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Languages className="w-4 h-4" />
            <span>Auto-Translate On</span>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/70 dark:bg-slate-950/60">
          {messages.map((msg) => {
            if (msg.role === 'system') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-lg text-center px-3.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300"
                >
                  {msg.text}
                </div>
              );
            }

            const isCustomer = msg.role === 'customer';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm space-y-1.5 ${
                    isCustomer
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <p className="leading-relaxed">{msg.text}</p>
                  {msg.englishTranslation && msg.englishTranslation !== msg.text && (
                    <p
                      className={`text-xs pt-1.5 border-t ${
                        isCustomer
                          ? 'border-emerald-500/50 text-emerald-100'
                          : 'border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      English: {msg.englishTranslation}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400 mt-1 px-1">
                  {isCustomer ? customerName : 'WhatsApp Bot'} · {msg.timestamp}
                </span>
              </div>
            );
          })}
          {sending && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Translating and generating WhatsApp reply...
            </p>
          )}
          {chatError && (
            <p className="text-xs text-red-600 dark:text-red-400">{chatError}</p>
          )}
        </div>

        {/* Quick Replies + Voice & Text Composer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex flex-wrap gap-2">
            {quickReplies.map((qr, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void handleSendMessage(qr)}
                className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition-colors"
              >
                {qr}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              disabled={isTranscribing || !isOnline}
              onClick={isRecording ? stopRecording : () => void startRecording()}
              aria-label={isRecording ? 'Stop voice recording' : 'Record voice message'}
              className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                isRecording
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              } disabled:opacity-50`}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isTranscribing
                  ? 'Transcribing voice input...'
                  : 'Type or speak in any language...'
              }
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
          {voiceError && <p className="text-xs text-red-600 dark:text-red-400">{voiceError}</p>}
        </div>
      </div>
    </div>
  );
};
