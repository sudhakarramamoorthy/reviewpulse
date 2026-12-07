import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Database,
  Download,
  FileSpreadsheet,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  CustomerRecord,
  DashboardWidgetKey,
  EscalationCase,
  ForecastResult,
  ReviewItem,
  SupportedLanguage,
  Workspace,
} from '../types';
import { t } from '../i18n';
import { formatTimestamp } from '../lib/firestoreService';

interface Props {
  workspace: Workspace;
  reviews: ReviewItem[];
  customers: CustomerRecord[];
  escalations: EscalationCase[];
  language: SupportedLanguage;
  forecast: ForecastResult | null;
  forecastLoading: boolean;
  forecastError: string | null;
  onRunForecast: () => void;
  onSeedSampleData: () => Promise<void>;
  onNavigateToBilling: () => void;
  onNavigateToCapture: () => void;
  isSeeding: boolean;
}

const DEFAULT_WIDGETS: { key: DashboardWidgetKey; label: string }[] = [
  { key: 'sentiment_trend', label: 'Real-Time Sentiment & Rating Trend' },
  { key: 'ml_forecast', label: 'ML Sentiment Forecast & Sudden-Shift Alerts' },
  { key: 'rating_distribution', label: 'Star Rating Distribution' },
  { key: 'language_channel', label: 'Multilingual & Channel Breakdown' },
  { key: 'recent_reviews', label: 'Recent Multilingual Customer Feedback' },
  { key: 'escalation_watch', label: 'Support Manager Escalation Watchlist' },
];

export const AnalyticsDashboard: React.FC<Props> = ({
  workspace,
  reviews,
  customers,
  escalations,
  language,
  forecast,
  forecastLoading,
  forecastError,
  onRunForecast,
  onSeedSampleData,
  onNavigateToBilling,
  onNavigateToCapture,
  isSeeding,
}) => {
  const [widgetOrder, setWidgetOrder] = useState<DashboardWidgetKey[]>(
    DEFAULT_WIDGETS.map((w) => w.key)
  );
  const [hiddenWidgets, setHiddenWidgets] = useState<Set<DashboardWidgetKey>>(new Set());
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [segmentFilter, setSegmentFilter] = useState<'ALL' | 'B2C' | 'B2B'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (segmentFilter !== 'ALL' && r.customerSegment !== segmentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q) ||
          r.translatedComment.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reviews, segmentFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = filteredReviews.length;
    const avgRating = total
      ? filteredReviews.reduce((acc, r) => acc + r.rating, 0) / total
      : 0;
    const postedGoogle = filteredReviews.filter((r) => r.postedToGoogle).length;
    const conversionRate = total ? Math.round((postedGoogle / total) * 100) : 0;
    const pendingFollowUps = customers.filter(
      (c) => c.status === 'pending' || c.status === 'reminded'
    ).length;
    const openEscalations = escalations.filter((e) => e.status !== 'resolved').length;
    const avgSentimentPct = total
      ? Math.round(
          ((filteredReviews.reduce((acc, r) => acc + r.sentimentScore, 0) / total + 1) / 2) *
            100
        )
      : 0;

    return { total, avgRating, conversionRate, pendingFollowUps, openEscalations, avgSentimentPct };
  }, [filteredReviews, customers, escalations]);

  const trendData = useMemo(() => {
    const ordered = [...filteredReviews].reverse();
    if (ordered.length === 0) {
      return [
        { label: 'Week 1', rating: 4.1, sentiment: 76 },
        { label: 'Week 2', rating: 4.3, sentiment: 81 },
        { label: 'Week 3', rating: 4.2, sentiment: 79 },
        { label: 'Week 4', rating: 4.5, sentiment: 86 },
      ];
    }
    return ordered.slice(-12).map((r, i) => ({
      label: `#${i + 1} ${r.customerName.split(' ')[0]}`,
      rating: r.rating,
      sentiment: Math.round(((r.sentimentScore + 1) / 2) * 100),
    }));
  }, [filteredReviews]);

  const ratingDistData = useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => ({
      star: `${star} Star`,
      count: filteredReviews.filter((r) => Math.round(r.rating) === star).length,
    }));
  }, [filteredReviews]);

  const languageBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of filteredReviews) {
      const key = (r.language || 'en').toUpperCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([lang, count]) => ({ lang, count }));
  }, [filteredReviews]);

  const toggleWidget = (key: DashboardWidgetKey) => {
    setHiddenWidgets((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const moveWidget = (key: DashboardWidgetKey, dir: -1 | 1) => {
    setWidgetOrder((prev) => {
      const idx = prev.indexOf(key);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const exportMonthlyCsv = () => {
    const headers = [
      'Date',
      'Customer',
      'Segment',
      'Rating',
      'Language',
      'Sentiment Score',
      'Sentiment Label',
      'Channel',
      'Posted to Google',
      'Resolution Status',
      'Original Comment',
      'English Translation',
      'Improvement Category',
    ];
    const escapeCell = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredReviews.map((r) =>
      [
        formatTimestamp(r.createdAt),
        r.customerName,
        r.customerSegment,
        r.rating,
        r.language,
        r.sentimentScore,
        r.sentimentLabel,
        r.channel,
        r.postedToGoogle ? 'Yes' : 'No',
        r.resolutionStatus,
        r.comment,
        r.translatedComment,
        r.improvementCategory,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulserate-monthly-report-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportMonthlyJson = () => {
    const payload = {
      businessName: workspace.businessName,
      plan: workspace.plan,
      generatedAt: new Date().toISOString(),
      kpis: metrics,
      forecast,
      reviews: filteredReviews.map((r) => ({
        ...r,
        createdAt: formatTimestamp(r.createdAt),
      })),
      openEscalations: escalations.filter((e) => e.status !== 'resolved'),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulserate-monthly-report-${new Date().toISOString().slice(0, 7)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderWidget = (key: DashboardWidgetKey) => {
    if (hiddenWidgets.has(key)) return null;

    if (key === 'sentiment_trend') {
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Real-Time Satisfaction &amp; Sentiment Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sentiment index (0–100) across recent B2C &amp; B2B interactions
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              Sentiment Index: {metrics.avgSentimentPct}/100
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="sentimentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sentiment"
                  name="Sentiment Index"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#sentimentFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      );
    }

    if (key === 'ml_forecast') {
      const isPro = workspace.plan === 'pro' && workspace.subscriptionStatus === 'active';
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                ML Sentiment Forecast &amp; Sudden-Shift Alerts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Predicts 30-day rating trajectory and flags sudden drops before Google ratings decline
              </p>
            </div>
            {isPro ? (
              <button
                type="button"
                disabled={forecastLoading}
                onClick={onRunForecast}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                {forecastLoading ? 'Forecasting...' : t(language, 'runForecast')}
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateToBilling}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0"
              >
                Upgrade to Pro (₹2,000/mo)
              </button>
            )}
          </div>

          {!isPro && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300">
              Predictive ML sentiment forecasting and sudden-shift alerting are included in the Pro Plan (₹2,000/month). Upgrade in Plan &amp; Billing to unlock live forecasting.
            </div>
          )}

          {forecastError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {forecastError}
            </div>
          )}

          {isPro && forecast && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="pt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">30-Day Predicted Rating</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {forecast.predictedAvgRating30d?.toFixed(2) ?? '4.50'} / 5.0
                  </p>
                </div>
                <div className="pt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Forecast Sentiment Index</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {Math.round(forecast.predictedSentimentIndex ?? 82)} / 100
                  </p>
                </div>
                <div className="pt-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Model Confidence</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {Math.round(forecast.confidencePercent ?? 88)}%
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {forecast.summary}
              </p>

              {forecast.forecastSeries?.length > 0 && (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={forecast.forecastSeries} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          color: '#f8fafc',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="predictedRating" name="Predicted Stars" fill="#0f766e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {forecast.shiftAlerts?.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Detected Sentiment Shift Alerts
                  </p>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {forecast.shiftAlerts.map((alert, idx) => (
                      <div key={idx} className="py-2.5 flex items-start justify-between gap-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 ${
                                alert.severity === 'high'
                                  ? 'text-red-600 dark:text-red-400'
                                  : alert.severity === 'medium'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            />
                            <span>{alert.title}</span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {alert.triggerTheme} · {alert.deltaDescription}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            Action: {alert.recommendedAction}
                          </p>
                        </div>
                        <span className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400 shrink-0">
                          {alert.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {isPro && !forecast && !forecastLoading && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-600 dark:text-slate-300">
              Click <strong className="font-semibold text-slate-900 dark:text-slate-100">{t(language, 'runForecast')}</strong> to analyze your current reviews and generate 30-day predicted ratings with sudden-shift alerts.
            </div>
          )}
        </section>
      );
    }

    if (key === 'rating_distribution') {
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Star Rating Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown of captured ratings (4–5★ routed to Google, 1–2★ routed to improvement escalation)
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratingDistData} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="star" width={54} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Reviews" fill="#059669" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      );
    }

    if (key === 'language_channel') {
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Multilingual &amp; Segment Mix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Volume by detected feedback language across WhatsApp and mobile links
            </p>
          </div>
          {languageBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No multilingual feedback captured yet.
            </p>
          ) : (
            <div className="space-y-3">
              {languageBreakdown.map((item) => {
                const pct = metrics.total ? Math.round((item.count / metrics.total) * 100) : 0;
                return (
                  <div key={item.lang} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Language: {item.lang}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (key === 'recent_reviews') {
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 lg:col-span-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Recent Multilingual Customer Feedback
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Original customer comments paired with automatic English translation and Google sync state
              </p>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer or comment..."
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-56"
            />
          </div>

          {filteredReviews.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No reviews recorded yet. Capture a live review via WhatsApp or load sample MSME records.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onNavigateToCapture}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                >
                  Open Mobile Review Form
                </button>
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => void onSeedSampleData()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Database className="w-3.5 h-3.5" />
                  {isSeeding ? 'Loading Sample Data...' : 'Load Sample MSME Data'}
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Customer</th>
                    <th className="py-2.5 pr-4 font-medium">Rating</th>
                    <th className="py-2.5 pr-4 font-medium">Feedback &amp; Translation</th>
                    <th className="py-2.5 pr-4 font-medium">Channel</th>
                    <th className="py-2.5 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredReviews.slice(0, 12).map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors align-top"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {r.customerName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {r.customerSegment} · {r.language.toUpperCase()} · {formatTimestamp(r.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            r.rating >= 4
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : r.rating === 3
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {r.rating.toFixed(1)} ★
                        </span>
                      </td>
                      <td className="py-3 pr-4 max-w-md space-y-1">
                        <p className="text-slate-800 dark:text-slate-200 leading-snug">
                          {r.comment || 'Rating submitted without text comment.'}
                        </p>
                        {r.translatedComment && r.translatedComment !== r.comment && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            English: {r.translatedComment}
                          </p>
                        )}
                        {r.lowRatingFollowUpSubmitted && r.improvementDetails && (
                          <p className="text-xs text-red-700 dark:text-red-400">
                            Improvement context ({r.improvementCategory}): {r.improvementDetails}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {r.channel.replace('_', ' ')}
                        {r.postedToGoogle ? ' · Posted to Google' : ''}
                      </td>
                      <td className="py-3 text-right text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            r.resolutionStatus === 'escalated'
                              ? 'text-red-600 dark:text-red-400'
                              : r.resolutionStatus === 'resolved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {r.resolutionStatus === 'escalated'
                            ? 'Escalated'
                            : r.resolutionStatus === 'resolved'
                            ? 'Resolved'
                            : 'Open'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      );
    }

    if (key === 'escalation_watch') {
      return (
        <section
          key={key}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Support Manager Escalation Watchlist
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Triggered automatically by low-satisfaction feedback forms or after 3 unanswered WhatsApp reminders
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {metrics.openEscalations} active
            </span>
          </div>
          {escalations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No escalated cases. Low ratings (1–2★) or 3-attempt reminder timeouts will appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {escalations.slice(0, 6).map((esc) => (
                <div key={esc.id} className="py-3 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {esc.customerName} · {esc.segment} ·{' '}
                      <span className="text-red-600 dark:text-red-400">
                        {esc.reason === 'low_rating'
                          ? `Low Satisfaction (${esc.rating}★)`
                          : esc.reason === 'three_reminders_exceeded'
                          ? '3 Reminders Reached — Human Handoff'
                          : 'Chatbot Live Agent Escalation'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {esc.improvementCategory ? `${esc.improvementCategory}: ` : ''}
                      {esc.improvementContext}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Manager notified: {esc.managerEmail} · Assigned: {esc.assignedAgent}
                    </p>
                  </div>
                  <span className="text-xs font-mono uppercase text-slate-600 dark:text-slate-300">
                    {esc.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Segment Filter + Customizer + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {(['ALL', 'B2C', 'B2B'] as const).map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                segmentFilter === seg
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {seg === 'ALL' ? 'All Segments' : seg}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reviews.length === 0 && (
            <button
              type="button"
              disabled={isSeeding}
              onClick={() => void onSeedSampleData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              {isSeeding ? 'Loading...' : 'Load Sample MSME Data'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCustomizer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t(language, 'customizeWidgets')}
          </button>
          <button
            type="button"
            onClick={exportMonthlyCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {t(language, 'exportCsv')}
          </button>
          <button
            type="button"
            onClick={exportMonthlyJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-emerald-600 text-white hover:opacity-90 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {t(language, 'exportJson')}
          </button>
        </div>
      </div>

      {/* Customizable Widgets Panel */}
      {showCustomizer && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
              Dashboard Widget Layout &amp; Visibility
            </h4>
            <button
              type="button"
              onClick={() => {
                setWidgetOrder(DEFAULT_WIDGETS.map((w) => w.key));
                setHiddenWidgets(new Set());
              }}
              className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Reset default order
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {widgetOrder.map((key, index) => {
              const meta = DEFAULT_WIDGETS.find((w) => w.key === key);
              const visible = !hiddenWidgets.has(key);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <label className="flex items-center gap-2 cursor-pointer truncate">
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={() => toggleWidget(key)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    <span className="text-slate-800 dark:text-slate-200 truncate">
                      {meta?.label}
                    </span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveWidget(key, -1)}
                      aria-label={`Move ${meta?.label} up`}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === widgetOrder.length - 1}
                      onClick={() => moveWidget(key, 1)}
                      aria-label={`Move ${meta?.label} down`}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4-Column Full-Width KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'avgRating')}</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.avgRating > 0 ? metrics.avgRating.toFixed(2) : '—'}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {metrics.total} reviews
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'conversionRate')}</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {metrics.conversionRate}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {workspace.whatsappLinksSent} sent
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'pendingReminders')}</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
              {metrics.pendingFollowUps}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">3-attempt cap</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'openEscalations')}</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
              {metrics.openEscalations}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Manager alerted</span>
          </div>
        </div>
      </div>

      {/* Ordered Customizable Widget Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {widgetOrder.map((widgetKey) => renderWidget(widgetKey))}
      </div>
    </div>
  );
};
