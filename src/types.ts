import { Timestamp } from 'firebase/firestore';

export type SupportedLanguage = 'en' | 'hi' | 'ta' | 'kn' | 'es';
export type CustomerSegment = 'B2C' | 'B2B';
export type PlanTier = 'basic' | 'pro';
export type PaymentGateway = 'razorpay' | 'stripe';
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due';

export interface Workspace {
  id: string;
  ownerId: string;
  businessName: string;
  businessCategory: string;
  googleReviewUrl: string;
  supportManagerEmail: string;
  whatsappBusinessNumber: string;
  plan: PlanTier;
  planPriceInr: number;
  subscriptionStatus: SubscriptionStatus;
  paymentGateway: PaymentGateway;
  renewalDate: string;
  emailReceiptsEnabled: boolean;
  renewalRemindersEnabled: boolean;
  managerEscalationAlertsEnabled: boolean;
  whatsappLinksSent: number;
  aiForecastsRun: number;
  voiceTranscriptions: number;
  crmSyncsCount: number;
  defaultLanguage: SupportedLanguage;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface ReviewItem {
  id: string;
  ownerId: string;
  customerName: string;
  customerSegment: CustomerSegment;
  rating: number;
  comment: string;
  translatedComment: string;
  language: string;
  sentimentScore: number;
  sentimentLabel: 'positive' | 'neutral' | 'negative';
  channel: 'whatsapp' | 'google_link' | 'chatbot' | 'offline_sync';
  postedToGoogle: boolean;
  lowRatingFollowUpSubmitted: boolean;
  improvementCategory: string;
  improvementDetails: string;
  resolutionStatus: 'open' | 'escalated' | 'resolved';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CustomerRecord {
  id: string;
  ownerId: string;
  name: string;
  company: string;
  segment: CustomerSegment;
  phone: string;
  email: string;
  language: string;
  crmSource: 'hubspot' | 'zoho' | 'salesforce' | 'freshsales' | 'direct';
  satisfactionScore: number;
  reminderCount: number;
  status: 'pending' | 'reminded' | 'reviewed' | 'escalated' | 'resolved';
  encryptedTag: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface EscalationCase {
  id: string;
  ownerId: string;
  customerName: string;
  segment: CustomerSegment;
  reason: 'low_rating' | 'three_reminders_exceeded' | 'chatbot_handoff';
  rating: number;
  improvementCategory: string;
  improvementContext: string;
  managerNotified: boolean;
  managerEmail: string;
  assignedAgent: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface AppointmentItem {
  id: string;
  ownerId: string;
  title: string;
  customerName: string;
  customerSegment: CustomerSegment;
  dateIso: string;
  startTime: string;
  durationMinutes: number;
  purpose: 'escalation_call' | 'b2b_review' | 'onboarding' | 'follow_up';
  notes: string;
  calendarSynced: boolean;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CrmIntegrationItem {
  id: string;
  ownerId: string;
  provider: 'hubspot' | 'zoho' | 'salesforce' | 'freshsales' | 'webhook';
  endpointUrl: string;
  encryptionProtocol: 'AES-256-GCM';
  status: 'connected' | 'paused';
  syncedRecordsCount: number;
  lastSyncLabel: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface BillingLogItem {
  id: string;
  ownerId: string;
  plan: PlanTier;
  amountInr: number;
  gateway: PaymentGateway;
  eventType: 'payment_success' | 'renewal_reminder' | 'plan_upgraded' | 'plan_cancelled';
  invoiceNumber: string;
  emailSentTo: string;
  status: 'paid' | 'sent' | 'cancelled';
  createdAt?: Timestamp | string;
}

export interface ForecastResult {
  summary: string;
  predictedAvgRating30d: number;
  predictedSentimentIndex: number;
  confidencePercent: number;
  forecastSeries: {
    period: string;
    predictedRating: number;
    predictedSentiment: number;
    lowerBound: number;
    upperBound: number;
  }[];
  shiftAlerts: {
    severity: 'high' | 'medium' | 'low';
    title: string;
    triggerTheme: string;
    deltaDescription: string;
    recommendedAction: string;
  }[];
}

export type DashboardWidgetKey =
  | 'sentiment_trend'
  | 'ml_forecast'
  | 'rating_distribution'
  | 'language_channel'
  | 'recent_reviews'
  | 'escalation_watch';

export type NavSection =
  | 'dashboard'
  | 'capture'
  | 'chatbot'
  | 'crm'
  | 'calendar'
  | 'billing';
