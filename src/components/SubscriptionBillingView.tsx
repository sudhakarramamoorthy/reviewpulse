import React, { useState } from 'react';
import { Check, CreditCard, Mail, ShieldCheck, XCircle } from 'lucide-react';
import { BillingLogItem, PaymentGateway, PlanTier, Workspace } from '../types';
import { formatTimestamp } from '../lib/firestoreService';

interface Props {
  workspace: Workspace;
  billingLogs: BillingLogItem[];
  isOnline: boolean;
  onCheckoutPlan: (plan: PlanTier, gateway: PaymentGateway) => Promise<{
    mode: string;
    invoiceNumber: string;
    orderId: string;
  }>;
  onCancelSubscription: () => Promise<void>;
  onSendRenewalReminder: () => Promise<void>;
  onUpdateNotificationPrefs: (prefs: {
    emailReceiptsEnabled: boolean;
    renewalRemindersEnabled: boolean;
    managerEscalationAlertsEnabled: boolean;
  }) => Promise<void>;
}

const PLAN_COMPARISON = [
  { feature: 'Monthly Price (INR)', basic: '₹500 / month', pro: '₹2,000 / month' },
  { feature: 'WhatsApp Review Links', basic: 'Up to 150 / month', pro: 'Unlimited' },
  { feature: 'Mobile High-Conversion Form', basic: 'Included', pro: 'Included + Voice Input' },
  { feature: 'Automated 3x Reminders', basic: 'Included', pro: 'Included + Live Agent Routing' },
  { feature: 'Monthly CSV & JSON Export', basic: 'Included', pro: 'Included + Executive Reports' },
  { feature: 'ML Sentiment Forecasting', basic: 'Not included', pro: '30-Day Forecast + Shift Alerts' },
  { feature: 'Multilingual AI WhatsApp Bot', basic: 'Not included', pro: 'B2C & B2B + Auto-Translate' },
  { feature: 'Secure CRM API Sync', basic: 'Not included', pro: 'Zoho, HubSpot, Salesforce (AES-256-GCM)' },
];

export const SubscriptionBillingView: React.FC<Props> = ({
  workspace,
  billingLogs,
  isOnline,
  onCheckoutPlan,
  onCancelSubscription,
  onSendRenewalReminder,
  onUpdateNotificationPrefs,
}) => {
  const [gateway, setGateway] = useState<PaymentGateway>(workspace.paymentGateway);
  const [processingPlan, setProcessingPlan] = useState<PlanTier | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [emailReceipts, setEmailReceipts] = useState(workspace.emailReceiptsEnabled);
  const [renewalReminders, setRenewalReminders] = useState(workspace.renewalRemindersEnabled);
  const [managerAlerts, setManagerAlerts] = useState(workspace.managerEscalationAlertsEnabled);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const whatsappQuota = workspace.plan === 'pro' ? 1000 : 150;
  const whatsappPct = Math.min(100, Math.round((workspace.whatsappLinksSent / whatsappQuota) * 100));

  const handlePlanSelect = async (targetPlan: PlanTier) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!isOnline) {
      setErrorMessage('Subscription billing requires an internet connection.');
      return;
    }
    setProcessingPlan(targetPlan);
    try {
      const result = await onCheckoutPlan(targetPlan, gateway);
      setStatusMessage(
        `${targetPlan === 'pro' ? 'Pro Plan (₹2,000/mo)' : 'Basic Plan (₹500/mo)'} activated via ${
          gateway === 'razorpay' ? 'Razorpay' : 'Stripe'
        } (${result.mode} mode · Invoice ${result.invoiceNumber}). Payment receipt email sent to ${
          workspace.supportManagerEmail
        }.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Payment checkout failed.');
    } finally {
      setProcessingPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-Time Usage Monitoring Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-display">
              Real-Time Usage &amp; Active Subscription
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current Plan: {workspace.plan === 'pro' ? 'Pro Plan (₹2,000/month)' : 'Basic Plan (₹500/month)'} · Status:{' '}
              {workspace.subscriptionStatus.toUpperCase()} · Next Renewal: {workspace.renewalDate}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sendingReminder || !isOnline}
              onClick={async () => {
                setSendingReminder(true);
                setStatusMessage(null);
                try {
                  await onSendRenewalReminder();
                  setStatusMessage(`Upcoming renewal reminder email dispatched to ${workspace.supportManagerEmail}.`);
                } finally {
                  setSendingReminder(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Mail className="w-3.5 h-3.5" />
              {sendingReminder ? 'Sending...' : 'Send Renewal Reminder'}
            </button>
            {workspace.subscriptionStatus === 'active' && (
              <button
                type="button"
                disabled={cancelling || !isOnline}
                onClick={async () => {
                  setCancelling(true);
                  setStatusMessage(null);
                  try {
                    await onCancelSubscription();
                    setStatusMessage('Subscription marked as cancelled. You retain access until your renewal date.');
                  } finally {
                    setCancelling(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <XCircle className="w-3.5 h-3.5" />
                {cancelling ? 'Cancelling...' : 'Cancel Subscription'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">WhatsApp Links Sent</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {workspace.whatsappLinksSent} / {workspace.plan === 'pro' ? '∞' : '150'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${whatsappPct}%` }} />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">ML Sentiment Forecasts</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {workspace.aiForecastsRun}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Voice Transcriptions</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {workspace.voiceTranscriptions}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Encrypted CRM Syncs</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {workspace.crmSyncsCount}
            </p>
          </div>
        </div>

        {statusMessage && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}
      </section>

      {/* Gateway Switcher + 2-Tier Pricing Cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              2-Tier MSME Subscription Plans
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your preferred payment gateway (Razorpay UPI/Cards or Stripe) and switch plans anytime
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(['razorpay', 'stripe'] as const).map((gw) => (
              <button
                key={gw}
                type="button"
                onClick={() => setGateway(gw)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  gateway === gw
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                {gw === 'razorpay' ? 'Razorpay (UPI / INR)' : 'Stripe Checkout'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Plan ₹500/mo */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">For early-stage local MSMEs</p>
              <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
                Basic Plan
              </h4>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  ₹500
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
              </div>
              <ul className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  150 WhatsApp Google review links per month
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Mobile-optimized multilingual review capture
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  3x follow-up reminders &amp; low-rating manager alerts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Standard analytics dashboard + monthly CSV export
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={processingPlan !== null}
              onClick={() => void handlePlanSelect('basic')}
              className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                workspace.plan === 'basic' && workspace.subscriptionStatus === 'active'
                  ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
              }`}
            >
              {processingPlan === 'basic'
                ? 'Processing...'
                : workspace.plan === 'basic' && workspace.subscriptionStatus === 'active'
                ? 'Current Active Plan — Renew Basic'
                : 'Switch to Basic (₹500/mo)'}
            </button>
          </div>

          {/* Pro Plan ₹2,000/mo */}
          <div className="bg-white dark:bg-slate-900 border-2 border-emerald-600 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                For scaling B2B &amp; multi-branch MSMEs · All features unlocked
              </p>
              <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
                Pro Plan
              </h4>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  ₹2,000
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
              </div>
              <ul className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Unlimited WhatsApp review links &amp; custom widgets
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ML sentiment forecasting &amp; sudden-shift anomaly alerts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Automated B2C/B2B multilingual chatbot + voice input
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Secure AES-256-GCM CRM API sync &amp; calendar scheduling
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={processingPlan !== null}
              onClick={() => void handlePlanSelect('pro')}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {processingPlan === 'pro'
                ? 'Processing Checkout...'
                : workspace.plan === 'pro' && workspace.subscriptionStatus === 'active'
                ? 'Current Active Plan — Renew Pro'
                : 'Upgrade to Pro (₹2,000/mo)'}
            </button>
          </div>
        </div>
      </div>

      {/* Feature Comparison Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
          Plan Feature &amp; Limit Comparison
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Capability</th>
                <th className="py-2 pr-4 font-medium">Basic (₹500/mo)</th>
                <th className="py-2 font-medium text-emerald-700 dark:text-emerald-400">Pro (₹2,000/mo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {PLAN_COMPARISON.map((row) => (
                <tr key={row.feature}>
                  <td className="py-2.5 pr-4 font-medium text-slate-800 dark:text-slate-200">
                    {row.feature}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">{row.basic}</td>
                  <td className="py-2.5 font-medium text-slate-900 dark:text-slate-100">{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Email Notifications & Billing Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Automated Email Notifications
            </h3>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="space-y-3 text-sm">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={emailReceipts}
                onChange={(e) => setEmailReceipts(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>
                <strong className="block text-slate-900 dark:text-slate-100 font-medium">
                  Payment Confirmation Receipts
                </strong>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Email GST-ready invoices after every Razorpay or Stripe payment.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={renewalReminders}
                onChange={(e) => setRenewalReminders(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>
                <strong className="block text-slate-900 dark:text-slate-100 font-medium">
                  Upcoming Renewal Reminders
                </strong>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Notify 5 days before monthly billing renewal.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={managerAlerts}
                onChange={(e) => setManagerAlerts(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>
                <strong className="block text-slate-900 dark:text-slate-100 font-medium">
                  Support Manager Escalation Alerts
                </strong>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Immediate alert on 1–2★ improvement forms or 3-reminder timeouts.
                </span>
              </span>
            </label>
          </div>
          <button
            type="button"
            disabled={savingPrefs}
            onClick={async () => {
              setSavingPrefs(true);
              try {
                await onUpdateNotificationPrefs({
                  emailReceiptsEnabled: emailReceipts,
                  renewalRemindersEnabled: renewalReminders,
                  managerEscalationAlertsEnabled: managerAlerts,
                });
                setStatusMessage('Email notification preferences saved.');
              } finally {
                setSavingPrefs(false);
              }
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-medium"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
            Invoices &amp; Email Dispatch History
          </h3>
          {billingLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No payment invoices or renewal emails logged yet. Upgrade, renew, or send a renewal reminder to generate a verified record.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Invoice / Event</th>
                    <th className="py-2 pr-3 font-medium">Gateway</th>
                    <th className="py-2 pr-3 font-medium">Amount</th>
                    <th className="py-2 text-right font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {billingLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                          {log.invoiceNumber}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {log.eventType.replace('_', ' ')} · {log.emailSentTo}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 uppercase text-slate-600 dark:text-slate-300">
                        {log.gateway}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {log.amountInr > 0 ? `₹${log.amountInr.toLocaleString('en-IN')}` : '₹0'}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTimestamp(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
