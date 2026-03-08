'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Doctor, Patient, Appointment, Bed, BloodBank, LabReport, Notification, ResourceAlert, Staff, Profile } from '@/lib/supabase';
import { detectIntent, saveConversation } from '@/utils/chatbotEngine';
import { useRealtime } from '@/hooks/useRealtime';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import {
  Cross, Search, Bell, Mic, MessageCircle, Send, X, Bed, Droplet, Users, AlertTriangle,
  Calendar, Clock, User, FileText, Heart, Activity, ChevronRight, Plus, Eye, Download,
  Upload, LogOut, Settings, Menu, Sparkles, Stethoscope, Building2, Phone, Mail,
  MapPin, EyeOff, Check, Ban, Play, Volume2, ZoomIn, Moon, Sun
} from 'lucide-react';
import { format, formatDistanceToNow, parseISO } from 'date-fns';

// Page types
type Page = 'login' | 'register' | 'dashboard' | 'patients' | 'schedule' | 'facilities' | 'staff' | 'reports' | 'appointments' | 'organ-donation';

export default function HOSAPP() {
  const { user, profile, patient, doctor, staff, loading, signIn, signUp, signOut } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('login');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);

  // Handle routing based on auth state
  useEffect(() => {
    if (!loading) {
      if (user && profile) {
        setCurrentPage('dashboard');
      } else {
        setCurrentPage('login');
      }
    }
  }, [user, profile, loading]);

  // Apply accessibility settings
  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    if (largeText) {
      root.classList.add('large-text');
    } else {
      root.classList.remove('large-text');
    }
  }, [highContrast, largeText]);

  const handleSignOut = async () => {
    await signOut();
    setCurrentPage('login');
  };

  const navigateTo = (page: Page) => {
    setCurrentPage(page);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading HOSAPP...</p>
        </div>
      </div>
    );
  }

  // Auth pages
  if (!user || !profile) {
    if (currentPage === 'register') {
      return <RegisterPage onSwitchToLogin={() => setCurrentPage('login')} />;
    }
    return <LoginPage onSwitchToRegister={() => setCurrentPage('register')} />;
  }

  // Get navigation items based on role
  const getNavItems = () => {
    switch (profile.role) {
      case 'admin':
        return [
          { key: 'dashboard', label: 'Overview' },
          { key: 'patients', label: 'Patients' },
          { key: 'schedule', label: 'Schedule' },
          { key: 'facilities', label: 'Facilities' },
          { key: 'staff', label: 'Staff' }
        ];
      case 'doctor':
        return [
          { key: 'dashboard', label: 'Overview' },
          { key: 'appointments', label: 'Appointments' },
          { key: 'reports', label: 'Reports' }
        ];
      case 'patient':
        return [
          { key: 'dashboard', label: 'Overview' },
          { key: 'appointments', label: 'Appointments' },
          { key: 'reports', label: 'Reports' },
          { key: 'organ-donation', label: 'Organ Donation' }
        ];
      default:
        return [{ key: 'dashboard', label: 'Overview' }];
    }
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'patients':
        return profile.role === 'admin' ? <PatientsPage /> : <DashboardPage role={profile.role} />;
      case 'schedule':
        return <SchedulePage role={profile.role} doctorId={doctor?.id} />;
      case 'facilities':
        return profile.role === 'admin' ? <FacilitiesPage /> : <DashboardPage role={profile.role} />;
      case 'staff':
        return profile.role === 'admin' ? <StaffPage /> : <DashboardPage role={profile.role} />;
      case 'reports':
        return <ReportsPage role={profile.role} patientId={patient?.id} doctorId={doctor?.id} />;
      case 'appointments':
        return <AppointmentsPage role={profile.role} patientId={patient?.id} doctorId={doctor?.id} />;
      case 'organ-donation':
        return profile.role === 'patient' ? <OrganDonationPage patientId={patient?.id} userId={user.id} /> : <DashboardPage role={profile.role} />;
      default:
        return <DashboardPage role={profile.role} />;
    }
  };

  return (
    <div className={`min-h-screen bg-background ${largeText ? 'text-lg' : ''}`}>
      {/* Navbar */}
      <Navbar
        profile={profile}
        navItems={getNavItems()}
        currentPage={currentPage}
        onNavigate={navigateTo}
        onSignOut={handleSignOut}
      />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {renderContent()}
      </main>

      {/* Accessibility Toolbar */}
      <div className="fixed bottom-6 left-6 flex flex-col gap-2 z-40">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full shadow-lg bg-white"
          onClick={() => setHighContrast(!highContrast)}
          aria-label="Toggle high contrast mode"
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full shadow-lg bg-white"
          onClick={() => setLargeText(!largeText)}
          aria-label="Increase font size"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
      </div>

      {/* Chatbot Widget */}
      <ChatbotWidget userId={user.id} onNavigate={navigateTo} />

      {/* Footer */}
      <footer className="mt-auto border-t bg-white py-4">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>HOSAPP - Smart Hospital Management System</p>
          <p className="text-xs mt-1">Ramrao Adik Institute of Technology, D.Y. Patil Deemed University</p>
        </div>
      </footer>
    </div>
  );
}

// ============== LOGIN PAGE ==============
function LoginPage({ onSwitchToRegister }: { onSwitchToRegister: () => void }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      toast({ title: 'Login Failed', description: error.message, variant: 'destructive' });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md card-shadow">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-4 w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
            <Cross className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">HOSAPP</CardTitle>
          <p className="text-muted-foreground text-sm">Smart Hospital Management</p>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="text-right">
              <button type="button" className="text-sm text-primary hover:underline">
                Forgot password?
              </button>
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Don&apos;t have an account? </span>
            <button onClick={onSwitchToRegister} className="text-primary hover:underline font-medium">
              Register
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============== REGISTER PAGE ==============
function RegisterPage({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const { signUp } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    role: 'patient' as 'patient' | 'doctor' | 'admin',
    phone: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    specialization: '',
    department: '',
    qualification: '',
    experience_years: '',
    employee_id: ''
  });

  const handleRegister = async () => {
    if (formData.password !== formData.confirm_password) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    setLoading(true);
    const { error } = await signUp(formData.email, formData.password, {
      full_name: formData.full_name,
      email: formData.email,
      phone: formData.phone,
      role: formData.role
    });

    if (error) {
      toast({ title: 'Registration Failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Account created! Please check your email to verify.' });
      onSwitchToLogin();
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg card-shadow">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-4 w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
            <Cross className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
          <p className="text-muted-foreground text-sm">Step {step} of 3</p>
        </CardHeader>
        <CardContent className="pt-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm_password">Confirm</Label>
                  <Input
                    id="confirm_password"
                    type="password"
                    value={formData.confirm_password}
                    onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Role</Label>
                <div className="flex gap-2">
                  {(['patient', 'doctor', 'admin'] as const).map((role) => (
                    <Button
                      key={role}
                      type="button"
                      variant={formData.role === role ? 'default' : 'outline'}
                      className={`flex-1 capitalize ${formData.role === role ? 'bg-primary' : ''}`}
                      onClick={() => setFormData({ ...formData, role })}
                    >
                      {role}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {formData.role === 'patient' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Blood Group</Label>
                      <Select value={formData.blood_group} onValueChange={(v) => setFormData({ ...formData, blood_group: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                            <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Emergency Contact</Label>
                      <Input
                        value={formData.emergency_contact_name}
                        onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                        placeholder="Name"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Emergency Phone</Label>
                    <Input
                      value={formData.emergency_contact_phone}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                      placeholder="Phone number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Address</Label>
                    <Textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>
                </>
              )}
              {formData.role === 'doctor' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Specialization</Label>
                      <Input
                        value={formData.specialization}
                        onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Select value={formData.department} onValueChange={(v) => setFormData({ ...formData, department: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Emergency', 'General'].map((d) => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Qualification</Label>
                      <Input
                        value={formData.qualification}
                        onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Experience (years)</Label>
                      <Input
                        type="number"
                        value={formData.experience_years}
                        onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}
              {formData.role === 'admin' && (
                <>
                  <div className="space-y-2">
                    <Label>Employee ID</Label>
                    <Input
                      value={formData.employee_id}
                      onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Select value={formData.department} onValueChange={(v) => setFormData({ ...formData, department: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {['Administration', 'HR', 'Finance', 'Operations'].map((d) => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="flex gap-2 mt-6">
            {step > 1 && (
              <Button type="button" variant="outline" onClick={() => setStep(step - 1)} className="flex-1">
                Back
              </Button>
            )}
            {step < 3 ? (
              <Button type="button" onClick={() => setStep(step + 1)} className="flex-1 bg-primary">
                Next
              </Button>
            ) : (
              <Button type="button" onClick={handleRegister} className="flex-1 bg-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Account'}
              </Button>
            )}
          </div>
          <div className="mt-4 text-center text-sm">
            <span className="text-muted-foreground">Already have an account? </span>
            <button onClick={onSwitchToLogin} className="text-primary hover:underline font-medium">
              Sign In
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============== NAVBAR ==============
function Navbar({
  profile,
  navItems,
  currentPage,
  onNavigate,
  onSignOut
}: {
  profile: Profile;
  navItems: { key: string; label: string }[];
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onSignOut: () => void;
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <nav className="bg-white h-16 px-4 md:px-8 flex items-center justify-between shadow-sm border-b border-gray-100 sticky top-0 z-50">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-gray-900 rounded-xl flex items-center justify-center">
          <Cross className="h-5 w-5 text-white" />
        </div>
        <span className="font-bold text-xl hidden sm:block">HOSAPP</span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto">
        {navItems.map((item) => (
          <Button
            key={item.key}
            variant="ghost"
            onClick={() => onNavigate(item.key as Page)}
            className={`px-4 py-2 rounded-2xl text-sm font-medium transition-all ${
              currentPage === item.key
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        <NotificationPanel profileId={profile.id} />
        <VoiceButton />
        <div className="relative">
          <Avatar
            className="w-9 h-9 cursor-pointer border-2 border-primary/20"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <AvatarImage src={profile.avatar_url} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {profile.full_name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {showProfileMenu && (
            <div className="absolute right-0 top-12 bg-white rounded-xl shadow-lg border border-gray-100 w-48 py-2 z-50">
              <div className="px-4 py-2 border-b">
                <p className="font-medium text-sm">{profile.full_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{profile.role}</p>
              </div>
              <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2">
                <User className="h-4 w-4" /> Profile
              </button>
              <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2">
                <Settings className="h-4 w-4" /> Settings
              </button>
              <Separator />
              <button
                onClick={onSignOut}
                className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

// ============== NOTIFICATION PANEL ==============
function NotificationPanel({ profileId }: { profileId: string }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [profileId]);

  const fetchNotifications = async () => {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profileId)
      .order('created_at', { ascending: false })
      .limit(20);
    setNotifications(data || []);
  };

  const markAllRead = async () => {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', profileId)
      .eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'appointment': return '📅';
      case 'report': return '📋';
      case 'alert': return '⚠️';
      case 'blood_bank': return '🩸';
      default: return '🔔';
    }
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </Button>
      {isOpen && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50">
          <div className="flex justify-between items-center p-4 border-b">
            <h3 className="font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-primary">Mark all read</button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No notifications</p>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.id}
                  className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${!notif.is_read ? 'bg-primary/5' : ''}`}
                >
                  <div className="flex gap-3 items-start">
                    <span className="text-lg">{getIcon(notif.type)}</span>
                    <div className="flex-1">
                      <p className={`text-sm font-medium ${!notif.is_read ? 'text-gray-900' : 'text-gray-600'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    {!notif.is_read && <div className="w-2 h-2 bg-primary rounded-full mt-1" />}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============== VOICE BUTTON ==============
function VoiceButton() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({ title: 'Error', description: 'Voice recognition not supported in this browser', variant: 'destructive' });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      
      const result = detectIntent(text);
      speak(result.response);
    };

    recognition.start();
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={startListening}
        className={isListening ? 'bg-red-500 text-white animate-pulse' : ''}
      >
        <Mic className="h-5 w-5" />
      </Button>
      {isListening && (
        <div className="absolute top-12 right-0 bg-white rounded-xl shadow-lg p-3 w-48 text-sm text-gray-600 z-50">
          🎤 Listening... Speak now
        </div>
      )}
      {transcript && !isListening && (
        <div className="absolute top-12 right-0 bg-white rounded-xl shadow-lg p-3 w-48 text-xs text-gray-600 z-50">
          &quot;{transcript}&quot;
        </div>
      )}
    </div>
  );
}

// ============== CHATBOT WIDGET ==============
function ChatbotWidget({ userId, onNavigate }: { userId: string; onNavigate: (page: Page) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ from: 'user' | 'bot'; text: string; action?: string }[]>([
    { from: 'bot', text: 'Hello! How can I help you today?' }
  ]);
  const [input, setInput] = useState('');

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = { from: 'user' as const, text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    const result = detectIntent(input);
    setTimeout(() => {
      setMessages(prev => [...prev, { from: 'bot', text: result.response, action: result.action || undefined }]);
    }, 600);

    await saveConversation(userId, input, result.response, result.intent);
  };

  const quickReplies = ['Book Appointment', 'Lab Reports', 'Bed Status', 'Blood Bank'];

  return (
    <>
      {/* Floating button */}
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary rounded-full shadow-lg z-50 hover:bg-primary/90"
        style={{ display: isOpen ? 'none' : 'flex' }}
      >
        <MessageCircle className="h-6 w-6 text-white" />
      </Button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-80 h-[450px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-100">
          {/* Header */}
          <div className="bg-primary p-4 rounded-t-2xl flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">HOSAPP Assistant</p>
                <p className="text-white/70 text-xs">Online</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                  msg.from === 'user' ? 'bg-primary text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                }`}>
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.action && (
                    <button
                      onClick={() => onNavigate(msg.action as Page)}
                      className="mt-1 text-xs underline opacity-80 hover:opacity-100"
                    >
                      Go there →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Replies */}
          <div className="px-3 py-2 flex gap-1 flex-wrap border-t border-gray-100">
            {quickReplies.map(q => (
              <Button
                key={q}
                variant="outline"
                size="sm"
                className="text-xs bg-primary/10 text-primary border-0 rounded-full"
                onClick={() => { setInput(q); setTimeout(() => sendMessage(), 100); }}
              >
                {q}
              </Button>
            ))}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-gray-100 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message..."
              className="flex-1"
            />
            <Button onClick={sendMessage} size="icon" className="bg-primary">
              <Send className="h-4 w-4 text-white" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

// ============== DASHBOARD PAGE ==============
function DashboardPage({ role }: { role: string }) {
  const [patientCount, setPatientCount] = useState(0);
  const [bedStats, setBedStats] = useState({ total: 0, occupied: 0, percentage: 0 });
  const [staffOnDuty, setStaffOnDuty] = useState({ doctors: 0, nurses: 0, others: 0 });
  const [alerts, setAlerts] = useState<ResourceAlert[]>([]);
  const [appointmentsToday, setAppointmentsToday] = useState<Appointment[]>([]);
  const [chartData, setChartData] = useState<{ hour: string; count: number }[]>([]);

  // Realtime subscription for beds
  useRealtime('beds', () => fetchBedStats());

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    // Patient count
    const { count } = await supabase.from('patients').select('*', { count: 'exact', head: true });
    setPatientCount(count || 0);

    // Bed stats
    await fetchBedStats();

    // Staff on duty
    const { data: staffData } = await supabase.from('staff').select('role_title').eq('is_on_duty', true);
    if (staffData) {
      setStaffOnDuty({
        doctors: staffData.filter(s => s.role_title === 'Doctor').length,
        nurses: staffData.filter(s => s.role_title === 'Nurse').length,
        others: staffData.filter(s => !['Doctor', 'Nurse'].includes(s.role_title)).length
      });
    }

    // Alerts
    const { data: alertsData } = await supabase.from('resource_alerts').select('*').eq('is_resolved', false);
    setAlerts(alertsData || []);

    // Today's appointments
    const today = new Date().toISOString().split('T')[0];
    const { data: aptData } = await supabase
      .from('appointments')
      .select('*, doctor:doctors(*, profile:profiles(*)), patient:patients(*, profile:profiles(*))')
      .eq('appointment_date', today);
    setAppointmentsToday(aptData || []);

    // Chart data (hourly appointments)
    const hours = ['09:00', '11:00', '13:00', '15:00', '17:00'];
    const chartDt = hours.map(hour => ({
      hour,
      count: Math.floor(Math.random() * 10) + 5 // Simulated for demo
    }));
    setChartData(chartDt);
  };

  const fetchBedStats = async () => {
    const { data } = await supabase.from('beds').select('is_occupied');
    if (data) {
      const total = data.length;
      const occupied = data.filter(b => b.is_occupied).length;
      setBedStats({ total, occupied, percentage: Math.round((occupied / total) * 100) || 0 });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hospital Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here&apos;s what&apos;s happening today.</p>
        </div>
        {role === 'admin' && (
          <div className="flex gap-2">
            <Button variant="outline">Create Alert</Button>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" /> Admit Patient
            </Button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Total Patients Card */}
        <Card className="card-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">Total Patients</p>
                <p className="text-3xl font-bold text-gray-900">{patientCount.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">today</p>
              </div>
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
            </div>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="hour" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#00B5B5"
                    strokeWidth={2.5}
                    dot={{ fill: '#00B5B5', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Bed Occupancy Card */}
        <Card className="card-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">Bed Occupancy</p>
                <p className="text-3xl font-bold text-gray-900">{bedStats.percentage}%</p>
                <p className="text-sm text-muted-foreground">{bedStats.total - bedStats.occupied} left</p>
              </div>
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Bed className="h-5 w-5 text-primary" />
              </div>
            </div>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 40 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-sm ${i < bedStats.occupied ? 'bg-primary' : 'bg-gray-100'}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Staff on Duty Card */}
        <Card className="card-shadow overflow-hidden">
          <div className="relative h-full">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5" />
            <CardContent className="p-6 relative">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium text-gray-700">Staff on Duty</p>
              </div>
              <div className="flex justify-between mt-8">
                <div className="text-center">
                  <Stethoscope className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xl font-bold text-gray-900">{staffOnDuty.doctors}</p>
                  <p className="text-xs text-muted-foreground">Doctors</p>
                </div>
                <div className="text-center">
                  <Heart className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xl font-bold text-gray-900">{staffOnDuty.nurses}</p>
                  <p className="text-xs text-muted-foreground">Nurses</p>
                </div>
                <div className="text-center">
                  <Users className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xl font-bold text-gray-900">{staffOnDuty.others}</p>
                  <p className="text-xs text-muted-foreground">Staff</p>
                </div>
              </div>
            </CardContent>
          </div>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alerts Card */}
        <Card className="card-shadow">
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Alerts</h3>
            {alerts.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
                <div className="flex gap-4">
                  <div>
                    <span className="font-bold text-red-600 text-lg">
                      {alerts.find(a => a.resource_type === 'ICU')?.current_value || 0}/
                      {alerts.find(a => a.resource_type === 'ICU')?.max_value || 0}
                    </span>
                    <p className="text-xs text-red-500">ICU Availability</p>
                  </div>
                  <div className="w-px bg-red-200" />
                  <div>
                    <span className="font-bold text-orange-600 text-lg">
                      {alerts.filter(a => a.alert_level === 'low').length} low stock
                    </span>
                    <p className="text-xs text-orange-500">Critical Medications</p>
                  </div>
                </div>
              </div>
            )}
            <div className="space-y-3">
              {alerts.slice(0, 4).map(alert => (
                <div key={alert.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700 font-medium">{alert.resource_name}</span>
                    <span className="text-gray-500">{alert.current_value}/{alert.max_value}</span>
                  </div>
                  <Progress
                    value={(alert.current_value / alert.max_value) * 100}
                    className={`h-2 ${
                      alert.alert_level === 'critical' ? '[&>div]:bg-red-500' :
                      alert.alert_level === 'low' ? '[&>div]:bg-orange-500' : '[&>div]:bg-green-500'
                    }`}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Inpatient Card */}
        <Card className="card-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-gray-900">Inpatient</h3>
                <p className="text-3xl font-bold text-gray-900 mt-2">{bedStats.occupied}</p>
                <p className="text-sm text-muted-foreground">active</p>
              </div>
              <div className="h-32 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="hour" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip />
                    <Bar dataKey="count" fill="#E5E7EB" radius={[4, 4, 0, 0]}>
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={i === 2 ? '#00B5B5' : '#E5E7EB'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="flex gap-4 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <span className="text-sm text-muted-foreground">Stable: {Math.floor(bedStats.occupied * 0.8)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-sm text-muted-foreground">Serious: {Math.floor(bedStats.occupied * 0.15)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <span className="text-sm text-muted-foreground">Critical: {Math.floor(bedStats.occupied * 0.05)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Appointments */}
      <Card className="card-shadow">
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Today&apos;s Appointments</h3>
          {appointmentsToday.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No appointments scheduled for today</p>
          ) : (
            <div className="space-y-3">
              {appointmentsToday.slice(0, 5).map(apt => (
                <div key={apt.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {(apt.patient as any)?.profile?.full_name?.charAt(0) || 'P'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{(apt.patient as any)?.profile?.full_name || 'Patient'}</p>
                    <p className="text-sm text-muted-foreground">
                      {(apt.doctor as any)?.profile?.full_name || 'Doctor'} • {apt.appointment_time}
                    </p>
                  </div>
                  <Badge variant={apt.status === 'confirmed' ? 'default' : 'secondary'}>
                    {apt.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============== PATIENTS PAGE ==============
function PatientsPage() {
  const [patients, setPatients] = useState<(Patient & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('patients')
      .select('*, profile:profiles(*)')
      .order('created_at', { ascending: false });
    setPatients(data || []);
    setLoading(false);
  };

  const filteredPatients = patients.filter(p =>
    p.profile?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.profile?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Patients Management</h1>
        <Button className="bg-primary">
          <Plus className="h-4 w-4 mr-2" /> Add Patient
        </Button>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Card className="card-shadow">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">Loading...</div>
          ) : (
            <div className="divide-y">
              {filteredPatients.map(patient => (
                <div key={patient.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                  <Avatar>
                    <AvatarImage src={patient.profile?.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {patient.profile?.full_name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{patient.profile?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{patient.profile?.email}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline">{patient.blood_group || 'N/A'}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {patient.profile?.phone || 'No phone'}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============== SCHEDULE PAGE ==============
function SchedulePage({ role, doctorId }: { role: string; doctorId?: string }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchAppointments();
  }, [selectedDate]);

  const fetchAppointments = async () => {
    setLoading(true);
    let query = supabase
      .from('appointments')
      .select('*, doctor:doctors(*, profile:profiles(*)), patient:patients(*, profile:profiles(*))')
      .eq('appointment_date', selectedDate);

    if (role === 'doctor' && doctorId) {
      query = query.eq('doctor_id', doctorId);
    }

    const { data } = await query.order('appointment_time');
    setAppointments(data || []);
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('appointments').update({ status }).eq('id', id);
    fetchAppointments();
    toast({ title: 'Success', description: 'Appointment status updated' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Schedule Management</h1>
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-48"
        />
      </div>

      <Card className="card-shadow">
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No appointments for this date
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map(apt => (
                <div key={apt.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-16 text-center">
                    <p className="text-lg font-bold text-primary">{apt.appointment_time}</p>
                  </div>
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {(apt.patient as any)?.profile?.full_name?.charAt(0) || 'P'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{(apt.patient as any)?.profile?.full_name || 'Patient'}</p>
                    <p className="text-sm text-muted-foreground">
                      {(apt.doctor as any)?.profile?.full_name || 'Doctor'} • {apt.department}
                    </p>
                    {apt.reason && <p className="text-xs text-muted-foreground mt-1">{apt.reason}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      apt.status === 'confirmed' ? 'default' :
                      apt.status === 'pending' ? 'secondary' :
                      apt.status === 'completed' ? 'default' : 'destructive'
                    }>
                      {apt.status}
                    </Badge>
                    {(role === 'admin' || role === 'doctor') && apt.status === 'pending' && (
                      <>
                        <Button size="sm" className="bg-green-500" onClick={() => updateStatus(apt.id, 'confirmed')}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => updateStatus(apt.id, 'cancelled')}>
                          <Ban className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============== FACILITIES PAGE ==============
function FacilitiesPage() {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [bloodBank, setBloodBank] = useState<BloodBank[]>([]);
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [admitDialog, setAdmitDialog] = useState(false);
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);

  // Realtime subscription
  useRealtime('beds', () => fetchBeds());

  useEffect(() => {
    fetchBeds();
    fetchBloodBank();
  }, []);

  const fetchBeds = async () => {
    const { data } = await supabase.from('beds').select('*, patient:patients(*, profile:profiles(*))');
    setBeds(data || []);
  };

  const fetchBloodBank = async () => {
    const { data } = await supabase.from('blood_bank').select('*').order('blood_group');
    setBloodBank(data || []);
  };

  const filteredBeds = selectedWard === 'all' ? beds : beds.filter(b => b.ward === selectedWard);

  const getBedColor = (bed: Bed) => {
    if (bed.ward === 'ICU' && bed.is_occupied) return 'bg-red-500 text-white';
    if (bed.is_occupied) return 'bg-primary text-white';
    return 'bg-gray-100 text-gray-400';
  };

  const getBloodLevelColor = (units: number) => {
    if (units < 5) return { bg: 'bg-red-100', text: 'text-red-600', label: 'Critical' };
    if (units < 20) return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Low' };
    return { bg: 'bg-green-100', text: 'text-green-700', label: 'Available' };
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Facilities Management</h1>

      {/* Blood Bank */}
      <Card className="card-shadow">
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Droplet className="h-5 w-5 text-red-500" /> Blood Bank
          </h3>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {bloodBank.map(blood => {
              const colors = getBloodLevelColor(blood.units_available);
              return (
                <div key={blood.id} className={`rounded-xl border p-4 text-center ${colors.bg}`}>
                  <div className={`text-2xl font-bold ${colors.text}`}>{blood.blood_group}</div>
                  <div className={`text-lg font-semibold ${colors.text}`}>{blood.units_available}</div>
                  <div className="text-xs text-muted-foreground">units</div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full mt-1 inline-block ${colors.bg} ${colors.text}`}>
                    {colors.label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Bed Management */}
      <Card className="card-shadow">
        <CardContent className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Bed className="h-5 w-5 text-primary" /> Bed Management
            </h3>
            <Select value={selectedWard} onValueChange={setSelectedWard}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Wards</SelectItem>
                <SelectItem value="ICU">ICU</SelectItem>
                <SelectItem value="General">General</SelectItem>
                <SelectItem value="Emergency">Emergency</SelectItem>
                <SelectItem value="Private">Private</SelectItem>
                <SelectItem value="Pediatric">Pediatric</SelectItem>
                <SelectItem value="Maternity">Maternity</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {filteredBeds.map(bed => (
              <div
                key={bed.id}
                className={`rounded-xl p-3 cursor-pointer transition-all hover:scale-105 ${getBedColor(bed)}`}
                onClick={() => { setSelectedBed(bed); setAdmitDialog(true); }}
              >
                <div className="text-center">
                  <Bed className="h-5 w-5 mx-auto mb-1" />
                  <p className="font-bold text-sm">{bed.bed_number}</p>
                  <p className="text-xs opacity-70">{bed.ward}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-4 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-100 rounded" />
              <span className="text-sm text-muted-foreground">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-primary rounded" />
              <span className="text-sm text-muted-foreground">Occupied</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded" />
              <span className="text-sm text-muted-foreground">ICU</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Admit Dialog */}
      <Dialog open={admitDialog} onOpenChange={setAdmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bed {selectedBed?.bed_number} - {selectedBed?.ward}</DialogTitle>
          </DialogHeader>
          {selectedBed?.is_occupied ? (
            <div className="space-y-4">
              <p className="text-muted-foreground">
                Currently occupied by: {(selectedBed.patient as any)?.profile?.full_name || 'Patient'}
              </p>
              <Button
                className="w-full"
                onClick={async () => {
                  await supabase.from('beds').update({
                    is_occupied: false,
                    patient_id: null,
                    admitted_at: null
                  }).eq('id', selectedBed.id);
                  setAdmitDialog(false);
                  fetchBeds();
                  toast({ title: 'Success', description: 'Patient discharged' });
                }}
              >
                Discharge Patient
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground">This bed is available for admission.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============== STAFF PAGE ==============
function StaffPage() {
  const [staff, setStaff] = useState<(Staff & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('staff')
      .select('*, profile:profiles(*)')
      .order('created_at', { ascending: false });
    setStaff(data || []);
    setLoading(false);
  };

  const toggleDuty = async (id: string, currentStatus: boolean) => {
    await supabase.from('staff').update({ is_on_duty: !currentStatus }).eq('id', id);
    fetchStaff();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
        <Button className="bg-primary">
          <Plus className="h-4 w-4 mr-2" /> Add Staff
        </Button>
      </div>

      <Card className="card-shadow">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">Loading...</div>
          ) : (
            <div className="divide-y">
              {staff.map(s => (
                <div key={s.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                  <Avatar>
                    <AvatarImage src={s.profile?.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {s.profile?.full_name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{s.profile?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{s.role_title} • {s.department}</p>
                  </div>
                  <Badge variant={s.shift === 'Morning' ? 'default' : s.shift === 'Night' ? 'secondary' : 'outline'}>
                    {s.shift}
                  </Badge>
                  <Button
                    size="sm"
                    variant={s.is_on_duty ? 'default' : 'outline'}
                    onClick={() => toggleDuty(s.id, s.is_on_duty)}
                    className={s.is_on_duty ? 'bg-green-500' : ''}
                  >
                    {s.is_on_duty ? 'On Duty' : 'Off Duty'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============== APPOINTMENTS PAGE ==============
function AppointmentsPage({ role, patientId, doctorId }: { role: string; patientId?: string; doctorId?: string }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<(Doctor & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookDialog, setBookDialog] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  useEffect(() => {
    fetchAppointments();
    fetchDoctors();
  }, [role, patientId, doctorId]);

  const fetchAppointments = async () => {
    setLoading(true);
    let query = supabase
      .from('appointments')
      .select('*, doctor:doctors(*, profile:profiles(*)), patient:patients(*, profile:profiles(*))');

    if (role === 'patient' && patientId) {
      query = query.eq('patient_id', patientId);
    } else if (role === 'doctor' && doctorId) {
      query = query.eq('doctor_id', doctorId);
    }

    const { data } = await query.order('appointment_date', { ascending: false });
    setAppointments(data || []);
    setLoading(false);
  };

  const fetchDoctors = async () => {
    const { data } = await supabase
      .from('doctors')
      .select('*, profile:profiles(*)')
      .eq('is_available', true);
    setDoctors(data || []);
  };

  const checkAvailability = async () => {
    if (!selectedDoctor || !selectedDate) return;

    const dayName = new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'short' });
    const { data: doctor } = await supabase
      .from('doctors')
      .select('schedule')
      .eq('id', selectedDoctor)
      .single();

    if (doctor?.schedule) {
      const slots = doctor.schedule[dayName] || [];
      const { data: booked } = await supabase
        .from('appointments')
        .select('appointment_time')
        .eq('doctor_id', selectedDoctor)
        .eq('appointment_date', selectedDate)
        .in('status', ['pending', 'confirmed']);

      const bookedTimes = booked?.map(a => a.appointment_time.slice(0, 5)) || [];
      setAvailableSlots(slots.filter(s => !bookedTimes.includes(s)));
    }
  };

  const bookAppointment = async () => {
    if (!patientId || !selectedDoctor || !selectedDate || !selectedTime) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('appointments').insert({
      patient_id: patientId,
      doctor_id: selectedDoctor,
      appointment_date: selectedDate,
      appointment_time: selectedTime,
      reason,
      status: 'pending'
    });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Appointment booked successfully!' });
      setBookDialog(false);
      fetchAppointments();
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('appointments').update({ status }).eq('id', id);
    fetchAppointments();
    toast({ title: 'Success', description: 'Appointment status updated' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        {role === 'patient' && (
          <Button className="bg-primary" onClick={() => setBookDialog(true)}>
            <Plus className="h-4 w-4 mr-2" /> Book Appointment
          </Button>
        )}
      </div>

      <Card className="card-shadow">
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No appointments found
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map(apt => (
                <div key={apt.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-20 text-center">
                    <p className="text-sm font-medium text-gray-900">{format(parseISO(apt.appointment_date), 'MMM d')}</p>
                    <p className="text-lg font-bold text-primary">{apt.appointment_time}</p>
                  </div>
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {role === 'patient' 
                        ? (apt.doctor as any)?.profile?.full_name?.charAt(0) || 'D'
                        : (apt.patient as any)?.profile?.full_name?.charAt(0) || 'P'
                      }
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">
                      {role === 'patient' 
                        ? (apt.doctor as any)?.profile?.full_name 
                        : (apt.patient as any)?.profile?.full_name
                      }
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {apt.department} • {(apt.doctor as any)?.specialization}
                    </p>
                    {apt.reason && <p className="text-xs text-muted-foreground mt-1">{apt.reason}</p>}
                  </div>
                  <Badge variant={
                    apt.status === 'confirmed' ? 'default' :
                    apt.status === 'pending' ? 'secondary' :
                    apt.status === 'completed' ? 'default' : 'destructive'
                  }>
                    {apt.status}
                  </Badge>
                  {role === 'doctor' && apt.status === 'pending' && (
                    <div className="flex gap-1">
                      <Button size="sm" className="bg-green-500" onClick={() => updateStatus(apt.id, 'confirmed')}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => updateStatus(apt.id, 'cancelled')}>
                        <Ban className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {role === 'doctor' && apt.status === 'confirmed' && (
                    <Button size="sm" onClick={() => updateStatus(apt.id, 'completed')}>
                      Complete
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Book Appointment Dialog */}
      <Dialog open={bookDialog} onOpenChange={setBookDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Book Appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Doctor</Label>
              <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map(d => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.profile?.full_name} - {d.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
            </div>
            <Button variant="outline" className="w-full" onClick={checkAvailability}>
              Check Availability
            </Button>
            {availableSlots.length > 0 && (
              <div className="space-y-2">
                <Label>Available Times</Label>
                <div className="flex flex-wrap gap-2">
                  {availableSlots.map(slot => (
                    <Button
                      key={slot}
                      size="sm"
                      variant={selectedTime === slot ? 'default' : 'outline'}
                      onClick={() => setSelectedTime(slot)}
                      className={selectedTime === slot ? 'bg-primary' : ''}
                    >
                      {slot}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe your symptoms..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookDialog(false)}>Cancel</Button>
            <Button className="bg-primary" onClick={bookAppointment}>Book</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============== REPORTS PAGE ==============
function ReportsPage({ role, patientId, doctorId }: { role: string; patientId?: string; doctorId?: string }) {
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadDialog, setUploadDialog] = useState(false);
  const [patients, setPatients] = useState<(Patient & { profile: Profile })[]>([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    fetchReports();
    if (role === 'doctor') fetchPatients();
  }, [role, patientId, doctorId]);

  const fetchReports = async () => {
    setLoading(true);
    let query = supabase
      .from('lab_reports')
      .select('*, doctor:doctors(*, profile:profiles(*)), patient:patients(*, profile:profiles(*))');

    if (role === 'patient' && patientId) {
      query = query.eq('patient_id', patientId);
    } else if (role === 'doctor' && doctorId) {
      query = query.eq('doctor_id', doctorId);
    }

    const { data } = await query.order('uploaded_at', { ascending: false });
    setReports(data || []);
    setLoading(false);
  };

  const fetchPatients = async () => {
    const { data } = await supabase
      .from('patients')
      .select('*, profile:profiles(*)');
    setPatients(data || []);
  };

  const uploadReport = async () => {
    if (!selectedFile || !selectedPatient || !doctorId) return;

    const fileName = `${selectedPatient}/${Date.now()}_${selectedFile.name}`;
    const { error: uploadError } = await supabase.storage
      .from('lab-reports')
      .upload(fileName, selectedFile);

    if (uploadError) {
      toast({ title: 'Error', description: 'Failed to upload file', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('lab_reports').insert({
      patient_id: selectedPatient,
      doctor_id: doctorId,
      report_title: reportTitle,
      description: reportDescription,
      file_url: fileName,
      file_name: selectedFile.name,
      file_size_kb: Math.round(selectedFile.size / 1024),
      status: 'ready'
    });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Report uploaded successfully!' });
      setUploadDialog(false);
      fetchReports();
    }
  };

  const downloadReport = async (filePath: string, fileName: string) => {
    const { data } = await supabase.storage
      .from('lab-reports')
      .createSignedUrl(filePath, 3600);

    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Lab Reports</h1>
        {role === 'doctor' && (
          <Button className="bg-primary" onClick={() => setUploadDialog(true)}>
            <Upload className="h-4 w-4 mr-2" /> Upload Report
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-8">Loading...</div>
        ) : reports.length === 0 ? (
          <div className="col-span-full text-center py-8 text-muted-foreground">
            No reports found
          </div>
        ) : (
          reports.map(report => (
            <Card key={report.id} className="card-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="font-medium">{report.report_title}</span>
                  </div>
                  <Badge variant={report.status === 'ready' ? 'default' : 'secondary'}>
                    {report.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">{report.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{format(parseISO(report.uploaded_at), 'MMM d, yyyy')}</span>
                  {report.file_size_kb && <span>{report.file_size_kb} KB</span>}
                </div>
                {report.file_url && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-3"
                    onClick={() => downloadReport(report.file_url!, report.file_name || 'report')}
                  >
                    <Download className="h-4 w-4 mr-2" /> Download
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadDialog} onOpenChange={setUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Lab Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Patient</Label>
              <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.profile?.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Report Title</Label>
              <Input value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={reportDescription} onChange={(e) => setReportDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <Input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialog(false)}>Cancel</Button>
            <Button className="bg-primary" onClick={uploadReport}>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============== ORGAN DONATION PAGE ==============
function OrganDonationPage({ patientId, userId }: { patientId?: string; userId: string }) {
  const [selectedOrgans, setSelectedOrgans] = useState<string[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);

  const organs = ['Kidney', 'Liver', 'Heart', 'Eyes', 'Lungs', 'Skin', 'Bone Marrow', 'Pancreas'];

  const toggleOrgan = (organ: string) => {
    setSelectedOrgans(prev =>
      prev.includes(organ) ? prev.filter(o => o !== organ) : [...prev, organ]
    );
  };

  const handleSubmit = async () => {
    if (!fullName || !email || selectedOrgans.length === 0) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('organ_donation_registrations').insert({
      patient_id: patientId,
      full_name: fullName,
      email,
      phone,
      organs_to_donate: selectedOrgans,
      is_confirmed: true
    });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'You are registered as an organ donor! Thank you for saving lives.' });
      setIsConfirmed(true);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Organ Donation</h1>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="card-shadow bg-gradient-to-br from-red-50 to-pink-50 border-red-100">
          <CardContent className="p-6 text-center">
            <Heart className="h-12 w-12 mx-auto mb-4 text-red-500" />
            <p className="text-3xl font-bold text-red-600">8</p>
            <p className="text-sm text-muted-foreground">Lives can be saved by 1 donor</p>
          </CardContent>
        </Card>
        <Card className="card-shadow bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-100">
          <CardContent className="p-6 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-blue-500" />
            <p className="text-3xl font-bold text-blue-600">500K+</p>
            <p className="text-sm text-muted-foreground">People waiting for transplants</p>
          </CardContent>
        </Card>
        <Card className="card-shadow bg-gradient-to-br from-green-50 to-emerald-50 border-green-100">
          <CardContent className="p-6 text-center">
            <Activity className="h-12 w-12 mx-auto mb-4 text-green-500" />
            <p className="text-3xl font-bold text-green-600">90%</p>
            <p className="text-sm text-muted-foreground">Transplants are successful</p>
          </CardContent>
        </Card>
      </div>

      {isConfirmed ? (
        <Card className="card-shadow">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Thank You!</h2>
            <p className="text-muted-foreground mb-4">
              You are registered as an organ donor. Your decision can save multiple lives.
            </p>
            <Badge className="bg-green-500">Registered Donor</Badge>
          </CardContent>
        </Card>
      ) : (
        <Card className="card-shadow">
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Register as an Organ Donor</h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Select Organs to Donate *</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {organs.map(organ => (
                    <Button
                      key={organ}
                      type="button"
                      variant={selectedOrgans.includes(organ) ? 'default' : 'outline'}
                      onClick={() => toggleOrgan(organ)}
                      className={selectedOrgans.includes(organ) ? 'bg-primary' : ''}
                    >
                      {selectedOrgans.includes(organ) && <Check className="h-4 w-4 mr-1" />}
                      {organ}
                    </Button>
                  ))}
                </div>
              </div>

              <Button className="w-full bg-primary" onClick={handleSubmit}>
                Register as Donor
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
