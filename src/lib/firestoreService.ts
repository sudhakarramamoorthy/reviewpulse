import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppointmentItem,
  BillingLogItem,
  CrmIntegrationItem,
  CustomerRecord,
  CustomerSegment,
  EscalationCase,
  PaymentGateway,
  PlanTier,
  ReviewItem,
  SupportedLanguage,
  Workspace,
} from '../types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatTimestamp(ts?: Timestamp | string): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') return ts.slice(0, 10);
  if (typeof ts.toDate === 'function') {
    return ts.toDate().toISOString().slice(0, 10);
  }
  return 'Recent';
}

export async function ensureWorkspace(
  uid: string,
  email: string,
  displayName: string
): Promise<Workspace> {
  const wsRef = doc(db, 'workspaces', uid);
  const pubRef = doc(db, 'publicProfiles', uid);
  try {
    const snap = await getDoc(wsRef);
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<Workspace, 'id'>) };
    }

    const nextRenewal = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const businessName = displayName ? `${displayName.split(' ')[0]} Enterprises` : 'Kaveri Craft MSME';
    const newWorkspace = {
      ownerId: uid,
      businessName: businessName.slice(0, 120),
      businessCategory: 'Retail & B2B Supply',
      googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJ_MSME_DEMO_ID',
      supportManagerEmail: (email || 'manager@msme-business.in').slice(0, 160),
      whatsappBusinessNumber: '+919840012345',
      plan: 'pro' as PlanTier,
      planPriceInr: 2000,
      subscriptionStatus: 'active' as const,
      paymentGateway: 'razorpay' as PaymentGateway,
      renewalDate: nextRenewal,
      emailReceiptsEnabled: true,
      renewalRemindersEnabled: true,
      managerEscalationAlertsEnabled: true,
      whatsappLinksSent: 0,
      aiForecastsRun: 0,
      voiceTranscriptions: 0,
      crmSyncsCount: 0,
      defaultLanguage: 'en' as SupportedLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(wsRef, newWorkspace);
    batch.set(pubRef, {
      ownerId: uid,
      businessName: newWorkspace.businessName,
      googleReviewUrl: newWorkspace.googleReviewUrl,
      defaultLanguage: newWorkspace.defaultLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: uid,
      ...newWorkspace,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}`);
  }
}

export async function updateWorkspaceProfile(
  uid: string,
  fields: Pick<
    Workspace,
    | 'businessName'
    | 'businessCategory'
    | 'googleReviewUrl'
    | 'supportManagerEmail'
    | 'whatsappBusinessNumber'
    | 'emailReceiptsEnabled'
    | 'renewalRemindersEnabled'
    | 'managerEscalationAlertsEnabled'
    | 'defaultLanguage'
  >
): Promise<void> {
  const wsRef = doc(db, 'workspaces', uid);
  const pubRef = doc(db, 'publicProfiles', uid);
  try {
    const batch = writeBatch(db);
    batch.update(wsRef, {
      businessName: fields.businessName.trim().slice(0, 120) || 'MSME Business',
      businessCategory: fields.businessCategory.trim().slice(0, 80) || 'MSME Services',
      googleReviewUrl: fields.googleReviewUrl.trim().slice(0, 500),
      supportManagerEmail: fields.supportManagerEmail.trim().slice(0, 160),
      whatsappBusinessNumber: fields.whatsappBusinessNumber.trim().slice(0, 24),
      emailReceiptsEnabled: Boolean(fields.emailReceiptsEnabled),
      renewalRemindersEnabled: Boolean(fields.renewalRemindersEnabled),
      managerEscalationAlertsEnabled: Boolean(fields.managerEscalationAlertsEnabled),
      defaultLanguage: fields.defaultLanguage,
      updatedAt: serverTimestamp(),
    });
    batch.update(pubRef, {
      businessName: fields.businessName.trim().slice(0, 120) || 'MSME Business',
      googleReviewUrl: fields.googleReviewUrl.trim().slice(0, 500),
      defaultLanguage: fields.defaultLanguage,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${uid}`);
  }
}

export async function updateWorkspaceSubscription(
  uid: string,
  payload: {
    plan: PlanTier;
    subscriptionStatus: 'active' | 'cancelled' | 'past_due';
    paymentGateway: PaymentGateway;
    renewalDate: string;
  }
): Promise<void> {
  const wsRef = doc(db, 'workspaces', uid);
  try {
    await updateDoc(wsRef, {
      plan: payload.plan,
      planPriceInr: payload.plan === 'pro' ? 2000 : 500,
      subscriptionStatus: payload.subscriptionStatus,
      paymentGateway: payload.paymentGateway,
      renewalDate: payload.renewalDate.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${uid}`);
  }
}

export async function incrementWorkspaceUsage(
  uid: string,
  current: Pick<Workspace, 'whatsappLinksSent' | 'aiForecastsRun' | 'voiceTranscriptions' | 'crmSyncsCount'>,
  delta: Partial<Pick<Workspace, 'whatsappLinksSent' | 'aiForecastsRun' | 'voiceTranscriptions' | 'crmSyncsCount'>>
): Promise<void> {
  const wsRef = doc(db, 'workspaces', uid);
  try {
    await updateDoc(wsRef, {
      whatsappLinksSent: Math.min(1000000, current.whatsappLinksSent + (delta.whatsappLinksSent || 0)),
      aiForecastsRun: Math.min(1000000, current.aiForecastsRun + (delta.aiForecastsRun || 0)),
      voiceTranscriptions: Math.min(1000000, current.voiceTranscriptions + (delta.voiceTranscriptions || 0)),
      crmSyncsCount: Math.min(1000000, current.crmSyncsCount + (delta.crmSyncsCount || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${uid}`);
  }
}

export async function createReview(
  uid: string,
  input: Omit<ReviewItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('rev');
  const ref = doc(db, 'reviews', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      customerName: input.customerName.trim().slice(0, 120) || 'Customer',
      customerSegment: input.customerSegment,
      rating: Math.min(5, Math.max(1, Number(input.rating) || 3)),
      comment: input.comment.trim().slice(0, 1500),
      translatedComment: input.translatedComment.trim().slice(0, 1500),
      language: input.language || 'en',
      sentimentScore: Math.min(1, Math.max(-1, Number(input.sentimentScore) || 0)),
      sentimentLabel: input.sentimentLabel,
      channel: input.channel,
      postedToGoogle: Boolean(input.postedToGoogle),
      lowRatingFollowUpSubmitted: Boolean(input.lowRatingFollowUpSubmitted),
      improvementCategory: input.improvementCategory.slice(0, 100),
      improvementDetails: input.improvementDetails.slice(0, 1500),
      resolutionStatus: input.resolutionStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function updateReviewFollowUp(
  reviewId: string,
  improvementCategory: string,
  improvementDetails: string
): Promise<void> {
  const ref = doc(db, 'reviews', reviewId);
  try {
    await updateDoc(ref, {
      lowRatingFollowUpSubmitted: true,
      improvementCategory: improvementCategory.slice(0, 100),
      improvementDetails: improvementDetails.slice(0, 1500),
      resolutionStatus: 'escalated',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function markReviewPostedToGoogle(reviewId: string): Promise<void> {
  const ref = doc(db, 'reviews', reviewId);
  try {
    await updateDoc(ref, {
      postedToGoogle: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function createCustomer(
  uid: string,
  input: Omit<CustomerRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('cust');
  const ref = doc(db, 'customers', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      name: input.name.trim().slice(0, 120) || 'Customer',
      company: input.company.trim().slice(0, 120),
      segment: input.segment,
      phone: input.phone.trim().slice(0, 24) || '+919000000000',
      email: input.email.trim().slice(0, 160),
      language: input.language || 'en',
      crmSource: input.crmSource,
      satisfactionScore: Math.min(5, Math.max(0, Number(input.satisfactionScore) || 0)),
      reminderCount: Math.min(3, Math.max(0, Number(input.reminderCount) || 0)),
      status: input.status,
      encryptedTag: input.encryptedTag.slice(0, 256),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `customers/${id}`);
  }
}

export async function updateCustomerReminder(
  customerId: string,
  nextCount: number,
  nextStatus: CustomerRecord['status']
): Promise<void> {
  const ref = doc(db, 'customers', customerId);
  try {
    await updateDoc(ref, {
      reminderCount: Math.min(3, Math.max(0, nextCount)),
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customers/${customerId}`);
  }
}

export async function createEscalation(
  uid: string,
  input: Omit<EscalationCase, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('esc');
  const ref = doc(db, 'escalations', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      customerName: input.customerName.trim().slice(0, 120) || 'Customer',
      segment: input.segment,
      reason: input.reason,
      rating: Math.min(5, Math.max(0, Number(input.rating) || 0)),
      improvementCategory: input.improvementCategory.slice(0, 100),
      improvementContext: input.improvementContext.slice(0, 1500),
      managerNotified: Boolean(input.managerNotified),
      managerEmail: input.managerEmail.slice(0, 160),
      assignedAgent: input.assignedAgent.slice(0, 120),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `escalations/${id}`);
  }
}

export async function updateEscalationStatus(
  escalationId: string,
  status: EscalationCase['status'],
  assignedAgent: string
): Promise<void> {
  const ref = doc(db, 'escalations', escalationId);
  try {
    await updateDoc(ref, {
      status,
      assignedAgent: assignedAgent.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `escalations/${escalationId}`);
  }
}

export async function createAppointment(
  uid: string,
  input: Omit<AppointmentItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('appt');
  const ref = doc(db, 'appointments', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      title: input.title.trim().slice(0, 140) || 'Customer Call',
      customerName: input.customerName.trim().slice(0, 120) || 'Customer',
      customerSegment: input.customerSegment,
      dateIso: input.dateIso.slice(0, 20),
      startTime: input.startTime.slice(0, 10),
      durationMinutes: Math.min(480, Math.max(5, Number(input.durationMinutes) || 30)),
      purpose: input.purpose,
      notes: input.notes.slice(0, 600),
      calendarSynced: Boolean(input.calendarSynced),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${id}`);
  }
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentItem['status'],
  calendarSynced: boolean
): Promise<void> {
  const ref = doc(db, 'appointments', appointmentId);
  try {
    await updateDoc(ref, {
      status,
      calendarSynced,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointmentId}`);
  }
}

export async function deleteAppointment(appointmentId: string): Promise<void> {
  const ref = doc(db, 'appointments', appointmentId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${appointmentId}`);
  }
}

export async function createOrUpdateCrmIntegration(
  uid: string,
  input: {
    id?: string;
    provider: CrmIntegrationItem['provider'];
    endpointUrl: string;
    status: CrmIntegrationItem['status'];
    syncedRecordsCount: number;
    lastSyncLabel: string;
  }
): Promise<string> {
  const id = input.id || makeSafeId('crm');
  const ref = doc(db, 'crmIntegrations', id);
  try {
    if (input.id) {
      await updateDoc(ref, {
        endpointUrl: input.endpointUrl.slice(0, 300),
        status: input.status,
        syncedRecordsCount: input.syncedRecordsCount,
        lastSyncLabel: input.lastSyncLabel.slice(0, 60),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        provider: input.provider,
        endpointUrl: input.endpointUrl.slice(0, 300),
        encryptionProtocol: 'AES-256-GCM',
        status: input.status,
        syncedRecordsCount: input.syncedRecordsCount,
        lastSyncLabel: input.lastSyncLabel.slice(0, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `crmIntegrations/${id}`);
  }
}

export async function createBillingLog(
  uid: string,
  input: Omit<BillingLogItem, 'id' | 'ownerId' | 'createdAt'>
): Promise<string> {
  const id = makeSafeId('bill');
  const ref = doc(db, 'billingLogs', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      plan: input.plan,
      amountInr: input.amountInr,
      gateway: input.gateway,
      eventType: input.eventType,
      invoiceNumber: input.invoiceNumber.slice(0, 60),
      emailSentTo: input.emailSentTo.slice(0, 160),
      status: input.status,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `billingLogs/${id}`);
  }
}

export async function loadCollectionScoped<T>(
  collectionName: string,
  uid: string,
  maxItems = 50
): Promise<T[]> {
  try {
    const q = query(
      collection(db, collectionName),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  } catch {
    // Fallback without orderBy in case composite index is still building
    try {
      const fallbackQ = query(
        collection(db, collectionName),
        where('ownerId', '==', uid),
        limit(maxItems)
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, collectionName);
    }
  }
}

/**
 * Explicit user-triggered sample MSME workspace seed (<= 10 docs total).
 */
export async function seedSampleMsmeData(uid: string, managerEmail: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const sampleReviews: Array<Omit<ReviewItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>> = [
      {
        customerName: 'Ananya Deshmukh',
        customerSegment: 'B2C',
        rating: 5,
        comment: 'WhatsApp link se 10 second mein review de diya. Product quality aur delivery dono shaandaar the!',
        translatedComment: 'Left a review in 10 seconds via the WhatsApp link. Both product quality and delivery were excellent!',
        language: 'hi',
        sentimentScore: 0.92,
        sentimentLabel: 'positive',
        channel: 'whatsapp',
        postedToGoogle: true,
        lowRatingFollowUpSubmitted: false,
        improvementCategory: '',
        improvementDetails: '',
        resolutionStatus: 'resolved',
      },
      {
        customerName: 'Karthik Subramanian',
        customerSegment: 'B2B',
        rating: 5,
        comment: 'சரியான நேரத்தில் மொத்த ஆர்டர் டெலிவரி செய்யப்பட்டது. சிறந்த B2B சேவை.',
        translatedComment: 'Bulk order delivered right on time. Outstanding B2B service.',
        language: 'ta',
        sentimentScore: 0.89,
        sentimentLabel: 'positive',
        channel: 'google_link',
        postedToGoogle: true,
        lowRatingFollowUpSubmitted: false,
        improvementCategory: '',
        improvementDetails: '',
        resolutionStatus: 'resolved',
      },
      {
        customerName: 'Rohan Kulkarni',
        customerSegment: 'B2B',
        rating: 2,
        comment: 'GST invoice arrived two days late and carton seal was slightly damaged during transit.',
        translatedComment: 'GST invoice arrived two days late and carton seal was slightly damaged during transit.',
        language: 'en',
        sentimentScore: -0.64,
        sentimentLabel: 'negative',
        channel: 'whatsapp',
        postedToGoogle: false,
        lowRatingFollowUpSubmitted: true,
        improvementCategory: 'Billing & Transit Packaging',
        improvementDetails: 'Need automated GST PDF on WhatsApp immediately at dispatch plus double-strapping on bulk boxes.',
        resolutionStatus: 'escalated',
      },
      {
        customerName: 'Priya Venkatesh',
        customerSegment: 'B2C',
        rating: 4,
        comment: 'ಉತ್ತಮ ಗುಣಮಟ್ಟ ಮತ್ತು ತ್ವರಿತ ಪ್ರತಿಕ್ರಿಯೆ. ಪ್ಯಾಕೇಜಿಂಗ್ ಇನ್ನಷ್ಟು ಚೆನ್ನಾಗಿರಬಹುದು.',
        translatedComment: 'Good quality and quick response. Packaging could be even better.',
        language: 'kn',
        sentimentScore: 0.62,
        sentimentLabel: 'positive',
        channel: 'chatbot',
        postedToGoogle: true,
        lowRatingFollowUpSubmitted: false,
        improvementCategory: '',
        improvementDetails: '',
        resolutionStatus: 'resolved',
      },
    ];

    for (const r of sampleReviews) {
      const id = makeSafeId('rev');
      batch.set(doc(db, 'reviews', id), {
        ownerId: uid,
        ...r,
        createdAt: now,
        updatedAt: now,
      });
    }

    const sampleCustomers: Array<{
      name: string;
      company: string;
      segment: CustomerSegment;
      phone: string;
      email: string;
      language: string;
      crmSource: CustomerRecord['crmSource'];
      satisfactionScore: number;
      reminderCount: number;
      status: CustomerRecord['status'];
    }> = [
      {
        name: 'Vikramjit Gill',
        company: 'Gill Auto Spares Pvt Ltd',
        segment: 'B2B',
        phone: '+919811223344',
        email: 'vikram@gillauto.in',
        language: 'en',
        crmSource: 'zoho',
        satisfactionScore: 4.5,
        reminderCount: 2,
        status: 'reminded',
      },
      {
        name: 'Meenakshi Iyer',
        company: 'Retail Customer',
        segment: 'B2C',
        phone: '+919840556677',
        email: 'meenakshi.i@example.in',
        language: 'ta',
        crmSource: 'hubspot',
        satisfactionScore: 4.8,
        reminderCount: 1,
        status: 'pending',
      },
      {
        name: 'Rohan Kulkarni',
        company: 'Deccan Logistics Hub',
        segment: 'B2B',
        phone: '+919822998877',
        email: 'rohan@deccanlogistics.in',
        language: 'en',
        crmSource: 'salesforce',
        satisfactionScore: 2.0,
        reminderCount: 3,
        status: 'escalated',
      },
    ];

    for (const c of sampleCustomers) {
      const id = makeSafeId('cust');
      batch.set(doc(db, 'customers', id), {
        ownerId: uid,
        ...c,
        encryptedTag: 'AES256GCM:verified_sync',
        createdAt: now,
        updatedAt: now,
      });
    }

    batch.set(doc(db, 'escalations', makeSafeId('esc')), {
      ownerId: uid,
      customerName: 'Rohan Kulkarni',
      segment: 'B2B',
      reason: 'low_rating',
      rating: 2,
      improvementCategory: 'Billing & Transit Packaging',
      improvementContext: 'GST invoice delayed by 48h and carton seal damaged on shipment #DL-409.',
      managerNotified: true,
      managerEmail: managerEmail || 'manager@msme-business.in',
      assignedAgent: 'Meera Nair',
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });

    const tomorrowIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    batch.set(doc(db, 'appointments', makeSafeId('appt')), {
      ownerId: uid,
      title: 'B2B Recovery & SLA Review — Deccan Logistics',
      customerName: 'Rohan Kulkarni',
      customerSegment: 'B2B',
      dateIso: tomorrowIso,
      startTime: '11:30',
      durationMinutes: 30,
      purpose: 'escalation_call',
      notes: 'Resolve GST invoice automation and confirm replacement packaging standards.',
      calendarSynced: true,
      status: 'scheduled',
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'crmIntegrations', makeSafeId('crm')), {
      ownerId: uid,
      provider: 'zoho',
      endpointUrl: 'https://www.zohoapis.in/crm/v6/Contacts',
      encryptionProtocol: 'AES-256-GCM',
      status: 'connected',
      syncedRecordsCount: 142,
      lastSyncLabel: 'Synced today',
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
