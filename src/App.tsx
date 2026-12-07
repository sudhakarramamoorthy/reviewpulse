import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  Bot,
  Calendar,
  CreditCard,
  Globe,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RefreshCw,
  Sun,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  AppointmentItem,
  BillingLogItem,
  CrmIntegrationItem,
  CustomerRecord,
  CustomerSegment,
  EscalationCase,
  ForecastResult,
  NavSection,
  PaymentGateway,
  PlanTier,
  ReviewItem,
  SupportedLanguage,
  Workspace,
} from './types';
import { LANGUAGE_OPTIONS, t } from './i18n';
import {
  clearOfflineQueue,
  enqueueOfflineReview,
  getOfflineQueue,
  OfflineQueuedReview,
  useOnlineStatus,
} from './lib/offlineQueue';
import {
  createAppointment,
  createBillingLog,
  createCustomer,
  createEscalation,
  createOrUpdateCrmIntegration,
  createReview,
  deleteAppointment,
  ensureWorkspace,
  formatTimestamp,
  incrementWorkspaceUsage,
  seedSampleMsmeData,
  updateAppointmentStatus,
  updateCustomerReminder,
  updateEscalationStatus,
  updateWorkspaceProfile,
  updateWorkspaceSubscription,
} from './lib/firestoreService';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { WhatsAppCaptureView } from './components/WhatsAppCaptureView';
import { WhatsAppChatbotView } from './components/WhatsAppChatbotView';
import { CrmAndRemindersView } from './components/CrmAndRemindersView';
import { CalendarSyncView } from './components/CalendarSyncView';
import { SubscriptionBillingView } from './components/SubscriptionBillingView';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [escalations, setEscalations] = useState<EscalationCase[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [crmIntegrations, setCrmIntegrations] = useState<CrmIntegrationItem[]>([]);
  const [billingLogs, setBillingLogs] = useState<BillingLogItem[]>([]);

  const [activeNav, setActiveNav] = useState<NavSection>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('review=')) {
      return 'capture';
    }
    return 'dashboard';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('pulserate_theme') === 'dark';
  });
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const isOnline = useOnlineStatus(simulatedOffline);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedReview[]>(() => getOfflineQueue());
  const [syncingOffline, setSyncingOffline] = useState(false);

  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 4000);
  }, []);

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('pulserate_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('pulserate_theme', 'light');
    }
  }, [darkMode]);

  // Listen for Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Bootstrap workspace & subscribe to Firestore collections when signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) {
      setWorkspace(null);
      setReviews([]);
      setCustomers([]);
      setEscalations([]);
      setAppointments([]);
      setCrmIntegrations([]);
      setBillingLogs([]);
      return;
    }

    let cancelled = false;
    void ensureWorkspace(uid, user.email || '', user.displayName || '').then((ws) => {
      if (!cancelled) {
        setWorkspace(ws);
        setLanguage(ws.defaultLanguage || 'en');
      }
    });

    const unsubWs = onSnapshot(
      doc(db, 'workspaces', uid),
      (snap) => {
        if (snap.exists()) {
          setWorkspace({ id: snap.id, ...(snap.data() as Omit<Workspace, 'id'>) });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `workspaces/${uid}`)
    );

    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), where('ownerId', '==', uid), limit(60)),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }))
          .sort((a, b) => formatTimestamp(b.createdAt).localeCompare(formatTimestamp(a.createdAt)));
        setReviews(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'customers'), where('ownerId', '==', uid), limit(60)),
      (snap) => {
        setCustomers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
    );

    const unsubEscalations = onSnapshot(
      query(collection(db, 'escalations'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setEscalations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EscalationCase, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'escalations')
    );

    const unsubAppts = onSnapshot(
      query(collection(db, 'appointments'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setAppointments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppointmentItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    const unsubCrm = onSnapshot(
      query(collection(db, 'crmIntegrations'), where('ownerId', '==', uid), limit(20)),
      (snap) => {
        setCrmIntegrations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CrmIntegrationItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'crmIntegrations')
    );

    const unsubBilling = onSnapshot(
      query(collection(db, 'billingLogs'), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        setBillingLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BillingLogItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'billingLogs')
    );

    return () => {
      cancelled = true;
      unsubWs();
      unsubReviews();
      unsubCustomers();
      unsubEscalations();
      unsubAppts();
      unsubCrm();
      unsubBilling();
    };
  }, [authReady, uid, user]);

  // Flush offline queued reviews automatically when back online
  const syncOfflineQueueNow = useCallback(async () => {
    if (!uid || !workspace || offlineQueue.length === 0 || !isOnline || syncingOffline) return;
    setSyncingOffline(true);
    try {
      for (const item of offlineQueue) {
        const sentimentScore = item.rating >= 4 ? 0.8 : item.rating === 3 ? 0.1 : -0.7;
        const sentimentLabel = item.rating >= 4 ? 'positive' : item.rating === 3 ? 'neutral' : 'negative';
        await createReview(uid, {
          customerName: item.customerName,
          customerSegment: item.customerSegment,
          rating: item.rating,
          comment: item.comment,
          translatedComment: item.comment,
          language: item.language,
          sentimentScore,
          sentimentLabel,
          channel: 'offline_sync',
          postedToGoogle: item.rating >= 4,
          lowRatingFollowUpSubmitted: item.rating <= 2 && Boolean(item.improvementDetails),
          improvementCategory: item.improvementCategory,
          improvementDetails: item.improvementDetails,
          resolutionStatus: item.rating <= 2 ? 'escalated' : 'resolved',
        });

        if (item.rating <= 2) {
          await createEscalation(uid, {
            customerName: item.customerName,
            segment: item.customerSegment,
            reason: 'low_rating',
            rating: item.rating,
            improvementCategory: item.improvementCategory || 'Offline Low Rating',
            improvementContext: item.improvementDetails || item.comment || 'Low rating captured offline.',
            managerNotified: true,
            managerEmail: workspace.supportManagerEmail,
            assignedAgent: 'Meera Nair',
            status: 'open',
          });
        }
      }
      clearOfflineQueue();
      setOfflineQueue([]);
      showToast(`Synced ${offlineQueue.length} offline feedback item(s) to cloud.`);
    } finally {
      setSyncingOffline(false);
    }
  }, [uid, workspace, offlineQueue, isOnline, syncingOffline, showToast]);

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && uid && workspace) {
      void syncOfflineQueueNow();
    }
  }, [isOnline, offlineQueue.length, uid, workspace, syncOfflineQueueNow]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleRunForecast = async () => {
    if (!workspace || !uid) return;
    setForecastError(null);
    if (!isOnline) {
      setForecastError('ML sentiment forecasting requires an active internet connection.');
      return;
    }
    setForecastLoading(true);
    try {
      const resp = await fetch('/api/ai/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: workspace.businessName,
          reviews: reviews.slice(0, 40).map((r) => ({
            rating: r.rating,
            sentimentScore: r.sentimentScore,
            customerSegment: r.customerSegment,
            language: r.language,
            comment: r.translatedComment || r.comment,
            dateLabel: formatTimestamp(r.createdAt),
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'Failed to generate ML sentiment forecast.');
      }
      setForecast(data as ForecastResult);
      await incrementWorkspaceUsage(uid, workspace, { aiForecastsRun: 1 });
      showToast('ML sentiment forecast updated.');
    } catch (err) {
      setForecastError(err instanceof Error ? err.message : 'Forecast failed.');
    } finally {
      setForecastLoading(false);
    }
  };

  const handleSubmitMobileReview = async (payload: {
    customerName: string;
    customerSegment: CustomerSegment;
    rating: number;
    comment: string;
    language: SupportedLanguage;
    improvementCategory: string;
    improvementDetails: string;
  }) => {
    if (!uid || !workspace) {
      return { reviewId: '', postedOffline: true };
    }

    if (!isOnline) {
      const queued: OfflineQueuedReview = {
        id: `off_${Date.now()}`,
        ...payload,
        queuedAt: new Date().toISOString(),
      };
      const nextQueue = enqueueOfflineReview(queued);
      setOfflineQueue(nextQueue);
      showToast('Saved locally in Offline Queue. Will sync automatically when online.');
      return { reviewId: queued.id, postedOffline: true };
    }

    let translatedComment = payload.comment;
    let sentimentScore = payload.rating >= 4 ? 0.85 : payload.rating === 3 ? 0.1 : -0.75;
    let sentimentLabel: 'positive' | 'neutral' | 'negative' =
      payload.rating >= 4 ? 'positive' : payload.rating === 3 ? 'neutral' : 'negative';
    let suggestedReply: string | undefined;

    try {
      const aiRes = await fetch('/api/ai/analyze-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment: payload.comment,
          rating: payload.rating,
          language: payload.language,
        }),
      });
      if (aiRes.ok) {
        const aiData = await aiRes.json();
        if (aiData.translatedComment) translatedComment = aiData.translatedComment;
        if (typeof aiData.sentimentScore === 'number') sentimentScore = aiData.sentimentScore;
        if (['positive', 'neutral', 'negative'].includes(aiData.sentimentLabel)) {
          sentimentLabel = aiData.sentimentLabel;
        }
        suggestedReply = aiData.suggestedReply;
      }
    } catch {
      // Proceed with rating-derived sentiment if AI analysis is unreachable
    }

    const reviewId = await createReview(uid, {
      customerName: payload.customerName,
      customerSegment: payload.customerSegment,
      rating: payload.rating,
      comment: payload.comment,
      translatedComment,
      language: payload.language,
      sentimentScore,
      sentimentLabel,
      channel: 'whatsapp',
      postedToGoogle: payload.rating >= 4,
      lowRatingFollowUpSubmitted: payload.rating <= 2 && Boolean(payload.improvementDetails),
      improvementCategory: payload.improvementCategory,
      improvementDetails: payload.improvementDetails,
      resolutionStatus: payload.rating <= 2 ? 'escalated' : 'resolved',
    });

    if (payload.rating <= 2) {
      await createEscalation(uid, {
        customerName: payload.customerName,
        segment: payload.customerSegment,
        reason: 'low_rating',
        rating: payload.rating,
        improvementCategory: payload.improvementCategory || 'Service Quality',
        improvementContext: payload.improvementDetails || payload.comment || 'Low customer satisfaction reported.',
        managerNotified: true,
        managerEmail: workspace.supportManagerEmail,
        assignedAgent: 'Meera Nair',
        status: 'open',
      });

      void fetch('/api/notifications/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'support_manager_escalation',
          recipientEmail: workspace.supportManagerEmail,
          subject: `[Escalation Alert] ${payload.rating}★ Low Rating from ${payload.customerName}`,
          summary: `${payload.improvementCategory}: ${payload.improvementDetails || payload.comment}`,
        }),
      });
      showToast(`Support Manager (${workspace.supportManagerEmail}) notified of low-rating feedback.`);
    } else {
      showToast('Review captured and synced to Analytics.');
    }

    return { reviewId, postedOffline: false, suggestedReply };
  };

  const navItems: { key: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: t(language, 'navDashboard'), icon: BarChart3 },
    { key: 'capture', label: t(language, 'navCapture'), icon: MessageSquare },
    { key: 'chatbot', label: t(language, 'navChatbot'), icon: Bot },
    { key: 'crm', label: t(language, 'navCrm'), icon: Users },
    { key: 'calendar', label: t(language, 'navCalendar'), icon: Calendar },
    { key: 'billing', label: t(language, 'navBilling'), icon: CreditCard },
  ];

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm">
        Loading PulseRate MSME...
      </div>
    );
  }

  // Clean Google Sign-In Landing Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap shrink-0">
            PulseRate MSME
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Interface language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  MSME Reputation &amp; WhatsApp Review Suite · B2C &amp; B2B
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display leading-tight">
                  {t(language, 'signInTitle')}
                </h1>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {t(language, 'signInSubtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                <div>
                  <strong className="block text-slate-900 dark:text-slate-100">WhatsApp 1-Tap Reviews</strong>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Mobile-first ratings, voice input, and automatic low-score escalation forms.
                  </span>
                </div>
                <div>
                  <strong className="block text-slate-900 dark:text-slate-100">ML Sentiment Forecast</strong>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Detect sudden satisfaction shifts and sync encrypted trends with your CRM.
                  </span>
                </div>
                <div>
                  <strong className="block text-slate-900 dark:text-slate-100">3x Reminder Escalation</strong>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Multilingual B2C/B2B WhatsApp chatbot escalates to live human agents after 3 attempts.
                  </span>
                </div>
                <div>
                  <strong className="block text-slate-900 dark:text-slate-100">Transparent INR Plans</strong>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Basic ₹500/mo or Pro ₹2,000/mo via Razorpay &amp; Stripe with offline PWA sync.
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {signingIn ? 'Signing in...' : t(language, 'signInGoogle')}
                </button>
                {authError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{authError}</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 relative min-h-[280px]">
              <img
                src="/src/assets/images/msme_business_banner_1796639588451.jpg"
                alt="MSME storefront customer interaction"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent p-6 flex flex-col justify-end">
                <p className="text-xs font-mono text-emerald-300">Offline-Ready PWA · AES-256-GCM</p>
                <p className="text-lg font-semibold text-white font-display mt-1">
                  Built for high-conversion MSME customer engagement
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-14 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="text-base font-bold tracking-tight font-display text-slate-900 dark:text-slate-100 whitespace-nowrap">
            PulseRate MSME
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveNav(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {workspace && (
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {workspace.businessName}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {workspace.plan === 'pro' ? 'Pro · ₹2,000/mo' : 'Basic · ₹500/mo'}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSimulatedOffline((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              )}
              {isOnline ? 'Online Mode' : 'Offline Mode'}
            </span>
            <span className="text-[11px] text-slate-500">
              {simulatedOffline ? 'Resume' : 'Test'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t(language, 'signOut')}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-base font-bold font-display">PulseRate MSME</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setSimulatedOffline((v) => !v)}
                className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-left"
              >
                {isOnline ? 'Switch to Offline Test Mode' : 'Reconnect Online'}
              </button>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full py-2 px-3 rounded-lg text-xs text-slate-600 dark:text-slate-400 text-left"
              >
                {t(language, 'signOut')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Slim Top Bar (56px, <=15% mobile sticky cap) */}
        <header className="h-14 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                {workspace?.businessName || 'Workspace'} /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 font-display truncate">
                {navItems.find((i) => i.key === activeNav)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton />

            <div className="inline-flex items-center gap-1.5 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-950">
              <Globe className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
              <select
                aria-label="Select application language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="text-xs bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option
                    key={opt.code}
                    value={opt.code}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label="Toggle light or dark theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Offline Connectivity & Sync Queue Banner */}
        {(!isOnline || offlineQueue.length > 0) && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                {!isOnline
                  ? t(language, 'offlineBanner')
                  : `${offlineQueue.length} offline review(s) ready to sync.`}
              </span>
            </div>
            {isOnline && offlineQueue.length > 0 && (
              <button
                type="button"
                disabled={syncingOffline}
                onClick={() => void syncOfflineQueueNow()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-600 text-white font-medium hover:bg-amber-700"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingOffline ? 'animate-spin' : ''}`} />
                {t(language, 'syncNow')}
              </button>
            )}
          </div>
        )}

        {/* Toast feedback */}
        {toastMessage && (
          <div className="fixed bottom-4 right-4 z-50 max-w-md px-4 py-3 rounded-xl bg-slate-900 dark:bg-emerald-700 text-white text-xs font-medium shadow-lg">
            {toastMessage}
          </div>
        )}

        {/* Active Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!workspace ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              Initializing MSME workspace...
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && (
                <AnalyticsDashboard
                  workspace={workspace}
                  reviews={reviews}
                  customers={customers}
                  escalations={escalations}
                  language={language}
                  forecast={forecast}
                  forecastLoading={forecastLoading}
                  forecastError={forecastError}
                  onRunForecast={() => void handleRunForecast()}
                  onSeedSampleData={async () => {
                    if (!uid) return;
                    setIsSeeding(true);
                    try {
                      await seedSampleMsmeData(uid, workspace.supportManagerEmail);
                      showToast('Sample MSME reviews, customers, and CRM connector loaded.');
                    } finally {
                      setIsSeeding(false);
                    }
                  }}
                  onNavigateToBilling={() => setActiveNav('billing')}
                  onNavigateToCapture={() => setActiveNav('capture')}
                  isSeeding={isSeeding}
                />
              )}

              {activeNav === 'capture' && (
                <WhatsAppCaptureView
                  workspace={workspace}
                  language={language}
                  isOnline={isOnline}
                  onSendWhatsAppLink={async (phone, name, segment) => {
                    if (!uid) return;
                    await incrementWorkspaceUsage(uid, workspace, { whatsappLinksSent: 1 });
                    const exists = customers.some((c) => c.phone === phone);
                    if (!exists) {
                      await createCustomer(uid, {
                        name,
                        company: segment === 'B2B' ? `${name} Co.` : 'Retail Customer',
                        segment,
                        phone,
                        email: '',
                        language,
                        crmSource: 'direct',
                        satisfactionScore: 0,
                        reminderCount: 1,
                        status: 'reminded',
                        encryptedTag: 'AES256GCM:whatsapp_invite',
                      });
                    }
                  }}
                  onSubmitMobileReview={handleSubmitMobileReview}
                  onVoiceTranscribedUsage={() => {
                    if (uid) {
                      void incrementWorkspaceUsage(uid, workspace, { voiceTranscriptions: 1 });
                    }
                  }}
                  onUpdateBusinessGoogleLink={async (googleUrl, businessName, managerEmail) => {
                    if (!uid) return;
                    await updateWorkspaceProfile(uid, {
                      ...workspace,
                      googleReviewUrl: googleUrl,
                      businessName,
                      supportManagerEmail: managerEmail,
                    });
                    showToast('Business routing settings updated.');
                  }}
                />
              )}

              {activeNav === 'chatbot' && (
                <WhatsAppChatbotView
                  workspace={workspace}
                  isOnline={isOnline}
                  onEscalateToHuman={async (payload) => {
                    if (!uid) return;
                    await createEscalation(uid, {
                      customerName: payload.customerName,
                      segment: payload.segment,
                      reason: payload.reason,
                      rating: 2,
                      improvementCategory: 'Automated WhatsApp Escalation',
                      improvementContext: payload.context,
                      managerNotified: true,
                      managerEmail: workspace.supportManagerEmail,
                      assignedAgent: 'Meera Nair',
                      status: 'open',
                    });
                    void fetch('/api/notifications/dispatch', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        type: 'chatbot_human_handoff',
                        recipientEmail: workspace.supportManagerEmail,
                        subject: `[Live Handoff] ${payload.customerName} (${payload.segment}) escalated`,
                        summary: payload.context,
                      }),
                    });
                    showToast('Case escalated to live human agent Meera Nair.');
                  }}
                  onVoiceTranscribedUsage={() => {
                    if (uid) {
                      void incrementWorkspaceUsage(uid, workspace, { voiceTranscriptions: 1 });
                    }
                  }}
                />
              )}

              {activeNav === 'crm' && (
                <CrmAndRemindersView
                  workspace={workspace}
                  customers={customers}
                  escalations={escalations}
                  crmIntegrations={crmIntegrations}
                  isOnline={isOnline}
                  onAddCustomer={async (input) => {
                    if (!uid) return;
                    await createCustomer(uid, {
                      ...input,
                      satisfactionScore: 0,
                      reminderCount: 0,
                      status: 'pending',
                      encryptedTag: 'AES256GCM:pending_sync',
                    });
                    showToast(`${input.name} added to CRM & follow-up queue.`);
                  }}
                  onSendCustomerReminder={async (customer) => {
                    if (!uid) return;
                    const nextCount = Math.min(3, customer.reminderCount + 1);
                    const escalatedNow = nextCount >= 3;
                    await updateCustomerReminder(
                      customer.id,
                      nextCount,
                      escalatedNow ? 'escalated' : 'reminded'
                    );
                    await incrementWorkspaceUsage(uid, workspace, { whatsappLinksSent: 1 });

                    if (escalatedNow) {
                      await createEscalation(uid, {
                        customerName: customer.name,
                        segment: customer.segment,
                        reason: 'three_reminders_exceeded',
                        rating: customer.satisfactionScore || 0,
                        improvementCategory: '3 Reminder Attempts Exhausted',
                        improvementContext: `Customer ${customer.name} (${customer.phone}) did not complete feedback after 3 automated WhatsApp reminders. Escalated to live human agent.`,
                        managerNotified: true,
                        managerEmail: workspace.supportManagerEmail,
                        assignedAgent: 'Meera Nair',
                        status: 'open',
                      });
                      void fetch('/api/notifications/dispatch', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          type: 'three_reminders_escalation',
                          recipientEmail: workspace.supportManagerEmail,
                          subject: `[3x Reminder Escalation] ${customer.name} routed to human agent`,
                          summary: `Reached 3 automated reminders for ${customer.phone}.`,
                        }),
                      });
                      showToast(
                        `${customer.name} reached 3/3 reminders — escalated to live agent & manager notified.`
                      );
                    } else {
                      showToast(`Automated reminder #${nextCount}/3 sent to ${customer.name}.`);
                    }
                  }}
                  onUpdateEscalation={async (id, status, agent) => {
                    await updateEscalationStatus(id, status, agent);
                    showToast(`Escalation marked as ${status.replace('_', ' ')}.`);
                  }}
                  onRunCrmSync={async (provider, endpointUrl) => {
                    if (!uid) throw new Error('Not signed in');
                    const resp = await fetch('/api/crm/sync', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        provider,
                        endpointUrl,
                        dispatchLive: false,
                        records: customers.slice(0, 50).map((c) => ({
                          name: c.name,
                          segment: c.segment,
                          satisfactionScore: c.satisfactionScore,
                          status: c.status,
                        })),
                      }),
                    });
                    const data = await resp.json();
                    if (!resp.ok || data.error) {
                      throw new Error(data.error || 'CRM sync failed.');
                    }

                    const existingConn = crmIntegrations.find((c) => c.provider === provider);
                    await createOrUpdateCrmIntegration(uid, {
                      id: existingConn?.id,
                      provider,
                      endpointUrl,
                      status: 'connected',
                      syncedRecordsCount: (existingConn?.syncedRecordsCount || 0) + Math.max(1, data.syncedCount),
                      lastSyncLabel: 'Synced just now',
                    });
                    await incrementWorkspaceUsage(uid, workspace, { crmSyncsCount: 1 });
                    showToast(`Encrypted AES-256-GCM sync completed with ${provider.toUpperCase()}.`);
                    return {
                      cipherPreview: data.encryption.ciphertextPreview,
                      hmacSignature: data.encryption.hmacSignature,
                      syncedCount: data.syncedCount,
                    };
                  }}
                  onNavigateToBilling={() => setActiveNav('billing')}
                />
              )}

              {activeNav === 'calendar' && (
                <CalendarSyncView
                  appointments={appointments}
                  onCreateAppointment={async (input) => {
                    if (!uid) return;
                    await createAppointment(uid, {
                      ...input,
                      calendarSynced: false,
                      status: 'scheduled',
                    });
                    showToast('Appointment scheduled. Use Google Calendar or .ics sync to add to your calendar.');
                  }}
                  onUpdateStatus={async (id, status, synced) => {
                    await updateAppointmentStatus(id, status, synced);
                    showToast('Appointment updated.');
                  }}
                  onDelete={async (id) => {
                    await deleteAppointment(id);
                    showToast('Appointment removed.');
                  }}
                />
              )}

              {activeNav === 'billing' && (
                <SubscriptionBillingView
                  workspace={workspace}
                  billingLogs={billingLogs}
                  isOnline={isOnline}
                  onCheckoutPlan={async (plan: PlanTier, gateway: PaymentGateway) => {
                    if (!uid) throw new Error('Not signed in');
                    const resp = await fetch('/api/billing/checkout', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        plan,
                        gateway,
                        email: workspace.supportManagerEmail,
                        businessName: workspace.businessName,
                      }),
                    });
                    const data = await resp.json();
                    if (!resp.ok || data.error) {
                      throw new Error(data.error || 'Checkout failed.');
                    }

                    const nextRenewal =
                      data.nextRenewalDate ||
                      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

                    await updateWorkspaceSubscription(uid, {
                      plan,
                      subscriptionStatus: 'active',
                      paymentGateway: gateway,
                      renewalDate: nextRenewal,
                    });

                    await createBillingLog(uid, {
                      plan,
                      amountInr: plan === 'pro' ? 2000 : 500,
                      gateway,
                      eventType: plan === 'pro' ? 'plan_upgraded' : 'payment_success',
                      invoiceNumber: data.invoiceNumber,
                      emailSentTo: workspace.supportManagerEmail,
                      status: 'paid',
                    });

                    if (workspace.emailReceiptsEnabled) {
                      void fetch('/api/notifications/dispatch', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          type: 'payment_receipt',
                          recipientEmail: workspace.supportManagerEmail,
                          subject: `Payment Receipt ${data.invoiceNumber} — PulseRate ${plan.toUpperCase()}`,
                          summary: `₹${plan === 'pro' ? 2000 : 500} processed via ${gateway}. Next renewal: ${nextRenewal}.`,
                        }),
                      });
                    }

                    return {
                      mode: data.mode,
                      invoiceNumber: data.invoiceNumber,
                      orderId: data.orderId,
                    };
                  }}
                  onCancelSubscription={async () => {
                    if (!uid) return;
                    await updateWorkspaceSubscription(uid, {
                      plan: workspace.plan,
                      subscriptionStatus: 'cancelled',
                      paymentGateway: workspace.paymentGateway,
                      renewalDate: workspace.renewalDate,
                    });
                    await createBillingLog(uid, {
                      plan: workspace.plan,
                      amountInr: 0,
                      gateway: workspace.paymentGateway,
                      eventType: 'plan_cancelled',
                      invoiceNumber: `CXL-${Date.now().toString().slice(-6)}`,
                      emailSentTo: workspace.supportManagerEmail,
                      status: 'cancelled',
                    });
                  }}
                  onSendRenewalReminder={async () => {
                    if (!uid) return;
                    await fetch('/api/notifications/dispatch', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        type: 'renewal_reminder',
                        recipientEmail: workspace.supportManagerEmail,
                        subject: `Upcoming Renewal Reminder — PulseRate ${workspace.plan.toUpperCase()}`,
                        summary: `Your ₹${workspace.planPriceInr}/mo plan renews on ${workspace.renewalDate}.`,
                      }),
                    });
                    await createBillingLog(uid, {
                      plan: workspace.plan,
                      amountInr: workspace.planPriceInr,
                      gateway: workspace.paymentGateway,
                      eventType: 'renewal_reminder',
                      invoiceNumber: `RNW-${Date.now().toString().slice(-6)}`,
                      emailSentTo: workspace.supportManagerEmail,
                      status: 'sent',
                    });
                  }}
                  onUpdateNotificationPrefs={async (prefs) => {
                    if (!uid) return;
                    await updateWorkspaceProfile(uid, {
                      ...workspace,
                      ...prefs,
                    });
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
