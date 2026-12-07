import React, { useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { AppointmentItem, CustomerSegment } from '../types';

interface Props {
  appointments: AppointmentItem[];
  onCreateAppointment: (input: {
    title: string;
    customerName: string;
    customerSegment: CustomerSegment;
    dateIso: string;
    startTime: string;
    durationMinutes: number;
    purpose: AppointmentItem['purpose'];
    notes: string;
  }) => Promise<void>;
  onUpdateStatus: (id: string, status: AppointmentItem['status'], calendarSynced: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function buildGoogleCalendarUrl(appt: AppointmentItem): string {
  const startDate = new Date(`${appt.dateIso}T${appt.startTime}:00`);
  const endDate = new Date(startDate.getTime() + appt.durationMinutes * 60000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: appt.title,
    dates: `${fmt(startDate)}/${fmt(endDate)}`,
    details: `Customer: ${appt.customerName} (${appt.customerSegment})\nPurpose: ${appt.purpose}\nNotes: ${appt.notes}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(appt: AppointmentItem): void {
  const startDate = new Date(`${appt.dateIso}T${appt.startTime}:00`);
  const endDate = new Date(startDate.getTime() + appt.durationMinutes * 60000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PulseRate MSME//Calendar Sync//EN',
    'BEGIN:VEVENT',
    `UID:${appt.id}@pulserate-msme`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(startDate)}`,
    `DTEND:${fmt(endDate)}`,
    `SUMMARY:${appt.title}`,
    `DESCRIPTION:Customer: ${appt.customerName} (${appt.customerSegment}) - ${appt.notes.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${appt.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export const CalendarSyncView: React.FC<Props> = ({
  appointments,
  onCreateAppointment,
  onUpdateStatus,
  onDelete,
}) => {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerSegment, setCustomerSegment] = useState<CustomerSegment>('B2B');
  const [dateIso, setDateIso] = useState(tomorrow);
  const [startTime, setStartTime] = useState('10:30');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [purpose, setPurpose] = useState<AppointmentItem['purpose']>('b2b_review');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !customerName.trim()) return;
    setSaving(true);
    try {
      await onCreateAppointment({
        title: title.trim(),
        customerName: customerName.trim(),
        customerSegment,
        dateIso,
        startTime,
        durationMinutes,
        purpose,
        notes: notes.trim(),
      });
      setTitle('');
      setCustomerName('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Schedule New Appointment */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-display">
            Schedule &amp; Sync Appointment
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Book escalation resolution calls or B2B account reviews and sync directly with Google Calendar, Apple Calendar, or Outlook (.ics).
          </p>
        </div>

        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Appointment Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., B2B Quarterly Review & Feedback Call"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Segment
              </label>
              <select
                value={customerSegment}
                onChange={(e) => setCustomerSegment(e.target.value as CustomerSegment)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="B2B">B2B Account</option>
                <option value="B2C">B2C Customer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Date</label>
              <input
                type="date"
                required
                value={dateIso}
                onChange={(e) => setDateIso(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Minutes
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value={15}>15m</option>
                <option value={30}>30m</option>
                <option value={45}>45m</option>
                <option value={60}>60m</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Appointment Purpose
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as AppointmentItem['purpose'])}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value="escalation_call">Escalation Recovery Call</option>
              <option value="b2b_review">B2B Account Satisfaction Review</option>
              <option value="follow_up">WhatsApp Follow-Up Callback</option>
              <option value="onboarding">New Client Onboarding</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agenda or resolution points..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Scheduling...' : 'Add Appointment'}
          </button>
        </form>
      </section>

      {/* Right: Synced Appointments Agenda */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Upcoming Appointments &amp; Calendar Sync
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Export any booking to Google Calendar or standard .ics calendar feed
            </p>
          </div>
          <CalendarIcon className="w-5 h-5 text-slate-400" />
        </div>

        {appointments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            No appointments scheduled yet. Create your first customer callback or B2B review call on the left.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {appointments.map((appt) => (
              <div key={appt.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {appt.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {appt.dateIso} · {appt.startTime} ({appt.durationMinutes}m) · {appt.customerName} ({appt.customerSegment})
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono uppercase font-medium ${
                      appt.status === 'completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : appt.status === 'cancelled'
                        ? 'text-slate-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>

                {appt.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{appt.notes}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={buildGoogleCalendarUrl(appt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (appt.status === 'scheduled' && !appt.calendarSynced) {
                        void onUpdateStatus(appt.id, 'scheduled', true);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Sync Google Calendar
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      downloadIcsFile(appt);
                      if (appt.status === 'scheduled' && !appt.calendarSynced) {
                        void onUpdateStatus(appt.id, 'scheduled', true);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .ics
                  </button>
                  {appt.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(appt.id, 'completed', true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Complete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDelete(appt.id)}
                    aria-label="Delete appointment"
                    className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
