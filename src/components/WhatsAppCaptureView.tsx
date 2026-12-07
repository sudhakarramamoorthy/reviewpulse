import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { CustomerSegment, SupportedLanguage, Workspace } from '../types';
import { LANGUAGE_OPTIONS, t } from '../i18n';
import { useVoiceRecorder } from '../lib/voiceRecorder';

interface Props {
  workspace: Workspace;
  language: SupportedLanguage;
  isOnline: boolean;
  onSendWhatsAppLink: (recipientPhone: string, customerName: string, segment: CustomerSegment) => Promise<void>;
  onSubmitMobileReview: (payload: {
    customerName: string;
    customerSegment: CustomerSegment;
    rating: number;
    comment: string;
    language: SupportedLanguage;
    improvementCategory: string;
    improvementDetails: string;
  }) => Promise<{ reviewId: string; postedOffline: boolean; suggestedReply?: string }>;
  onVoiceTranscribedUsage: () => void;
  onUpdateBusinessGoogleLink: (googleUrl: string, businessName: string, managerEmail: string) => Promise<void>;
}

const IMPROVEMENT_CATEGORIES = [
  'Delivery / Dispatch Delay',
  'Product Quality Issue',
  'Billing / GST Invoice Issue',
  'Staff Communication',
  'After-Sales Support',
];

export const WhatsAppCaptureView: React.FC<Props> = ({
  workspace,
  language,
  isOnline,
  onSendWhatsAppLink,
  onSubmitMobileReview,
  onVoiceTranscribedUsage,
  onUpdateBusinessGoogleLink,
}) => {
  // Left side: MSME Staff WhatsApp Link Dispatcher
  const [targetName, setTargetName] = useState('Aarav Sharma');
  const [targetPhone, setTargetPhone] = useState('+919840098765');
  const [targetSegment, setTargetSegment] = useState<CustomerSegment>('B2C');
  const [targetLang, setTargetLang] = useState<SupportedLanguage>(language);
  const [copiedLink, setCopiedLink] = useState(false);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  // Business Google URL quick editor
  const [editBusinessName, setEditBusinessName] = useState(workspace.businessName);
  const [editGoogleUrl, setEditGoogleUrl] = useState(workspace.googleReviewUrl);
  const [editManagerEmail, setEditManagerEmail] = useState(workspace.supportManagerEmail);
  const [savingConfig, setSavingConfig] = useState(false);

  // Right side: Mobile-Optimized Customer Capture Experience
  const [mobileLang, setMobileLang] = useState<SupportedLanguage>(language);
  const [mobileCustomerName, setMobileCustomerName] = useState('Aarav Sharma');
  const [mobileSegment, setMobileSegment] = useState<CustomerSegment>('B2C');
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [improvementCategory, setImprovementCategory] = useState(IMPROVEMENT_CATEGORIES[0]);
  const [improvementDetails, setImprovementDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'rate' | 'low_rating_followup' | 'done'>('rate');
  const [submissionOutcome, setSubmissionOutcome] = useState<{
    postedOffline: boolean;
    suggestedReply?: string;
    wasEscalated: boolean;
  } | null>(null);
  const [bannerError, setBannerError] = useState(false);

  const { isRecording, isTranscribing, voiceError, startRecording, stopRecording } =
    useVoiceRecorder(mobileLang, (transcript) => {
      setComment((prev) => (prev ? `${prev} ${transcript}` : transcript));
      onVoiceTranscribedUsage();
    });

  const shareableLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?review=${encodeURIComponent(workspace.id)}&name=${encodeURIComponent(
          targetName
        )}&seg=${targetSegment}&lang=${targetLang}`
      : '';

  const whatsappMessage = `Hi ${targetName}, thank you for choosing ${workspace.businessName}! Tap this 15-second link to rate your experience and share feedback: ${shareableLink}`;
  const cleanDigits = targetPhone.replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(whatsappMessage)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareableLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setDispatchNotice('Link ready below to copy.');
    }
  };

  const handleLogWhatsAppSend = async () => {
    setDispatchNotice(null);
    await onSendWhatsAppLink(targetPhone, targetName, targetSegment);
    setDispatchNotice(`WhatsApp review link queued for ${targetName} (${targetPhone}).`);
  };

  const handlePrimaryReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;

    // Low satisfaction (1 or 2 stars): open secondary improvement form before final dispatch
    if (rating <= 2 && step === 'rate') {
      setStep('low_rating_followup');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmitMobileReview({
        customerName: mobileCustomerName.trim() || 'Guest Customer',
        customerSegment: mobileSegment,
        rating,
        comment,
        language: mobileLang,
        improvementCategory: rating <= 2 ? improvementCategory : '',
        improvementDetails: rating <= 2 ? improvementDetails : '',
      });
      setSubmissionOutcome({
        postedOffline: res.postedOffline,
        suggestedReply: res.suggestedReply,
        wasEscalated: rating <= 2,
      });
      setStep('done');
    } finally {
      setSubmitting(false);
    }
  };

  const resetMobileFlow = () => {
    setRating(0);
    setComment('');
    setImprovementDetails('');
    setSubmissionOutcome(null);
    setStep('rate');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: WhatsApp Link Generator & Business Google Review Config */}
      <div className="lg:col-span-7 space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-display">
              Instant WhatsApp Review Link Dispatcher
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Send a mobile-optimized rating link directly to B2C or B2B customers on WhatsApp. High ratings convert directly to Google Reviews; low ratings trigger private improvement escalation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Customer Name
              </label>
              <input
                type="text"
                value={targetName}
                onChange={(e) => {
                  setTargetName(e.target.value);
                  setMobileCustomerName(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                WhatsApp Phone (with country code)
              </label>
              <input
                type="tel"
                value={targetPhone}
                onChange={(e) => setTargetPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Customer Segment
              </label>
              <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                {(['B2C', 'B2B'] as const).map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => {
                      setTargetSegment(seg);
                      setMobileSegment(seg);
                    }}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      targetSegment === seg
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {seg}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Preferred Customer Language
              </label>
              <select
                value={targetLang}
                onChange={(e) => {
                  const next = e.target.value as SupportedLanguage;
                  setTargetLang(next);
                  setMobileLang(next);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.nativeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              WhatsApp Message Preview
            </p>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed break-all">
              {whatsappMessage}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void handleLogWhatsAppSend()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {t(language, 'sendWhatsappLink')}
            </a>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              {copiedLink ? 'Copied Link' : 'Copy Direct Link'}
            </button>
          </div>

          {dispatchNotice && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{dispatchNotice}</p>
          )}
        </section>

        {/* Google Business Profile & Support Manager Escalation Target */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Google Business Profile &amp; Escalation Routing
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure where 4–5★ customers publish their Google review and who receives automatic low-satisfaction alerts
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                MSME Business Name
              </label>
              <input
                type="text"
                value={editBusinessName}
                onChange={(e) => setEditBusinessName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Support Manager Alert Email
              </label>
              <input
                type="email"
                value={editManagerEmail}
                onChange={(e) => setEditManagerEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Google Business Write-a-Review URL
              </label>
              <input
                type="url"
                value={editGoogleUrl}
                onChange={(e) => setEditGoogleUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={savingConfig}
            onClick={async () => {
              setSavingConfig(true);
              try {
                await onUpdateBusinessGoogleLink(editGoogleUrl, editBusinessName, editManagerEmail);
              } finally {
                setSavingConfig(false);
              }
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-medium hover:opacity-90 disabled:opacity-50"
          >
            {savingConfig ? 'Saving...' : 'Save Routing Settings'}
          </button>
        </section>
      </div>

      {/* Right Column: Live Mobile-Optimized High-Conversion Review Capture Interface */}
      <div className="lg:col-span-5">
        <div className="mx-auto max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {/* Storefront Header Banner */}
          <div className="relative h-36 bg-slate-900">
            {!bannerError ? (
              <img
                src="/src/assets/images/msme_business_banner_1796639588451.jpg"
                alt={`${workspace.businessName} storefront`}
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-800 to-emerald-900" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end p-4">
              <p className="text-xs text-slate-200">
                Mobile Review Link · {isOnline ? 'Instant Sync' : 'Offline Ready'}
              </p>
              <h3 className="text-lg font-bold text-white font-display">
                {workspace.businessName}
              </h3>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Mobile Language Selector */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">Feedback Language</span>
              <select
                value={mobileLang}
                onChange={(e) => setMobileLang(e.target.value as SupportedLanguage)}
                aria-label="Mobile review language"
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {step === 'rate' && (
              <form onSubmit={handlePrimaryReviewSubmit} className="space-y-5">
                <div className="text-center space-y-1">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                    {t(mobileLang, 'mobileCaptureTitle')}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t(mobileLang, 'mobileCaptureSubtitle')}
                  </p>
                </div>

                {/* Touch-optimized >=48px Star Rating Buttons */}
                <div className="flex items-center justify-center gap-2" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-transform active:scale-95 ${
                        rating >= star
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-500'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600'
                      }`}
                    >
                      <Star className={`w-6 h-6 ${rating >= star ? 'fill-amber-400' : ''}`} />
                    </button>
                  ))}
                </div>

                {rating > 0 && (
                  <p className="text-center text-xs font-medium text-slate-600 dark:text-slate-300">
                    {rating >= 4
                      ? `${rating}/5 — Great! We will also give you a 1-tap Google Review button.`
                      : rating === 3
                      ? '3/5 — Tell us how we can earn 5 stars next time.'
                      : `${rating}/5 — Low satisfaction detected. Next step opens our priority improvement form.`}
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Your Comment (Optional)
                    </label>
                    <button
                      type="button"
                      disabled={isTranscribing || !isOnline}
                      onClick={isRecording ? stopRecording : () => void startRecording()}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        isRecording
                          ? 'bg-red-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      } disabled:opacity-50`}
                    >
                      {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {isTranscribing
                        ? 'Transcribing...'
                        : isRecording
                        ? t(mobileLang, 'voiceStop')
                        : t(mobileLang, 'voiceRecord')}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience in any language or tap Voice Feedback..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {voiceError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{voiceError}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={rating === 0 || submitting}
                  className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40 transition-colors"
                >
                  {submitting
                    ? 'Submitting...'
                    : rating > 0 && rating <= 2
                    ? 'Continue to Improvement Form'
                    : t(mobileLang, 'submitRating')}
                </button>
              </form>
            )}

            {step === 'low_rating_followup' && (
              <form onSubmit={handlePrimaryReviewSubmit} className="space-y-4">
                <div className="flex items-start gap-2.5 text-red-700 dark:text-red-400">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-base font-semibold font-display">
                      {t(mobileLang, 'lowRatingPromptTitle')}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {t(mobileLang, 'lowRatingPromptSubtitle')}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    What went wrong?
                  </label>
                  <select
                    value={improvementCategory}
                    onChange={(e) => setImprovementCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {IMPROVEMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Additional Improvement Context
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={improvementDetails}
                    onChange={(e) => setImprovementDetails(e.target.value)}
                    placeholder="Order number, what happened, and how our support manager can fix it today..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('rate')}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
                  >
                    {submitting ? 'Escalating...' : t(mobileLang, 'submitImprovement')}
                  </button>
                </div>
              </form>
            )}

            {step === 'done' && submissionOutcome && (
              <div className="space-y-4 text-center py-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                    {submissionOutcome.postedOffline
                      ? 'Saved Offline — Queued for Sync'
                      : submissionOutcome.wasEscalated
                      ? 'Support Manager Alerted Immediately'
                      : 'Thank You for Your Review!'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {submissionOutcome.wasEscalated
                      ? `An escalation alert was sent to ${workspace.supportManagerEmail} with your improvement feedback.`
                      : 'Your feedback has been recorded in real time.'}
                  </p>
                </div>

                {!submissionOutcome.wasEscalated && rating >= 4 && workspace.googleReviewUrl && (
                  <a
                    href={workspace.googleReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:opacity-90"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t(mobileLang, 'postToGoogle')}
                  </a>
                )}

                {submissionOutcome.suggestedReply && (
                  <div className="text-left p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      Automated Business Reply:{' '}
                    </span>
                    {submissionOutcome.suggestedReply}
                  </div>
                )}

                <button
                  type="button"
                  onClick={resetMobileFlow}
                  className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Capture another test review
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
