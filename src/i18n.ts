import { SupportedLanguage } from './types';

export const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
];

type TranslationKeys = {
  navDashboard: string;
  navCapture: string;
  navChatbot: string;
  navCrm: string;
  navCalendar: string;
  navBilling: string;
  signInTitle: string;
  signInSubtitle: string;
  signInGoogle: string;
  signOut: string;
  avgRating: string;
  conversionRate: string;
  pendingReminders: string;
  openEscalations: string;
  runForecast: string;
  exportCsv: string;
  exportJson: string;
  customizeWidgets: string;
  sendWhatsappLink: string;
  mobileCaptureTitle: string;
  mobileCaptureSubtitle: string;
  tapToRate: string;
  voiceRecord: string;
  voiceStop: string;
  submitRating: string;
  postToGoogle: string;
  lowRatingPromptTitle: string;
  lowRatingPromptSubtitle: string;
  submitImprovement: string;
  offlineBanner: string;
  syncNow: string;
  basicPlan: string;
  proPlan: string;
  perMonth: string;
};

const DICTIONARY: Record<SupportedLanguage, TranslationKeys> = {
  en: {
    navDashboard: 'Analytics',
    navCapture: 'WhatsApp Review',
    navChatbot: 'AI Chatbot',
    navCrm: 'CRM & Reminders',
    navCalendar: 'Calendar Sync',
    navBilling: 'Plan & Billing',
    signInTitle: 'PulseRate MSME Reputation Platform',
    signInSubtitle: 'Capture Google reviews via WhatsApp, forecast customer sentiment shifts, automate B2B/B2C follow-ups, and sync your CRM in real time.',
    signInGoogle: 'Continue with Google',
    signOut: 'Sign out',
    avgRating: 'Average Rating',
    conversionRate: 'WhatsApp Conversion',
    pendingReminders: 'Follow-Up Queue',
    openEscalations: 'Manager Escalations',
    runForecast: 'Run ML Forecast',
    exportCsv: 'Export Monthly CSV',
    exportJson: 'Export JSON',
    customizeWidgets: 'Customize Widgets',
    sendWhatsappLink: 'Send WhatsApp Link',
    mobileCaptureTitle: 'How was your experience?',
    mobileCaptureSubtitle: 'Tap a star rating below. It takes less than 15 seconds.',
    tapToRate: 'Tap a star to rate',
    voiceRecord: 'Record Voice Feedback',
    voiceStop: 'Stop & Transcribe',
    submitRating: 'Submit Rating',
    postToGoogle: 'Post Review on Google',
    lowRatingPromptTitle: 'We want to make this right immediately',
    lowRatingPromptSubtitle: 'Please share a bit more detail. Our Support Manager will be notified directly.',
    submitImprovement: 'Send to Support Manager',
    offlineBanner: 'Offline Mode — Changes are saved locally and sync automatically when online.',
    syncNow: 'Sync Queue',
    basicPlan: 'Basic Plan',
    proPlan: 'Pro Plan',
    perMonth: '/ month',
  },
  hi: {
    navDashboard: 'एनालिटिक्स',
    navCapture: 'व्हाट्सएप रिव्यू',
    navChatbot: 'एआई चैटबॉट',
    navCrm: 'सीआरएम और रिमाइंडर',
    navCalendar: 'कैलेंडर सिंक',
    navBilling: 'प्लान और बिलिंग',
    signInTitle: 'PulseRate MSME रिव्यू प्लेटफ़ॉर्म',
    signInSubtitle: 'व्हाट्सएप लिंक से गूगल रिव्यू कैप्चर करें, सेंटीमेंट पूर्वानुमान देखें और सीआरएम सिंक करें।',
    signInGoogle: 'Google से साइन इन करें',
    signOut: 'साइन आउट',
    avgRating: 'औसत रेटिंग',
    conversionRate: 'व्हाट्सएप रूपांतरण',
    pendingReminders: 'फ़ॉलो-अप कतार',
    openEscalations: 'मैनेजर एस्केलेशन',
    runForecast: 'ML पूर्वानुमान चलाएं',
    exportCsv: 'मासिक CSV निर्यात',
    exportJson: 'JSON निर्यात',
    customizeWidgets: 'विजेट कस्टमाइज़ करें',
    sendWhatsappLink: 'व्हाट्सएप लिंक भेजें',
    mobileCaptureTitle: 'आपका अनुभव कैसा रहा?',
    mobileCaptureSubtitle: 'नीचे स्टार रेटिंग चुनें — केवल 15 सेकंड लगते हैं।',
    tapToRate: 'रेट करने के लिए स्टार दबाएं',
    voiceRecord: 'वॉइस फीडबैक रिकॉर्ड करें',
    voiceStop: 'रोकें और ट्रांसक्राइब करें',
    submitRating: 'रेटिंग सबमिट करें',
    postToGoogle: 'Google पर रिव्यू पोस्ट करें',
    lowRatingPromptTitle: 'हम इसे तुरंत सुधारना चाहते हैं',
    lowRatingPromptSubtitle: 'कृपया अधिक जानकारी साझा करें। हमारे सपोर्ट मैनेजर को तुरंत सूचित किया जाएगा।',
    submitImprovement: 'सपोर्ट मैनेजर को भेजें',
    offlineBanner: 'ऑफ़लाइन मोड — डेटा स्थानीय रूप से सहेजा गया है और ऑनलाइन होते ही सिंक हो जाएगा।',
    syncNow: 'सिंक करें',
    basicPlan: 'बेसिक प्लान',
    proPlan: 'प्रो प्लान',
    perMonth: '/ माह',
  },
  ta: {
    navDashboard: 'பகுப்பாய்வு',
    navCapture: 'வாட்ஸ்அப் மதிப்புரை',
    navChatbot: 'AI சாட்பாட்',
    navCrm: 'CRM & நினைவூட்டல்',
    navCalendar: 'காலெண்டர்',
    navBilling: 'சந்தா & கட்டணம்',
    signInTitle: 'PulseRate MSME மதிப்புரை தளம்',
    signInSubtitle: 'வாட்ஸ்அப் இணைப்பு வழியாக கூகுள் மதிப்புரைகளைப் பெற்று வாடிக்கையாளர் திருப்தியை மேம்படுத்துங்கள்.',
    signInGoogle: 'Google உடன் உள்நுழைக',
    signOut: 'வெளியேறு',
    avgRating: 'சராசரி மதிப்பீடு',
    conversionRate: 'வாட்ஸ்அப் மாற்றம்',
    pendingReminders: 'தொடர் நினைவூட்டல்கள்',
    openEscalations: 'மேலாளர் புகார்கள்',
    runForecast: 'ML கணிப்பு இயக்கு',
    exportCsv: 'மாதாந்திர CSV ஏற்றுமதி',
    exportJson: 'JSON ஏற்றுமதி',
    customizeWidgets: 'விட்ஜெட் தனிப்பயனாக்கு',
    sendWhatsappLink: 'வாட்ஸ்அப் இணைப்பு அனுப்பு',
    mobileCaptureTitle: 'உங்கள் அனுபவம் எப்படி இருந்தது?',
    mobileCaptureSubtitle: 'கீழே நட்சத்திர மதிப்பீட்டைத் தட்டவும் — 15 வினாடிகள் மட்டுமே.',
    tapToRate: 'மதிப்பிட நட்சத்திரத்தைத் தட்டவும்',
    voiceRecord: 'குரல் கருத்து பதிவு',
    voiceStop: 'நிறுத்தி உரையாக்கு',
    submitRating: 'மதிப்பீட்டைச் சமர்ப்பி',
    postToGoogle: 'Google இல் மதிப்புரை இடுங்கள்',
    lowRatingPromptTitle: 'இதை உடனடியாக சரிசெய்ய விரும்புகிறோம்',
    lowRatingPromptSubtitle: 'கூடுதல் விவரங்களைப் பகிரவும். எங்கள் ஆதரவு மேலாளருக்கு உடனே தகவல் அனுப்பப்படும்.',
    submitImprovement: 'மேலாளருக்கு அனுப்பு',
    offlineBanner: 'ஆஃப்லைன் பயன்முறை — மாற்றங்கள் சேமிக்கப்பட்டன, இணையம் வந்தவுடன் ஒத்திசைக்கப்படும்.',
    syncNow: 'ஒத்திசைக்கவும்',
    basicPlan: 'அடிப்படைத் திட்டம்',
    proPlan: 'ப்ரோ திட்டம்',
    perMonth: '/ மாதம்',
  },
  kn: {
    navDashboard: 'ವಿಶ್ಲೇಷಣೆ',
    navCapture: 'ವಾಟ್ಸಾಪ್ ವಿಮರ್ಶೆ',
    navChatbot: 'AI ಚಾಟ್‌ಬಾಟ್',
    navCrm: 'CRM ಮತ್ತು ಜ್ಞಾಪನೆ',
    navCalendar: 'ಕ್ಯಾಲೆಂಡರ್ ಸಿಂಕ್',
    navBilling: 'ಯೋಜನೆ ಮತ್ತು ಬಿಲ್ಲಿಂಗ್',
    signInTitle: 'PulseRate MSME ವಿಮರ್ಶೆ ವೇದಿಕೆ',
    signInSubtitle: 'ವಾಟ್ಸಾಪ್ ಲಿಂಕ್ ಮೂಲಕ ಗೂಗಲ್ ವಿಮರ್ಶೆಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ ಮತ್ತು ಗ್ರಾಹಕರ ತೃಪ್ತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
    signInGoogle: 'Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    signOut: 'ಸೈನ್ ಔಟ್',
    avgRating: 'ಸರಾಸರಿ ರೇಟಿಂಗ್',
    conversionRate: 'ವಾಟ್ಸಾಪ್ ಪರಿವರ್ತನೆ',
    pendingReminders: 'ಫಾಲೋ-ಅಪ್ ಸರದಿ',
    openEscalations: 'ಮ್ಯಾನೇಜರ್ ಎಸ್ಕಲೇಷನ್',
    runForecast: 'ML ಮುನ್ಸೂಚನೆ',
    exportCsv: 'ತಿಂಗಳ CSV ರಫ್ತು',
    exportJson: 'JSON ರಫ್ತು',
    customizeWidgets: 'ವಿಜೆಟ್ ಕಸ್ಟಮೈಸ್',
    sendWhatsappLink: 'ವಾಟ್ಸಾಪ್ ಲಿಂಕ್ ಕಳುಹಿಸಿ',
    mobileCaptureTitle: 'ನಿಮ್ಮ ಅನುಭವ ಹೇಗಿತ್ತು?',
    mobileCaptureSubtitle: 'ಕೆಳಗೆ ಸ್ಟಾರ್ ರೇಟಿಂಗ್ ಟ್ಯಾಪ್ ಮಾಡಿ — 15 ಸೆಕೆಂಡುಗಳು ಮಾತ್ರ.',
    tapToRate: 'ರೇಟ್ ಮಾಡಲು ಸ್ಟಾರ್ ಒತ್ತಿರಿ',
    voiceRecord: 'ಧ್ವನಿ ಪ್ರತಿಕ್ರಿಯೆ ರೆಕಾರ್ಡ್',
    voiceStop: 'ನಿಲ್ಲಿಸಿ ಮತ್ತು ಪಠ್ಯವಾಗಿಸಿ',
    submitRating: 'ರೇಟಿಂಗ್ ಸಲ್ಲಿಸಿ',
    postToGoogle: 'Google ನಲ್ಲಿ ವಿಮರ್ಶೆ ಪೋಸ್ಟ್ ಮಾಡಿ',
    lowRatingPromptTitle: 'ನಾವು ಇದನ್ನು ತಕ್ಷಣ ಸರಿಪಡಿಸಲು ಬಯಸುತ್ತೇವೆ',
    lowRatingPromptSubtitle: 'ದಯವಿಟ್ಟು ಹೆಚ್ಚಿನ ವಿವರ ಹಂಚಿಕೊಳ್ಳಿ. ನಮ್ಮ ಸಪೋರ್ಟ್ ಮ್ಯಾನೇಜರ್‌ಗೆ ತಕ್ಷಣ ಸೂಚಿಸಲಾಗುತ್ತದೆ.',
    submitImprovement: 'ಮ್ಯಾನೇಜರ್‌ಗೆ ಕಳುಹಿಸಿ',
    offlineBanner: 'ಆಫ್‌ಲೈನ್ ಮೋಡ್ — ಬದಲಾವಣೆಗಳು ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ ಮತ್ತು ಆನ್‌ಲೈನ್ ಆದಾಗ ಸಿಂಕ್ ಆಗುತ್ತದೆ.',
    syncNow: 'ಈಗ ಸಿಂಕ್ ಮಾಡಿ',
    basicPlan: 'ಬೇಸಿಕ್ ಯೋಜನೆ',
    proPlan: 'ಪ್ರೊ ಯೋಜನೆ',
    perMonth: '/ ತಿಂಗಳು',
  },
  es: {
    navDashboard: 'Analítica',
    navCapture: 'Reseña WhatsApp',
    navChatbot: 'Chatbot IA',
    navCrm: 'CRM y Recordatorios',
    navCalendar: 'Calendario',
    navBilling: 'Planes y Pagos',
    signInTitle: 'Plataforma de Reputación PulseRate MSME',
    signInSubtitle: 'Captura reseñas de Google por WhatsApp, predice tendencias de sentimiento y sincroniza tu CRM en tiempo real.',
    signInGoogle: 'Continuar con Google',
    signOut: 'Cerrar sesión',
    avgRating: 'Calificación Media',
    conversionRate: 'Conversión WhatsApp',
    pendingReminders: 'Cola de Seguimiento',
    openEscalations: 'Escalaciones',
    runForecast: 'Pronóstico ML',
    exportCsv: 'Exportar CSV Mensual',
    exportJson: 'Exportar JSON',
    customizeWidgets: 'Personalizar Widgets',
    sendWhatsappLink: 'Enviar Enlace WhatsApp',
    mobileCaptureTitle: '¿Cómo fue tu experiencia?',
    mobileCaptureSubtitle: 'Toca una estrella para calificar — toma menos de 15 segundos.',
    tapToRate: 'Toca una estrella',
    voiceRecord: 'Grabar Comentario de Voz',
    voiceStop: 'Detener y Transcribir',
    submitRating: 'Enviar Calificación',
    postToGoogle: 'Publicar en Google',
    lowRatingPromptTitle: 'Queremos solucionarlo de inmediato',
    lowRatingPromptSubtitle: 'Cuéntanos qué ocurrió. Notificaremos automáticamente a nuestro Gerente de Soporte.',
    submitImprovement: 'Enviar al Gerente de Soporte',
    offlineBanner: 'Modo Sin Conexión — Los datos se guardan localmente y se sincronizan al volver en línea.',
    syncNow: 'Sincronizar',
    basicPlan: 'Plan Básico',
    proPlan: 'Plan Pro',
    perMonth: '/ mes',
  },
};

export function t(lang: SupportedLanguage, key: keyof TranslationKeys): string {
  return DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key];
}
