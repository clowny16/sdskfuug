import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});

// Type definitions for database tables
export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: 'patient' | 'doctor' | 'admin';
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Doctor = {
  id: string;
  profile_id: string;
  specialization: string;
  department: string;
  qualification?: string;
  experience_years: number;
  consultation_fee: number;
  is_available: boolean;
  schedule: Record<string, string[]>;
  bio?: string;
  created_at: string;
  profile?: Profile;
};

export type Patient = {
  id: string;
  profile_id: string;
  date_of_birth?: string;
  gender?: 'Male' | 'Female' | 'Other';
  blood_group?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  address?: string;
  city?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_history?: string;
  allergies?: string;
  created_at: string;
  profile?: Profile;
};

export type Appointment = {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  department?: string;
  reason?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
  consultation_notes?: string;
  prescription?: string;
  is_emergency: boolean;
  created_at: string;
  updated_at: string;
  patient?: Patient;
  doctor?: Doctor;
};

export type LabReport = {
  id: string;
  patient_id: string;
  doctor_id?: string;
  appointment_id?: string;
  report_title: string;
  report_type?: string;
  description?: string;
  result_summary?: string;
  file_url?: string;
  file_name?: string;
  file_size_kb?: number;
  status: 'pending' | 'ready' | 'viewed';
  uploaded_at: string;
  viewed_at?: string;
  patient?: Patient;
  doctor?: Doctor;
};

export type Bed = {
  id: string;
  bed_number: string;
  ward: 'ICU' | 'General' | 'Emergency' | 'Private' | 'Pediatric' | 'Maternity';
  floor: number;
  is_occupied: boolean;
  patient_id?: string;
  admitted_at?: string;
  expected_discharge?: string;
  notes?: string;
  updated_at: string;
  patient?: Patient;
};

export type BloodBank = {
  id: string;
  blood_group: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  units_available: number;
  units_reserved: number;
  last_donation_date?: string;
  last_updated: string;
};

export type Staff = {
  id: string;
  profile_id: string;
  role_title: string;
  department: string;
  employee_id?: string;
  shift?: 'Morning' | 'Evening' | 'Night';
  is_on_duty: boolean;
  joining_date?: string;
  created_at: string;
  profile?: Profile;
};

export type ResourceAlert = {
  id: string;
  resource_type: string;
  resource_name: string;
  current_value: number;
  max_value: number;
  unit: string;
  alert_level: 'normal' | 'low' | 'critical';
  message?: string;
  is_resolved: boolean;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'appointment' | 'report' | 'alert' | 'system' | 'blood_bank' | 'general';
  is_read: boolean;
  action_url?: string;
  created_at: string;
};

export type OrganDonationRegistration = {
  id: string;
  patient_id?: string;
  full_name: string;
  email: string;
  phone?: string;
  organs_to_donate: string[];
  is_confirmed: boolean;
  registered_at: string;
};

export type ChatbotLog = {
  id: string;
  user_id?: string;
  user_message: string;
  bot_response: string;
  intent_detected?: string;
  session_id?: string;
  created_at: string;
};

export type VoiceLog = {
  id: string;
  user_id?: string;
  transcribed_text: string;
  action_taken?: string;
  was_successful: boolean;
  created_at: string;
};
