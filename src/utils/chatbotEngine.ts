interface Intent {
  intent: string;
  keywords: string[];
  response: string;
  action: string | null;
}

const INTENTS: Intent[] = [
  {
    intent: 'book_appointment',
    keywords: ['book', 'appointment', 'schedule', 'doctor', 'visit', 'consult'],
    response: "I'll help you book an appointment! Please go to the Appointments section or tell me your preferred doctor or department.",
    action: 'appointments'
  },
  {
    intent: 'view_reports',
    keywords: ['report', 'lab', 'test', 'result', 'blood test', 'scan'],
    response: "Your lab reports are available in the Reports section. I'll take you there!",
    action: 'reports'
  },
  {
    intent: 'bed_availability',
    keywords: ['bed', 'icu', 'ward', 'admission', 'available', 'occupy'],
    response: "You can check real-time bed availability in the Facilities section.",
    action: 'facilities'
  },
  {
    intent: 'blood_bank',
    keywords: ['blood', 'bank', 'donate', 'transfusion', 'group', 'plasma'],
    response: "Blood bank information is available in the Facilities section. Current stock levels are updated in real-time.",
    action: 'facilities'
  },
  {
    intent: 'doctor_availability',
    keywords: ['doctor', 'available', 'when', 'timing', 'schedule', 'free'],
    response: "You can check doctor availability when booking an appointment. Each doctor's schedule is shown in real-time.",
    action: 'appointments'
  },
  {
    intent: 'organ_donation',
    keywords: ['organ', 'donate', 'donation', 'kidney', 'liver', 'heart'],
    response: "Thank you for your interest in organ donation! You can register as an organ donor in the Organ Donation section.",
    action: 'organ-donation'
  },
  {
    intent: 'emergency',
    keywords: ['emergency', 'urgent', 'critical', 'ambulance', 'help', 'sos'],
    response: "For medical emergencies, please call 108 immediately! If you need ICU information, I can help check bed availability.",
    action: null
  },
  {
    intent: 'cancel_appointment',
    keywords: ['cancel', 'reschedule', 'change', 'postpone'],
    response: "You can cancel or reschedule appointments from your Appointments page.",
    action: 'appointments'
  },
  {
    intent: 'greeting',
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good evening', 'namaste'],
    response: "Hello! I'm your HOSAPP assistant. How can I help you today? You can ask me about appointments, lab reports, bed availability, or blood bank.",
    action: null
  }
];

export function detectIntent(userInput: string): Intent {
  const lower = userInput.toLowerCase();
  
  for (const intent of INTENTS) {
    if (intent.keywords.some(kw => lower.includes(kw))) {
      return intent;
    }
  }
  
  return {
    intent: 'unknown',
    response: "I'm not sure about that. You can ask me about:\n• Booking appointments\n• Lab reports\n• Bed availability\n• Blood bank\n• Organ donation\n• Emergency contacts",
    action: null
  };
}

export async function saveConversation(
  userId: string | undefined,
  userMessage: string,
  botResponse: string,
  intent: string
) {
  try {
    const { supabase } = await import('@/lib/supabase');
    await supabase.from('chatbot_logs').insert({
      user_id: userId,
      user_message: userMessage,
      bot_response: botResponse,
      intent_detected: intent
    });
  } catch (err) {
    console.error('Error saving conversation:', err);
  }
}
