import React, { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  CrmIntegrationItem,
  CustomerRecord,
  CustomerSegment,
  EscalationCase,
  SupportedLanguage,
  Workspace,
} from '../types';
import { LANGUAGE_OPTIONS } from '../i18n';
import { formatTimestamp } from '../lib/firestoreService';

interface Props {
  workspace: Workspace;
  customers: CustomerRecord[];
  escalations: EscalationCase[];
  crmIntegrations: CrmIntegrationItem[];
  isOnline: boolean;
  onAddCustomer: (input: {
    name: string;
    company: string;
    segment: CustomerSegment;
    phone: string;
    email: string;
    language: SupportedLanguage;
    crmSource: CustomerRecord['crmSource'];
  }) => Promise<void>;
  onSendCustomerReminder: (customer: CustomerRecord) => Promise<void>;
  onUpdateEscalation: (id: string, status: EscalationCase['status'], agent: string) => Promise<void>;
  onRunCrmSync: (provider: CrmIntegrationItem['provider'], endpointUrl: string) => Promise<{
    cipherPreview: string;
    hmacSignature: string;
    syncedCount: number;
  }>;
  onNavigateToBilling: () => void;
}

const CRM_PROVIDERS: { id: CrmIntegrationItem['provider']; name: string; defaultUrl: string }[] = [
  { id: 'zoho', name: 'Zoho CRM', defaultUrl: 'https://www.zohoapis.in/crm/v6/Contacts' },
  { id: 'hubspot', name: 'HubSpot CRM', defaultUrl: 'https://api.hubapi.com/crm/v3/objects/contacts' },
  { id: 'salesforce', name: 'Salesforce', defaultUrl: 'https://login.salesforce.com/services/data/v60.0/sobjects/Contact' },
  { id: 'freshsales', name: 'Freshsales', defaultUrl: 'https://domain.myfreshworks.com/crm/sales/api/contacts' },
  { id: 'webhook', name: 'Custom Secure Webhook', defaultUrl: 'https://api.example-msme.in/webhooks/pulserate' },
];

export const CrmAndRemindersView: React.FC<Props> = ({
  workspace,
  customers,
  escalations,
  crmIntegrations,
  isOnline,
  onAddCustomer,
  onSendCustomerReminder,
  onUpdateEscalation,
  onRunCrmSync,
  onNavigateToBilling,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [segment, setSegment] = useState<CustomerSegment>('B2C');
  const [phone, setPhone] = useState('+91');
  const [email, setEmail] = useState('');
  const [custLang, setCustLang] = useState<SupportedLanguage>('en');
  const [crmSource, setCrmSource] = useState<CustomerRecord['crmSource']>('zoho');
  const [savingCustomer, setSavingCustomer] = useState(false);

  const [selectedProvider, setSelectedProvider] = useState<CrmIntegrationItem['provider']>('zoho');
  const [endpointUrl, setEndpointUrl] = useState(CRM_PROVIDERS[0].defaultUrl);
  const [syncingCrm, setSyncingCrm] = useState(false);
  const [syncReceipt, setSyncReceipt] = useState<{
    cipherPreview: string;
    hmacSignature: string;
    syncedCount: number;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const isPro = workspace.plan === 'pro' && workspace.subscriptionStatus === 'active';

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSavingCustomer(true);
    try {
      await onAddCustomer({
        name: name.trim(),
        company: company.trim() || (segment === 'B2C' ? 'Retail Customer' : 'MSME Partner'),
        segment,
        phone: phone.trim(),
        email: email.trim(),
        language: custLang,
        crmSource,
      });
      setName('');
      setCompany('');
      setPhone('+91');
      setEmail('');
      setShowAddForm(false);
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleCrmSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    if (!isOnline) {
      setSyncError('CRM API sync requires an active internet connection.');
      return;
    }
    setSyncingCrm(true);
    try {
      const receipt = await onRunCrmSync(selectedProvider, endpointUrl);
      setSyncReceipt(receipt);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'CRM sync failed.');
    } finally {
      setSyncingCrm(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Customer Follow-Up Queue (3x Reminder Escalation Engine) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-display">
              Customer CRM &amp; 3-Attempt Reminder Automation
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracks customer satisfaction in real time. Sends up to 3 automated WhatsApp reminders before escalating to a live human agent.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Customer
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateCustomer}
            className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Customer Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              placeholder="Company (for B2B)"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp Phone *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <div className="flex gap-2">
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value as CustomerSegment)}
                className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="B2C">B2C</option>
                <option value="B2B">B2B</option>
              </select>
              <select
                value={custLang}
                onChange={(e) => setCustLang(e.target.value as SupportedLanguage)}
                className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <select
                value={crmSource}
                onChange={(e) => setCrmSource(e.target.value as CustomerRecord['crmSource'])}
                className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="zoho">Zoho CRM</option>
                <option value="hubspot">HubSpot</option>
                <option value="salesforce">Salesforce</option>
                <option value="freshsales">Freshsales</option>
                <option value="direct">Direct</option>
              </select>
              <button
                type="submit"
                disabled={savingCustomer}
                className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-medium whitespace-nowrap"
              >
                {savingCustomer ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}

        {customers.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
            No customer records yet. Add a B2C or B2B contact above to start tracking automated 3x WhatsApp reminders and CRM satisfaction.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Customer &amp; CRM</th>
                  <th className="py-2.5 pr-4 font-medium">WhatsApp</th>
                  <th className="py-2.5 pr-4 font-medium">CSAT</th>
                  <th className="py-2.5 pr-4 font-medium">Reminders</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{c.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {c.company} · {c.segment} · {c.crmSource.toUpperCase()} · {c.language.toUpperCase()}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.phone}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-xs">
                      {c.satisfactionScore > 0 ? `${c.satisfactionScore.toFixed(1)} / 5` : 'Pending'}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-xs whitespace-nowrap">
                      <span
                        className={
                          c.reminderCount >= 3
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {c.reminderCount} / 3
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          c.status === 'escalated'
                            ? 'text-red-600 dark:text-red-400'
                            : c.status === 'reviewed' || c.status === 'resolved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {c.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {c.status === 'escalated' ? (
                        <span className="text-xs text-red-600 dark:text-red-400">
                          Human Agent Assigned
                        </span>
                      ) : c.status === 'reviewed' || c.status === 'resolved' ? (
                        <span className="text-xs text-emerald-700 dark:text-emerald-400">
                          Complete
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onSendCustomerReminder(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <BellRing className="w-3.5 h-3.5" />
                          {c.reminderCount >= 2 ? 'Attempt #3 → Escalate' : `Send Reminder #${c.reminderCount + 1}`}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2: Two-column Split — Support Manager Escalations + Secure CRM API Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Escalations Desk */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Support Manager Escalation Inbox
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Low-rating improvement forms and 3-reminder timeouts routed directly to {workspace.supportManagerEmail}
              </p>
            </div>
            <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
          </div>

          {escalations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No escalated cases in queue.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {escalations.map((esc) => (
                <div key={esc.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {esc.customerName} · {esc.segment} ·{' '}
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {formatTimestamp(esc.createdAt)}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-mono uppercase font-medium ${
                        esc.status === 'resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : esc.status === 'in_progress'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {esc.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {esc.improvementCategory ? `${esc.improvementCategory} — ` : ''}
                    {esc.improvementContext}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Agent: {esc.assignedAgent} · Manager alert {esc.managerNotified ? 'delivered' : 'pending'}
                    </span>
                    {esc.status !== 'resolved' && (
                      <div className="flex items-center gap-2">
                        {esc.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateEscalation(esc.id, 'in_progress', 'Meera Nair')}
                            className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            Take Case
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onUpdateEscalation(esc.id, 'resolved', esc.assignedAgent || 'Meera Nair')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Resolved
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Secure CRM API Integration & AES-256-GCM Sync */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Secure CRM API Sync
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time customer satisfaction sync over HTTPS with AES-256-GCM payload encryption
              </p>
            </div>
            <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>

          {!isPro ? (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Automated CRM API connectors (Zoho, HubSpot, Salesforce, Freshsales) are included in the Pro Plan (₹2,000/month).
              </p>
              <button
                type="button"
                onClick={onNavigateToBilling}
                className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-medium"
              >
                Upgrade to Pro
              </button>
            </div>
          ) : (
            <form onSubmit={handleCrmSync} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  CRM Platform
                </label>
                <select
                  value={selectedProvider}
                  onChange={(e) => {
                    const next = e.target.value as CrmIntegrationItem['provider'];
                    setSelectedProvider(next);
                    const found = CRM_PROVIDERS.find((p) => p.id === next);
                    if (found) setEndpointUrl(found.defaultUrl);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {CRM_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Secure HTTPS API Endpoint
                </label>
                <input
                  type="url"
                  required
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={syncingCrm}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingCrm ? 'animate-spin' : ''}`} />
                {syncingCrm ? 'Encrypting & Syncing...' : 'Encrypt & Sync Satisfaction Trends Now'}
              </button>

              {syncError && <p className="text-xs text-red-600 dark:text-red-400">{syncError}</p>}

              {syncReceipt && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 space-y-1 text-xs">
                  <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                    Synced {syncReceipt.syncedCount} records with AES-256-GCM encryption
                  </p>
                  <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 break-all">
                    HMAC-SHA256: {syncReceipt.hmacSignature}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all">
                    Ciphertext: {syncReceipt.cipherPreview}...
                  </p>
                </div>
              )}
            </form>
          )}

          {crmIntegrations.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Active Connectors
              </p>
              {crmIntegrations.map((conn) => (
                <div
                  key={conn.id}
                  className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-medium text-slate-900 dark:text-slate-100 uppercase">
                      {conn.provider}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      · {conn.encryptionProtocol}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {conn.syncedRecordsCount} synced
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
