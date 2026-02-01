import React, { useState, useEffect, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { authAPI } from '@/utils/api';
import { patientsAPI } from '@/utils/api';

// Import your images
import patientManagementImage from '@/images/patient management.jpg';
import appointmentSchedulingImage from '@/images/appointment scheduling.jpg';
import electronicHealthRecordsImage from '@/images/Electronic Health Records.jpg';
import analyticsReportingImage from '@/images/analytics and report.jpg';
import invoicesBillingImage from '@/images/invoices and biling.jpg';
import realTimeMonitoringImage from '@/images/real time monitoring.jpg';

import { 
  Stethoscope, Eye, EyeOff, Mail, Lock, User, ArrowRight, Shield, 
  Phone, MapPin, MessageCircle, HelpCircle, Home, Plus, Calendar,
  Clock, Users, FileText, BarChart3, Smartphone, Heart, Activity,
  ClipboardList, Settings, Ambulance, Pill, Microscope, Monitor,
  Brain, Database, Cloud, ShieldCheck, Zap, Globe, Award, CheckCircle,
  Star, ChevronRight, Video, CreditCard, FileSearch, Bell, Download,
  Upload, Filter, Search, Menu, X, DownloadCloud, Smartphone as Mobile,
  Tablet, Laptop, Server, Wifi, WifiOff, Battery, BatteryCharging,
  Cpu, MemoryStick, HardDrive, Network, ShieldAlert, ArrowDown,
  Sun, Moon, Monitor as Screen
} from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const patientLoginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const patientRegisterSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  phoneNumber: z.string().min(10, 'Please enter a valid phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
  age: z.string().min(1, 'Age is required').transform(val => parseInt(val)),
  gender: z.string().min(1, 'Gender is required'),
  bloodGroup: z.string().min(1, 'Blood group is required'),
  address: z.object({
    street: z.string().min(5, 'Street address is required'),
    city: z.string().min(2, 'City is required'),
    state: z.string().min(2, 'State is required'),
    zipCode: z.string().min(5, 'ZIP code is required'),
    country: z.string().default('USA')
  }),
  emergencyContact: z.object({
    name: z.string().min(2, 'Emergency contact name is required'),
    relationship: z.string().min(2, 'Relationship is required'),
    phoneNumber: z.string().min(10, 'Emergency contact phone is required')
  }),
  insuranceInfo: z.object({
    provider: z.string().min(2, 'Insurance provider is required'),
    policyNumber: z.string().min(2, 'Policy number is required')
  })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Icon component mapping
const IconComponent = ({ iconName, ...props }) => {
  const icons = {
    Users, Calendar, FileText, BarChart3, Video, Activity,
    CreditCard, Microscope, Pill, Ambulance, Monitor, Brain
  };
  
  const IconComponent = icons[iconName];
  return IconComponent ? <IconComponent {...props} /> : null;
};

const Login = () => {
  const { login, user, isLoading, patientLogin } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [currentView, setCurrentView] = useState('staff');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [systemStatus, setSystemStatus] = useState({
    servers: 'online',
    database: 'online',
    network: 'online',
    api: 'online'
  });
  const [activeDemo, setActiveDemo] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [theme, setTheme] = useState('dark');
  const [patientLoginError, setPatientLoginError] = useState('');
  const [patientRegisterError, setPatientRegisterError] = useState('');
  const [patientRegisterSuccess, setPatientRegisterSuccess] = useState('');
  
  const featuresRef = useRef(null);
  const faqsRef = useRef(null);
  const contactRef = useRef(null);
  const heroRef = useRef(null);
  
  const navigate = useNavigate();
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({
    resolver: zodResolver(loginSchema)
  });

  const {
    register: registerPatient,
    handleSubmit: handleSubmitPatient,
    formState: { errors: patientErrors, isSubmitting: isPatientSubmitting },
    setError: setPatientError,
    reset: resetPatientLogin
  } = useForm({
    resolver: zodResolver(patientLoginSchema)
  });

  const {
    register: registerPatientRegister,
    handleSubmit: handleSubmitPatientRegister,
    formState: { errors: registerErrors, isSubmitting: isRegisterSubmitting },
    setError: setRegisterError,
    watch,
    reset: resetPatientRegister
  } = useForm({
    resolver: zodResolver(patientRegisterSchema)
  });

  // Theme effect
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  // Scroll to section
  const scrollToSection = (sectionRef) => {
    sectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // System status simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemStatus(prev => ({
        servers: Math.random() > 0.1 ? 'online' : 'degraded',
        database: 'online',
        network: Math.random() > 0.15 ? 'online' : 'degraded',
        api: 'online'
      }));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Active section observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { threshold: 0.5 }
    );

    const sections = [heroRef, featuresRef, faqsRef, contactRef];
    sections.forEach(ref => {
      if (ref.current) observer.observe(ref.current);
    });

    return () => observer.disconnect();
  }, []);

  // Redirect if already logged in
  if (user) {
    const roleBasedRedirect = {
      admin: '/admin/dashboard',
      doctor: '/doctor/dashboard',
      receptionist: '/receptionist/dashboard',
      patient: '/patient/book-appointment',
      nurse: '/doctor/dashboard',
      staff: '/admin/dashboard'
    };
    return <Navigate to={roleBasedRedirect[user.role] || '/dashboard'} replace />;
  }

const handleLogin = async (data) => {
  try {
    const result = await login(data.email, data.password);
    if (!result.success) {
      setError('email', { message: result.error });
      setError('password', { message: result.error });
    }
  } catch (error) {
    console.error('Login error:', error);
    setError('email', { message: 'Login failed. Please try again.' });
  }
};

const handlePatientLogin = async (data) => {
  try {
    setPatientLoginError('');
    console.log('🔐 Attempting patient login for:', data.email);

    // Use the AuthContext patientLogin function
    const result = await patientLogin(data.email, data.password);
    
    if (!result.success) {
      setPatientLoginError(result.error);
    }
    // If successful, the redirect will happen automatically via AuthContext
  } catch (error) {
    console.error('❌ Patient login error:', error);
    setPatientLoginError(error.message || 'Login failed. Please try again.');
  }
};

// Keep this as a backup direct method (you can remove it if the AuthContext method works)
const handlePatientLoginDirect = async (data) => {
  try {
    console.log('🔄 Using direct patient login implementation');
    
    // Use the patients API to search for the patient
    const patientsResponse = await patientsAPI.getPatients({
      search: data.email,
      limit: 1
    });

    if (!patientsResponse.patients || patientsResponse.patients.length === 0) {
      throw new Error('Patient not found with this email');
    }

    const patient = patientsResponse.patients[0];
    
    console.log('✅ Patient found:', patient.email);
    
    // Store patient data in localStorage
    const patientUserData = {
      id: patient.id,
      _id: patient._id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      email: patient.email,
      phoneNumber: patient.phoneNumber,
      fullName: patient.fullName,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      role: 'patient',
      address: patient.address,
      emergencyContact: patient.emergencyContact,
      insuranceInfo: patient.insuranceInfo
    };
    
    localStorage.setItem('authToken', 'patient-token-' + Date.now());
    localStorage.setItem('hms_user', JSON.stringify(patientUserData));
    
    console.log('✅ Direct patient login successful, redirecting...');
    
    // Force a page reload to update the auth context
    window.location.href = '/patient/book-appointment';
    
  } catch (error) {
    console.error('❌ Direct patient login error:', error);
    throw new Error(error.message || 'Login failed. Please try again.');
  }
};

const handlePatientRegister = async (data) => {
  try {
    setPatientRegisterError('');
    setPatientRegisterSuccess('');

    // Prepare patient data for registration
    const patientData = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phoneNumber: data.phoneNumber,
      age: data.age,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      address: data.address,
      emergencyContact: data.emergencyContact,
      insuranceInfo: data.insuranceInfo,
      maritalStatus: 'single',
      occupation: '',
      isActive: true
    };

    console.log('Registering patient:', patientData);

    const response = await patientsAPI.createPatient(patientData);
    
    if (response.id) {
      setPatientRegisterSuccess('Patient account created successfully! You can now login.');
      resetPatientRegister();
      
      // Auto-switch to login tab after successful registration
      setTimeout(() => {
        const loginTab = document.querySelector('[value="login"]');
        if (loginTab) loginTab.click();
      }, 3000);
    } else {
      throw new Error(response.error || 'Registration failed');
    }
  } catch (error) {
    console.error('Patient registration error:', error);
    const errorMessage = error.response?.data?.error || 
                        error.response?.data?.message || 
                        error.message ||
                        'Registration failed. Please try again.';
    setPatientRegisterError(errorMessage);
  }
};

  const handleForgotPassword = () => {
    alert('Password reset link has been sent to your email!');
    setShowForgotPassword(false);
  };

  // Medical Icon
  const MedicalIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-blue-600 dark:text-cyan-400">
      <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
      <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
    </svg>
  );

  // Theme-based styling variables
  const themeStyles = {
    dark: {
      bg: 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900',
      cardBg: 'bg-gray-800/80',
      cardBorder: 'border-cyan-400/30',
      text: {
        primary: 'text-white',
        secondary: 'text-cyan-100/80',
        accent: 'text-cyan-400',
        muted: 'text-gray-300'
      },
      button: {
        primary: 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700',
        outline: 'border-cyan-400/30 text-cyan-400 hover:bg-cyan-500/10'
      }
    },
    light: {
      bg: 'bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50',
      cardBg: 'bg-white/90',
      cardBorder: 'border-blue-300/50',
      text: {
        primary: 'text-gray-900',
        secondary: 'text-gray-600',
        accent: 'text-blue-600',
        muted: 'text-gray-500'
      },
      button: {
        primary: 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700',
        outline: 'border-blue-300 text-blue-600 hover:bg-blue-50'
      }
    }
  };

  const currentTheme = themeStyles[theme];

  // Features data with actual imported images
  const modules = [
    { 
      icon: 'Users',
      title: "Patient Management", 
      desc: "Complete patient registration, records, and history management",
      features: ["Patient Registration", "Medical History", "Insurance Management", "Patient Portal"],
      color: "from-cyan-500 to-blue-500",
      image: patientManagementImage
    },
    { 
      icon: 'Calendar',
      title: "Appointment Scheduling", 
      desc: "Smart scheduling with automated reminders and rescheduling",
      features: ["Online Booking", "Doctor Scheduling", "Waitlist Management", "SMS/Email Reminders"],
      color: "from-green-500 to-emerald-500",
      image: appointmentSchedulingImage
    },
    { 
      icon: 'FileText',
      title: "Electronic Health Records", 
      desc: "Comprehensive EHR with templates and clinical notes",
      features: ["Digital Charts", "Progress Notes", "Treatment Plans", "Clinical Templates"],
      color: "from-purple-500 to-pink-500",
      image: electronicHealthRecordsImage
    },
    { 
      icon: 'BarChart3',
      title: "Analytics & Reports", 
      desc: "Real-time analytics and custom reporting dashboards",
      features: ["Performance Metrics", "Financial Reports", "Clinical Analytics", "Custom Dashboards"],
      color: "from-orange-500 to-red-500",
      image: analyticsReportingImage
    },
    { 
      icon: 'CreditCard',
      title: "Invoices & Billing", 
      desc: "Automated billing, insurance claims, and payment processing",
      features: ["Automated Billing", "Insurance Claims", "Payment Tracking", "Revenue Reports"],
      color: "from-blue-500 to-cyan-500",
      image: invoicesBillingImage
    },
    { 
      icon: 'Activity',
      title: "Real-time Monitoring", 
      desc: "Live patient vital tracking and alert system",
      features: ["Vital Signs", "Alert System", "Trend Analysis", "Device Integration"],
      color: "from-green-500 to-teal-500",
      image: realTimeMonitoringImage
    }
  ];

  const features = [
    { icon: <Cloud className="w-5 h-5" />, text: "Cloud-Based Solution" },
    { icon: <ShieldCheck className="w-5 h-5" />, text: "HIPAA Compliant" },
    { icon: <Zap className="w-5 h-5" />, text: "Real-time Updates" },
    { icon: <Globe className="w-5 h-5" />, text: "Multi-language Support" },
    { icon: <Mobile className="w-5 h-5" />, text: "Mobile Responsive" },
    { icon: <Database className="w-5 h-5" />, text: "Data Backup & Recovery" }
  ];

  const faqs = [
    {
      question: "What makes MediCare Pro different from other hospital management systems?",
      answer: "MediCare Pro offers a comprehensive, integrated solution with AI-powered features, real-time analytics, and seamless multi-location management with zero downtime architecture."
    },
    {
      question: "How secure is patient data in MediCare Pro?",
      answer: "We use enterprise-grade security with end-to-end encryption, role-based access control, HIPAA compliance, and regular security audits to ensure complete data protection."
    },
    {
      question: "Can I manage multiple hospital locations with one account?",
      answer: "Yes, MediCare Pro supports unlimited multi-location management with centralized control, location-specific customization, and consolidated reporting."
    },
    {
      question: "Is telehealth integration included?",
      answer: "Absolutely! Our platform includes built-in telehealth capabilities for virtual consultations, remote patient monitoring, and e-prescriptions."
    },
    {
      question: "How does the billing and insurance module work?",
      answer: "Our system automates billing, insurance claims processing, payment tracking with real-time updates, TPA management, and comprehensive revenue cycle reporting."
    }
  ];

  const testimonials = [
    {
      name: "Dr. Sarah ",
      role: "Chief Medical Officer",
      hospital: "City General Hospital",
      content: "MediCare Pro transformed our hospital operations. The AI-powered diagnostics and seamless integration reduced diagnostic time by 40%.",
      rating: 5,
      avatar: "/api/placeholder/100/100?text=SJ"
    },
    {
      name: "Arun Kumar",
      role: "Hospital Administrator",
      hospital: "Metro Healthcare",
      content: "Implementation was smooth and the ROI was evident within months. The analytics dashboard provides incredible insights.",
      rating: 5,
      avatar: "/api/placeholder/100/100?text=RC"
    },
    {
      name: "Dr. Vignesh",
      role: "Head of Pediatrics",
      hospital: "Children's Specialty Center",
      content: "The patient management module is exceptional. It streamlined our workflows and improved patient satisfaction significantly.",
      rating: 4,
      avatar: "/api/placeholder/100/100?text=MR"
    }
  ];

  const systemStats = [
    { value: "500+", label: "Hospitals Trust Us" },
    { value: "50k+", label: "Daily Active Users" },
    { value: "99.9%", label: "Uptime" },
    { value: "24/7", label: "Support" }
  ];

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${currentTheme.bg}`}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-600 dark:border-cyan-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme.bg} relative overflow-x-hidden transition-colors duration-500`}>
      {/* Animated Background Elements */}
      <div className="fixed inset-0">
        {/* Floating particles */}
        {[...Array(theme === 'dark' ? 30 : 20)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute w-1 h-1 rounded-full ${
              theme === 'dark' ? 'bg-cyan-400' : 'bg-blue-400/50'
            }`}
            initial={{ 
              y: Math.random() * 100,
              x: Math.random() * 100,
              opacity: Math.random() * 0.5 + 0.2
            }}
            animate={{
              y: [Math.random() * 100, Math.random() * 100 + 50, Math.random() * 100],
              x: [Math.random() * 100, Math.random() * 100 + 30, Math.random() * 100],
              opacity: [0.2, 0.8, 0.2]
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              boxShadow: theme === 'dark' ? '0 0 8px #06b6d4, 0 0 12px #06b6d4' : '0 0 8px #3b82f6, 0 0 12px #3b82f6'
            }}
          />
        ))}
        
        {/* Glowing orbs */}
        <div className={`absolute -top-40 -left-40 w-80 h-80 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-cyan-500/10' : 'bg-blue-500/20'
        }`}></div>
        <div className={`absolute -bottom-40 -right-40 w-80 h-80 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-blue-500/10' : 'bg-indigo-500/20'
        }`}></div>
        <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-purple-500/5' : 'bg-cyan-500/10'
        }`}></div>
      </div>

      {/* Header */}
      <header className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b transition-colors duration-300 ${
        theme === 'dark' 
          ? 'bg-gray-900/80 border-cyan-500/20' 
          : 'bg-white/80 border-blue-300/50'
      }`}>
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <motion.div
                whileHover={{ rotate: 5, scale: 1.1 }}
                className={`p-2 rounded-xl border transition-colors ${
                  theme === 'dark' 
                    ? 'bg-cyan-500/10 border-cyan-400/30' 
                    : 'bg-blue-500/10 border-blue-400/30'
                }`}
              >
                <MedicalIcon />
              </motion.div>
              <div>
                <h1 className={`text-2xl font-bold bg-gradient-to-r ${
                  theme === 'dark' 
                    ? 'from-cyan-400 to-blue-400' 
                    : 'from-blue-600 to-cyan-600'
                } bg-clip-text text-transparent`}>
                  MediCare Pro
                </h1>
                <p className={`text-sm transition-colors ${
                  theme === 'dark' ? 'text-cyan-400/80' : 'text-blue-600/80'
                }`}>
                  Advanced Healthcare Management
                </p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              {[
                { name: 'Home', ref: heroRef, id: 'hero' },
                { name: 'Features', ref: featuresRef, id: 'features' },
                { name: 'FAQs', ref: faqsRef, id: 'faqs' },
                { name: 'Contact', ref: contactRef, id: 'contact' }
              ].map((item) => (
                <button
                  key={item.name}
                  onClick={() => scrollToSection(item.ref)}
                  className={`relative px-3 py-2 text-sm font-medium transition-all ${
                    activeSection === item.id 
                      ? (theme === 'dark' ? 'text-cyan-400' : 'text-blue-600')
                      : (theme === 'dark' ? 'text-gray-300 hover:text-cyan-300' : 'text-gray-600 hover:text-blue-600')
                  }`}
                >
                  {item.name}
                  {activeSection === item.id && (
                    <motion.div
                      layoutId="activeSection"
                      className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full ${
                        theme === 'dark' ? 'bg-cyan-400' : 'bg-blue-600'
                      }`}
                    />
                  )}
                </button>
              ))}
              
              {/* Theme Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleTheme}
                className={`p-2 rounded-lg border transition-colors ${
                  theme === 'dark' 
                    ? 'bg-cyan-500/10 border-cyan-400/30 text-cyan-400 hover:bg-cyan-500/20' 
                    : 'bg-blue-500/10 border-blue-400/30 text-blue-600 hover:bg-blue-500/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </motion.button>

              <div className="flex items-center space-x-2 text-sm">
                <div className={`w-2 h-2 rounded-full ${
                  systemStatus.servers === 'online' ? 'bg-green-500' : 'bg-yellow-500'
                }`} />
                <span className={theme === 'dark' ? 'text-cyan-400/80' : 'text-blue-600/80'}>
                  System Online
                </span>
              </div>
            </nav>

            {/* Mobile Menu Button */}
            <div className="flex items-center space-x-4 md:hidden">
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg ${
                  theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                }`}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button 
                className={theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={`md:hidden mt-4 space-y-3 pb-4 border-t transition-colors ${
                  theme === 'dark' ? 'border-cyan-500/20' : 'border-blue-300/50'
                } pt-4`}
              >
                {[
                  { name: 'Home', ref: heroRef },
                  { name: 'Features', ref: featuresRef },
                  { name: 'FAQs', ref: faqsRef },
                  { name: 'Contact', ref: contactRef }
                ].map((item) => (
                  <button
                    key={item.name}
                    onClick={() => { scrollToSection(item.ref); setMobileMenuOpen(false); }}
                    className={`block w-full text-left py-2 text-lg font-medium transition-colors ${
                      theme === 'dark' 
                        ? 'text-cyan-300 hover:text-cyan-400' 
                        : 'text-blue-600 hover:text-blue-700'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Hero Section */}
      <section id="hero" ref={heroRef} className="min-h-screen flex items-center justify-center pt-20 pb-16">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left Side - Branding & Features */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-8"
            >
              {/* Main Heading */}
              <div className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-400/30'
                      : 'bg-blue-500/10 text-blue-600 border-blue-400/30'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Leading Hospital Management Software</span>
                </motion.div>

                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className={`text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}
                >
                  Complete{' '}
                  <span className={`bg-gradient-to-r bg-clip-text text-transparent animate-pulse ${
                    theme === 'dark'
                      ? 'from-cyan-400 via-blue-500 to-cyan-400'
                      : 'from-blue-600 via-cyan-600 to-blue-600'
                  }`}>
                    Healthcare
                  </span>{' '}
                  Management Solution
                </motion.h1>

                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className={`text-xl leading-relaxed ${
                    theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
                  }`}
                >
                  With Admin Login , Receptionist Handle , Out-Patient Management, daycare, Individual Doctor's login functionality, Patient Portal , Access to records, pharmacy and Billing: all under one roof. 
                  MediCare Pro is a comprehensive solution provider for hospitals and medical agencies.
                </motion.p>
              </div>

              {/* System Stats */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="grid grid-cols-2 lg:grid-cols-4 gap-4"
              >
                {systemStats.map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                    whileHover={{ scale: 1.05 }}
                    className={`text-center p-4 rounded-xl border backdrop-blur-sm transition-all group ${
                      theme === 'dark'
                        ? 'bg-gray-800/50 border-cyan-400/20 hover:border-cyan-400/40'
                        : 'bg-white/50 border-blue-300/50 hover:border-blue-400/60'
                    }`}
                  >
                    <div className={`text-2xl font-bold transition-colors ${
                      theme === 'dark'
                        ? 'text-cyan-400 group-hover:text-cyan-300'
                        : 'text-blue-600 group-hover:text-blue-700'
                    }`}>
                      {stat.value}
                    </div>
                    <div className={`text-sm mt-1 ${
                      theme === 'dark' ? 'text-cyan-300/80' : 'text-gray-600'
                    }`}>
                      {stat.label}
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              {/* Trusted By Badges */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex flex-wrap gap-4 items-center"
              >
                <span className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-600'
                }`}>
                  Trusted by:
                </span>
                {['Hospital A', 'Clinic B', 'Medical Center C', 'Health System D'].map((name, index) => (
                  <motion.div
                    key={name}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      theme === 'dark'
                        ? 'bg-cyan-500/10 text-cyan-400 border-cyan-400/30'
                        : 'bg-blue-500/10 text-blue-600 border-blue-400/30'
                    }`}
                  >
                    {name}
                  </motion.div>
                ))}
              </motion.div>

              {/* Scroll Indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="flex justify-center lg:justify-start"
              >
                <button
                  onClick={() => scrollToSection(featuresRef)}
                  className={`flex items-center space-x-2 transition-colors group ${
                    theme === 'dark' ? 'text-cyan-400 hover:text-cyan-300' : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  <span className="text-sm">Explore Features</span>
                  <motion.div
                    animate={{ y: [0, 5, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    <ArrowDown className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </motion.div>
                </button>
              </motion.div>
            </motion.div>

            {/* Right Side - Login Forms */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="flex justify-center"
            >
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="w-full max-w-md"
              >
                <Card className={`w-full backdrop-blur-md border-0 shadow-2xl rounded-2xl overflow-hidden transition-all duration-500 group relative ${
                  theme === 'dark'
                    ? 'bg-gray-800/80 border-cyan-400/30 hover:border-cyan-400/50'
                    : 'bg-white/90 border-blue-300/50 hover:border-blue-400/60'
                }`}>
                  {/* Glow effect */}
                  <div className={`absolute inset-0 bg-gradient-to-r rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
                    theme === 'dark'
                      ? 'from-cyan-500/10 to-blue-500/10'
                      : 'from-blue-500/10 to-cyan-500/10'
                  }`}></div>
                  
                  <CardContent className="p-8 relative z-10">
                    <Tabs defaultValue="staff" className="w-full">
                      <TabsList className={`grid w-full grid-cols-2 p-2 rounded-xl mb-6 transition-colors ${
                        theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100/50'
                      }`}>
                        <TabsTrigger 
                          value="staff" 
                          className={`data-[state=active]:border data-[state=active]:text-cyan-400 border border-transparent rounded-lg transition-all ${
                            theme === 'dark'
                              ? 'data-[state=active]:bg-cyan-500/20 data-[state=active]:border-cyan-400/50 text-gray-300'
                              : 'data-[state=active]:bg-blue-500/20 data-[state=active]:border-blue-400/50 data-[state=active]:text-blue-600 text-gray-600'
                          }`}
                          onClick={() => setCurrentView('staff')}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Doctor Login
                        </TabsTrigger>
                        <TabsTrigger 
                          value="patient"
                          className={`data-[state=active]:border data-[state=active]:text-cyan-400 border border-transparent rounded-lg transition-all ${
                            theme === 'dark'
                              ? 'data-[state=active]:bg-cyan-500/20 data-[state=active]:border-cyan-400/50 text-gray-300'
                              : 'data-[state=active]:bg-blue-500/20 data-[state=active]:border-blue-400/50 data-[state=active]:text-blue-600 text-gray-600'
                          }`}
                          onClick={() => setCurrentView('patient')}
                        >
                          <User className="w-4 h-4 mr-2" />
                          Patient Login
                        </TabsTrigger>
                      </TabsList>

                      {/* Staff Login */}
                      <TabsContent value="staff" className="space-y-6">
                        <div className="text-center mb-2">
                          <h2 className={`text-2xl font-bold ${
                            theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                          }`}>
                            Doctor Login
                          </h2>
                          <p className={theme === 'dark' ? 'text-cyan-400/80 mt-1' : 'text-gray-600 mt-1'}>
                            Access your healthcare management dashboard
                          </p>
                        </div>

                        <form onSubmit={handleSubmit(handleLogin)} className="space-y-5">
                          <div>
                            <Label htmlFor="email" className={`mb-2 block font-medium ${
                              theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                            }`}>
                              Email Address
                            </Label>
                            <div className="relative">
                              <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                                theme === 'dark' ? 'text-cyan-400/50' : 'text-gray-400'
                              }`} />
                              <Input
                                id="email"
                                type="email"
                                {...register('email')}
                                className={`pl-10 h-12 rounded-xl transition-colors ${
                                  theme === 'dark'
                                    ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                }`}
                                placeholder="Enter your email"
                              />
                            </div>
                            {errors.email && (
                              <p className="text-red-500 text-sm mt-2 flex items-center">
                                <ShieldAlert className="w-4 h-4 mr-1" />
                                {errors.email.message}
                              </p>
                            )}
                          </div>

                          <div>
                            <Label htmlFor="password" className={`mb-2 block font-medium ${
                              theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                            }`}>
                              Password
                            </Label>
                            <div className="relative">
                              <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                                theme === 'dark' ? 'text-cyan-400/50' : 'text-gray-400'
                              }`} />
                              <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                {...register('password')}
                                className={`pl-10 pr-10 h-12 rounded-xl transition-colors ${
                                  theme === 'dark'
                                    ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                }`}
                                placeholder="Enter your password"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className={`absolute right-3 top-1/2 transform -translate-y-1/2 transition p-1 rounded-md ${
                                  theme === 'dark'
                                    ? 'text-cyan-400/70 hover:text-cyan-400 hover:bg-cyan-400/10'
                                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                                }`}
                              >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                              </button>
                            </div>
                            {errors.password && (
                              <p className="text-red-500 text-sm mt-2 flex items-center">
                                <ShieldAlert className="w-4 h-4 mr-1" />
                                {errors.password.message}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setShowForgotPassword(true)}
                              className={`text-sm font-medium transition-colors ${
                                theme === 'dark' ? 'text-cyan-400 hover:text-cyan-300' : 'text-blue-600 hover:text-blue-700'
                              }`}
                            >
                              Forgot Password?
                            </button>
                          </div>

                          <motion.button
                            whileHover={{ 
                              scale: 1.03,
                              boxShadow: theme === 'dark' 
                                ? "0 0 20px rgba(6, 182, 212, 0.5)"
                                : "0 0 20px rgba(59, 130, 246, 0.5)"
                            }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={isLoading || isSubmitting}
                            className={`w-full text-white rounded-xl font-medium text-sm tracking-wide focus:outline-none focus:ring-4 transition-all duration-300 disabled:opacity-50 relative overflow-hidden group flex items-center justify-center py-3.5 h-12 ${
                              theme === 'dark'
                                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 focus:ring-cyan-500/30'
                                : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 focus:ring-blue-500/30'
                            }`}
                          >
                            <ArrowRight className="w-5 h-5 mr-2" />
                            <span className="relative z-10">
                              {(isLoading || isSubmitting) ? "Signing in..." : "Sign In to Dashboard"}
                            </span>
                            <motion.span 
                              className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
                                theme === 'dark'
                                  ? 'bg-gradient-to-r from-cyan-600 to-blue-700'
                                  : 'bg-gradient-to-r from-blue-600 to-cyan-700'
                              }`}
                              initial={false}
                              animate={{ opacity: 0 }}
                              whileHover={{ opacity: 1 }}
                            />
                          </motion.button>
                        </form>

                        {/* <div className={`pt-4 border-t ${
                          theme === 'dark' ? 'border-cyan-400/20' : 'border-gray-200'
                        }`}>
                          <div className={`text-center text-sm ${
                            theme === 'dark' ? 'text-cyan-400/80' : 'text-gray-600'
                          }`}>
                            <strong>Demo Credentials:</strong> admin@hospital.com / password123
                          </div>
                        </div> */}
                      </TabsContent>

                      {/* Patient Portal */}
                      <TabsContent value="patient" className="space-y-6">
                        <div className="text-center mb-2">
                          <h2 className={`text-2xl font-bold ${
                            theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                          }`}>
                            Patient Login
                          </h2>
                          <p className={theme === 'dark' ? 'text-cyan-400/80 mt-1' : 'text-gray-600 mt-1'}>
                            Access your medical records and appointments
                          </p>
                        </div>

                        {/* Patient Login Error Message */}
                        {patientLoginError && (
                          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                            <p className="text-red-500 text-sm flex items-center">
                              <ShieldAlert className="w-4 h-4 mr-2" />
                              {patientLoginError}
                            </p>
                          </div>
                        )}

                        {/* Patient Register Success Message */}
                        {patientRegisterSuccess && (
                          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                            <p className="text-green-500 text-sm flex items-center">
                              <CheckCircle className="w-4 h-4 mr-2" />
                              {patientRegisterSuccess}
                            </p>
                          </div>
                        )}

                        <Tabs defaultValue="login" className="w-full">
                          <TabsList className={`grid w-full grid-cols-2 p-2 rounded-xl mb-6 transition-colors ${
                            theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100/50'
                          }`}>
                            <TabsTrigger value="login" className={`data-[state=active]:border data-[state=active]:text-cyan-400 border border-transparent rounded-lg transition-all ${
                              theme === 'dark'
                                ? 'data-[state=active]:bg-cyan-500/20 data-[state=active]:border-cyan-400/50 text-gray-300'
                                : 'data-[state=active]:bg-blue-500/20 data-[state=active]:border-blue-400/50 data-[state=active]:text-blue-600 text-gray-600'
                            }`}>
                              Login
                            </TabsTrigger>
                            <TabsTrigger value="register" className={`data-[state=active]:border data-[state=active]:text-cyan-400 border border-transparent rounded-lg transition-all ${
                              theme === 'dark'
                                ? 'data-[state=active]:bg-cyan-500/20 data-[state=active]:border-cyan-400/50 text-gray-300'
                                : 'data-[state=active]:bg-blue-500/20 data-[state=active]:border-blue-400/50 data-[state=active]:text-blue-600 text-gray-600'
                            }`}>
                              Register
                            </TabsTrigger>
                          </TabsList>

                          {/* Patient Login */}
                          <TabsContent value="login" className="space-y-5">
                            <form onSubmit={handleSubmitPatient(handlePatientLogin)} className="space-y-5">
                              <div>
                                <Label htmlFor="patient-email" className={`mb-2 block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Email Address
                                </Label>
                                <div className="relative">
                                  <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                                    theme === 'dark' ? 'text-cyan-400/50' : 'text-gray-400'
                                  }`} />
                                  <Input
                                    id="patient-email"
                                    type="email"
                                    {...registerPatient('email')}
                                    className={`pl-10 h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Enter your email"
                                  />
                                </div>
                                {patientErrors.email && (
                                  <p className="text-red-500 text-sm mt-2">{patientErrors.email.message}</p>
                                )}
                              </div>

                              <div>
                                <Label htmlFor="patient-password" className={`mb-2 block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Password
                                </Label>
                                <div className="relative">
                                  <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                                    theme === 'dark' ? 'text-cyan-400/50' : 'text-gray-400'
                                  }`} />
                                  <Input
                                    id="patient-password"
                                    type={showPassword ? 'text' : 'password'}
                                    {...registerPatient('password')}
                                    className={`pl-10 pr-10 h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Enter your password"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className={`absolute right-3 top-1/2 transform -translate-y-1/2 transition p-1 rounded-md ${
                                      theme === 'dark'
                                        ? 'text-cyan-400/70 hover:text-cyan-400 hover:bg-cyan-400/10'
                                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                                    }`}
                                  >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                  </button>
                                </div>
                                {patientErrors.password && (
                                  <p className="text-red-500 text-sm mt-2">{patientErrors.password.message}</p>
                                )}
                              </div>

                              <Button
                                type="submit"
                                disabled={isPatientSubmitting}
                                className={`w-full text-white py-3 h-12 rounded-xl font-semibold transition-all ${
                                  theme === 'dark'
                                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
                                    : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700'
                                }`}
                              >
                                {isPatientSubmitting ? "Signing in..." : "Access Patient Portal"}
                              </Button>
                            </form>

                            <div className="text-center">
                              <button
                                type="button"
                                onClick={() => setShowForgotPassword(true)}
                                className={`text-sm font-medium transition-colors ${
                                  theme === 'dark' ? 'text-cyan-400 hover:text-cyan-300' : 'text-blue-600 hover:text-blue-700'
                                }`}
                              >
                                Forgot your password?
                              </button>
                            </div>
                          </TabsContent>

                          {/* Patient Registration */}
                          <TabsContent value="register" className="space-y-4">
                            {patientRegisterError && (
                              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                                <p className="text-red-500 text-sm">
                                  {patientRegisterError}
                                </p>
                              </div>
                            )}

                            <form onSubmit={handleSubmitPatientRegister(handlePatientRegister)} className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="firstName" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    First Name
                                  </Label>
                                  <Input
                                    id="firstName"
                                    type="text"
                                    {...registerPatientRegister('firstName')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="First name"
                                  />
                                  {registerErrors.firstName && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.firstName.message}</p>
                                  )}
                                </div>

                                <div>
                                  <Label htmlFor="lastName" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    Last Name
                                  </Label>
                                  <Input
                                    id="lastName"
                                    type="text"
                                    {...registerPatientRegister('lastName')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Last name"
                                  />
                                  {registerErrors.lastName && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.lastName.message}</p>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="age" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    Age
                                  </Label>
                                  <Input
                                    id="age"
                                    type="number"
                                    {...registerPatientRegister('age')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Age"
                                  />
                                  {registerErrors.age && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.age.message}</p>
                                  )}
                                </div>

                                <div>
                                  <Label htmlFor="gender" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    Gender
                                  </Label>
                                  <select
                                    id="gender"
                                    {...registerPatientRegister('gender')}
                                    className={`w-full h-12 px-3 border rounded-xl focus:ring-20 transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                  >
                                    <option value="" className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>Select</option>
                                    <option value="male" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>Male</option>
                                    <option value="female" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>Female</option>
                                    <option value="other" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>Other</option>
                                  </select>
                                  {registerErrors.gender && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.gender.message}</p>
                                  )}
                                </div>
                              </div>

                              <div>
                                <Label htmlFor="register-email" className={`mb-2 block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Email Address
                                </Label>
                                <Input
                                  id="register-email"
                                  type="email"
                                  {...registerPatientRegister('email')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Enter your email"
                                />
                                {registerErrors.email && (
                                  <p className="text-red-500 text-sm mt-2">{registerErrors.email.message}</p>
                                )}
                              </div>

                              <div>
                                <Label htmlFor="phoneNumber" className={`mb-2 block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Phone Number
                                </Label>
                                <Input
                                  id="phoneNumber"
                                  type="tel"
                                  {...registerPatientRegister('phoneNumber')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Enter your phone number"
                                />
                                {registerErrors.phoneNumber && (
                                  <p className="text-red-500 text-sm mt-2">{registerErrors.phoneNumber.message}</p>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label htmlFor="bloodGroup" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    Blood Group
                                  </Label>
                                  <select
                                    id="bloodGroup"
                                    {...registerPatientRegister('bloodGroup')}
                                    className={`w-full h-12 px-3 border rounded-xl focus:ring-20 transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                  >
                                    <option value="" className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>Select</option>
                                    <option value="A+" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>A+</option>
                                    <option value="A-" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>A-</option>
                                    <option value="B+" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>B+</option>
                                    <option value="B-" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>B-</option>
                                    <option value="AB+" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>AB+</option>
                                    <option value="AB-" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>AB-</option>
                                    <option value="O+" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>O+</option>
                                    <option value="O-" className={theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}>O-</option>
                                  </select>
                                  {registerErrors.bloodGroup && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.bloodGroup.message}</p>
                                  )}
                                </div>

                                <div>
                                  <Label htmlFor="register-password" className={`mb-2 block font-medium ${
                                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                  }`}>
                                    Password
                                  </Label>
                                  <Input
                                    id="register-password"
                                    type="password"
                                    {...registerPatientRegister('password')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Create a password"
                                  />
                                  {registerErrors.password && (
                                    <p className="text-red-500 text-sm mt-2">{registerErrors.password.message}</p>
                                  )}
                                </div>
                              </div>

                              <div>
                                <Label htmlFor="confirmPassword" className={`mb-2 block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Confirm Password
                                </Label>
                                <Input
                                  id="confirmPassword"
                                  type="password"
                                  {...registerPatientRegister('confirmPassword')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Confirm your password"
                                />
                                {registerErrors.confirmPassword && (
                                  <p className="text-red-500 text-sm mt-2">{registerErrors.confirmPassword.message}</p>
                                )}
                              </div>

                              {/* Address Fields */}
                              <div className="space-y-4">
                                <Label className={`block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Address
                                </Label>
                                <Input
                                  type="text"
                                  {...registerPatientRegister('address.street')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Street Address"
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <Input
                                    type="text"
                                    {...registerPatientRegister('address.city')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="City"
                                  />
                                  <Input
                                    type="text"
                                    {...registerPatientRegister('address.state')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="State"
                                  />
                                </div>
                                <Input
                                  type="text"
                                  {...registerPatientRegister('address.zipCode')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="ZIP Code"
                                />
                              </div>

                              {/* Emergency Contact */}
                              <div className="space-y-4">
                                <Label className={`block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Emergency Contact
                                </Label>
                                <Input
                                  type="text"
                                  {...registerPatientRegister('emergencyContact.name')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Emergency Contact Name"
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <Input
                                    type="text"
                                    {...registerPatientRegister('emergencyContact.relationship')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Relationship"
                                  />
                                  <Input
                                    type="text"
                                    {...registerPatientRegister('emergencyContact.phoneNumber')}
                                    className={`h-12 rounded-xl transition-colors ${
                                      theme === 'dark'
                                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                    }`}
                                    placeholder="Phone Number"
                                  />
                                </div>
                              </div>

                              {/* Insurance Info */}
                              <div className="space-y-4">
                                <Label className={`block font-medium ${
                                  theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                                }`}>
                                  Insurance Information
                                </Label>
                                <Input
                                  type="text"
                                  {...registerPatientRegister('insuranceInfo.provider')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Insurance Provider"
                                />
                                <Input
                                  type="text"
                                  {...registerPatientRegister('insuranceInfo.policyNumber')}
                                  className={`h-12 rounded-xl transition-colors ${
                                    theme === 'dark'
                                      ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                  placeholder="Policy Number"
                                />
                              </div>

                              <Button
                                type="submit"
                                disabled={isRegisterSubmitting}
                                className={`w-full text-white py-3 h-12 rounded-xl font-semibold transition-all ${
                                  theme === 'dark'
                                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
                                    : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700'
                                }`}
                              >
                                {isRegisterSubmitting ? "Creating Account..." : "Create Patient Account"}
                              </Button>
                            </form>
                          </TabsContent>
                        </Tabs>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" ref={featuresRef} className={`py-20 transition-colors duration-500 ${
        theme === 'dark' ? 'bg-gray-800/50' : 'bg-white/50'
      }`}>
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className={`text-4xl lg:text-5xl font-bold mb-6 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Powerful <span className={`bg-gradient-to-r bg-clip-text text-transparent ${
                theme === 'dark' ? 'from-cyan-400 to-blue-400' : 'from-blue-600 to-cyan-600'
              }`}>Features</span>
            </h2>
            <p className={`text-xl max-w-3xl mx-auto ${
              theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
            }`}>
              Discover our comprehensive suite of healthcare management tools designed to streamline your medical facility operations
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {modules.map((module, index) => (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ 
                  scale: 1.05,
                  y: -10,
                  boxShadow: theme === 'dark' 
                    ? "0 20px 40px rgba(6, 182, 212, 0.3)"
                    : "0 20px 40px rgba(59, 130, 246, 0.2)"
                }}
                className={`group relative backdrop-blur-sm rounded-2xl p-6 border transition-all duration-500 overflow-hidden ${
                  theme === 'dark'
                    ? 'bg-gray-800/80 border-cyan-400/20 hover:border-cyan-400/40'
                    : 'bg-white/80 border-blue-300/50 hover:border-blue-400/60'
                }`}
              >
                {/* Gradient overlay */}
                <div className={`absolute inset-0 bg-gradient-to-br ${module.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500 rounded-2xl`}></div>
                
                {/* Neon glow effect */}
                <div className={`absolute inset-0 border-2 border-transparent bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl blur-sm group-hover:blur-md ${
                  theme === 'dark'
                    ? 'from-cyan-400/0 via-cyan-400/20 to-cyan-400/0'
                    : 'from-blue-400/0 via-blue-400/20 to-blue-400/0'
                }`}></div>
                
                <div className="relative z-10">
                  {/* Actual image */}
                  <div className="mb-4 rounded-xl overflow-hidden bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700 h-32 flex items-center justify-center">
                    <img 
                      src={module.image} 
                      alt={module.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-start justify-between mb-4">
                    <div className={`bg-gradient-to-r ${module.color} p-3 rounded-xl text-white group-hover:scale-110 transition-transform duration-300`}>
                      <IconComponent iconName={module.icon} className="w-6 h-6" />
                    </div>
                    <ChevronRight className={`w-5 h-5 transition-colors mt-1 ${
                      theme === 'dark' 
                        ? 'text-cyan-400/50 group-hover:text-cyan-400' 
                        : 'text-blue-400/50 group-hover:text-blue-600'
                    }`} />
                  </div>
                  <h3 className={`text-xl font-bold mb-3 group-hover:transition-colors ${
                    theme === 'dark' 
                      ? 'text-white group-hover:text-cyan-300' 
                      : 'text-gray-900 group-hover:text-blue-700'
                  }`}>
                    {module.title}
                  </h3>
                  <p className={`text-sm mb-4 leading-relaxed ${
                    theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
                  }`}>
                    {module.desc}
                  </p>
                  <div className="space-y-2">
                    {module.features.map((feature, idx) => (
                      <div key={idx} className={`flex items-center text-sm ${
                        theme === 'dark' ? 'text-cyan-200/90' : 'text-gray-700'
                      }`}>
                        <CheckCircle className={`w-4 h-4 mr-2 flex-shrink-0 ${
                          theme === 'dark' ? 'text-cyan-400' : 'text-green-500'
                        }`} />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Testimonials Section */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-20"
          >
            <h3 className={`text-3xl font-bold text-center mb-12 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Trusted by Healthcare Professionals
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.2 }}
                  className={`p-6 rounded-2xl border backdrop-blur-sm transition-all ${
                    theme === 'dark'
                      ? 'bg-gray-800/50 border-cyan-400/20 hover:border-cyan-400/40'
                      : 'bg-white/80 border-blue-300/50 hover:border-blue-400/60'
                  }`}
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center text-white font-bold">
                      {testimonial.avatar.split('text=')[1]}
                    </div>
                    <div>
                      <h4 className={`font-semibold ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                      }`}>
                        {testimonial.name}
                      </h4>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-cyan-400/80' : 'text-gray-600'
                      }`}>
                        {testimonial.role}
                      </p>
                    </div>
                  </div>
                  <p className={`mb-3 ${
                    theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
                  }`}>
                    {testimonial.content}
                  </p>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < testimonial.rating
                            ? 'text-yellow-400 fill-current'
                            : theme === 'dark' ? 'text-gray-600' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQs Section */}
      <section id="faqs" ref={faqsRef} className={`py-20 transition-colors duration-500 ${
        theme === 'dark' ? 'bg-gray-900/80' : 'bg-gray-50'
      }`}>
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className={`text-4xl lg:text-5xl font-bold mb-6 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Frequently Asked <span className={`bg-gradient-to-r bg-clip-text text-transparent ${
                theme === 'dark' ? 'from-cyan-400 to-blue-400' : 'from-blue-600 to-cyan-600'
              }`}>Questions</span>
            </h2>
            <p className={`text-xl max-w-3xl mx-auto ${
              theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
            }`}>
              Get answers to the most common questions about MediCare Pro
            </p>
          </motion.div>

          <div className="max-w-4xl mx-auto space-y-6">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`backdrop-blur-sm rounded-2xl p-6 border transition-all duration-300 group ${
                  theme === 'dark'
                    ? 'bg-gray-800/50 border-cyan-400/20 hover:border-cyan-400/40'
                    : 'bg-white border-blue-300/50 hover:border-blue-400/60'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <div className={`p-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500/10 border-cyan-400/30 group-hover:border-cyan-400/50'
                      : 'bg-blue-500/10 border-blue-400/30 group-hover:border-blue-400/50'
                  }`}>
                    <HelpCircle className={`w-6 h-6 ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold mb-3 group-hover:transition-colors ${
                      theme === 'dark'
                        ? 'text-cyan-100 group-hover:text-cyan-300'
                        : 'text-gray-900 group-hover:text-blue-700'
                    }`}>
                      {faq.question}
                    </h3>
                    <p className={`leading-relaxed ${
                      theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
                    }`}>
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" ref={contactRef} className={`py-20 transition-colors duration-500 ${
        theme === 'dark' ? 'bg-gray-800/50' : 'bg-white/50'
      }`}>
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className={`text-4xl lg:text-5xl font-bold mb-6 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Get In <span className={`bg-gradient-to-r bg-clip-text text-transparent ${
                theme === 'dark' ? 'from-cyan-400 to-blue-400' : 'from-blue-600 to-cyan-600'
              }`}>Touch</span>
            </h2>
            <p className={`text-xl max-w-3xl mx-auto ${
              theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
            }`}>
              Ready to transform your healthcare facility? Contact us today for a personalized demo.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
            {/* Contact Information */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <div className={`backdrop-blur-sm rounded-2xl p-6 border transition-all duration-300 group ${
                theme === 'dark'
                  ? 'bg-gray-800/80 border-cyan-400/20 hover:border-cyan-400/40'
                  : 'bg-white border-blue-300/50 hover:border-blue-400/60'
              }`}>
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl border transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500/10 border-cyan-400/30 group-hover:border-cyan-400/50'
                      : 'bg-blue-500/10 border-blue-400/30 group-hover:border-blue-400/50'
                  }`}>
                    <Phone className={`w-6 h-6 ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h3 className={`text-lg font-semibold ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                    }`}>
                      Phone
                    </h3>
                    <p className={theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'}>
                      +1 (555) 123-4567
                    </p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-cyan-400/60' : 'text-blue-600/80'
                    }`}>
                      24/7 Support Available
                    </p>
                  </div>
                </div>
              </div>

              <div className={`backdrop-blur-sm rounded-2xl p-6 border transition-all duration-300 group ${
                theme === 'dark'
                  ? 'bg-gray-800/80 border-cyan-400/20 hover:border-cyan-400/40'
                  : 'bg-white border-blue-300/50 hover:border-blue-400/60'
              }`}>
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-xl border transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500/10 border-cyan-400/30 group-hover:border-cyan-400/50'
                      : 'bg-blue-500/10 border-blue-400/30 group-hover:border-blue-400/50'
                  }`}>
                    <Mail className={`w-6 h-6 ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h3 className={`text-lg font-semibold ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                    }`}>
                      Email
                    </h3>
                    <p className={theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'}>
                      support@medicarepro.com
                    </p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-cyan-400/60' : 'text-blue-600/80'
                    }`}>
                      Response within 2 hours
                    </p>
                  </div>
                </div>
              </div>

              <div className={`backdrop-blur-sm rounded-2xl p-6 border transition-all duration-300 group ${
                theme === 'dark'
                  ? 'bg-gray-800/80 border-cyan-400/20 hover:border-cyan-400/40'
                  : 'bg-white border-blue-300/50 hover:border-blue-400/60'
              }`}>
                <div className="flex items-start space-x-4">
                  <div className={`p-3 rounded-xl border transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500/10 border-cyan-400/30 group-hover:border-cyan-400/50'
                      : 'bg-blue-500/10 border-blue-400/30 group-hover:border-blue-400/50'
                  }`}>
                    <MapPin className={`w-6 h-6 mt-1 ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h3 className={`text-lg font-semibold ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                    }`}>
                      Address
                    </h3>
                    <p className={theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'}>
                      123 Healthcare Avenue<br />
                      Medical District, City 12345<br />
                      Chennai
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Business Hours */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <div className={`backdrop-blur-sm rounded-2xl p-6 border ${
                theme === 'dark' ? 'bg-gray-800/80 border-cyan-400/20' : 'bg-white border-blue-300/50'
              }`}>
                <h3 className={`text-xl font-semibold mb-6 ${
                  theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
                }`}>
                  Business Hours
                </h3>
                <div className="space-y-4">
                  <div className={`flex justify-between items-center p-4 rounded-xl border ${
                    theme === 'dark' ? 'bg-gray-700/50 border-cyan-400/10' : 'bg-gray-50 border-blue-200'
                  }`}>
                    <span className={theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'}>
                      Monday - Friday
                    </span>
                    <span className={`font-semibold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      8:00 AM - 8:00 PM
                    </span>
                  </div>
                  <div className={`flex justify-between items-center p-4 rounded-xl border ${
                    theme === 'dark' ? 'bg-gray-700/50 border-cyan-400/10' : 'bg-gray-50 border-blue-200'
                  }`}>
                    <span className={theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'}>
                      Saturday
                    </span>
                    <span className={`font-semibold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      9:00 AM - 5:00 PM
                    </span>
                  </div>
                  <div className={`flex justify-between items-center p-4 rounded-xl border ${
                    theme === 'dark' ? 'bg-gray-700/50 border-cyan-400/10' : 'bg-gray-50 border-blue-200'
                  }`}>
                    <span className={theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'}>
                      Sunday
                    </span>
                    <span className={`font-semibold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      Emergency Support Only
                    </span>
                  </div>
                </div>
              </div>

              {/* Emergency Support */}
              <div className={`backdrop-blur-sm rounded-2xl p-6 border ${
                theme === 'dark' ? 'bg-red-500/10 border-red-400/20' : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center space-x-3 mb-3">
                  <ShieldAlert className={`w-6 h-6 ${
                    theme === 'dark' ? 'text-red-400' : 'text-red-600'
                  }`} />
                  <span className={`font-semibold text-lg ${
                    theme === 'dark' ? 'text-red-400' : 'text-red-600'
                  }`}>
                    Emergency Support
                  </span>
                </div>
                <p className={`text-sm mb-4 ${
                  theme === 'dark' ? 'text-red-400/80' : 'text-red-600/80'
                }`}>
                  For critical system issues requiring immediate attention
                </p>
                <p className={`font-mono text-lg ${
                  theme === 'dark' ? 'text-red-300' : 'text-red-500'
                }`}>
                  +1 (555) 911-HELP
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`border-t transition-colors ${
        theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-blue-300/50'
      }`}>
        <div className="container mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className={`p-2 rounded-lg border transition-colors ${
                  theme === 'dark'
                    ? 'bg-cyan-500/10 border-cyan-400/30'
                    : 'bg-blue-500/10 border-blue-400/30'
                }`}>
                  <MedicalIcon />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${
                    theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                  }`}>
                    MediCare Pro
                  </h3>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-cyan-400/80' : 'text-blue-600/80'
                  }`}>
                    Advanced Healthcare Management
                  </p>
                </div>
              </div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-cyan-100/80' : 'text-gray-600'
              }`}>
                Transforming healthcare delivery through innovative technology solutions for modern medical facilities.
              </p>
            </div>

            <div>
              <h4 className={`font-semibold mb-4 ${
                theme === 'dark' ? 'text-cyan-300' : 'text-gray-900'
              }`}>
                Solutions
              </h4>
              <ul className="space-y-2 text-sm">
                {['For Hospitals', 'For Clinics', 'For Diagnostic Centers', 'For Daycare Centers'].map((item) => (
                  <li key={item}>
                    <a href="#" className={`hover:transition-colors ${
                      theme === 'dark'
                        ? 'text-cyan-100/80 hover:text-cyan-400'
                        : 'text-gray-600 hover:text-blue-600'
                    }`}>
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className={`font-semibold mb-4 ${
                theme === 'dark' ? 'text-cyan-300' : 'text-gray-900'
              }`}>
                Resources
              </h4>
              <ul className="space-y-2 text-sm">
                {['Documentation', 'API Reference', 'Help Center', 'Community'].map((item) => (
                  <li key={item}>
                    <a href="#" className={`hover:transition-colors ${
                      theme === 'dark'
                        ? 'text-cyan-100/80 hover:text-cyan-400'
                        : 'text-gray-600 hover:text-blue-600'
                    }`}>
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className={`font-semibold mb-4 ${
                theme === 'dark' ? 'text-cyan-300' : 'text-gray-900'
              }`}>
                Company
              </h4>
              <ul className="space-y-2 text-sm">
                {['About Us', 'Careers', 'Privacy Policy', 'Terms of Service'].map((item) => (
                  <li key={item}>
                    <a href="#" className={`hover:transition-colors ${
                      theme === 'dark'
                        ? 'text-cyan-100/80 hover:text-cyan-400'
                        : 'text-gray-600 hover:text-blue-600'
                    }`}>
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={`border-t mt-8 pt-8 flex flex-col md:flex-row justify-between items-center ${
            theme === 'dark' ? 'border-cyan-500/20' : 'border-gray-200'
          }`}>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-cyan-400/60' : 'text-gray-500'
            }`}>
              Copyright © 2025 MediCare Pro. All rights reserved.
            </p>
            <div className="flex space-x-4 mt-4 md:mt-0">
              <span className={`text-sm ${
                theme === 'dark' ? 'text-cyan-400/60' : 'text-gray-500'
              }`}>
                Powered by MediCare Pro
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotPassword && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`rounded-2xl p-8 max-w-md w-full border transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-cyan-400/30'
                  : 'bg-white border-blue-300/50'
              }`}
            >
              <h3 className={`text-2xl font-bold mb-4 ${
                theme === 'dark' ? 'text-cyan-100' : 'text-gray-900'
              }`}>
                Reset Password
              </h3>
              <p className={`mb-6 ${
                theme === 'dark' ? 'text-cyan-400/80' : 'text-gray-600'
              }`}>
                Enter your email address and we'll send you a link to reset your password.
              </p>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="reset-email" className={`mb-2 block ${
                    theme === 'dark' ? 'text-cyan-300' : 'text-gray-700'
                  }`}>
                    Email Address
                  </Label>
                  <Input
                    id="reset-email"
                    type="email"
                    className={`h-12 rounded-xl transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700/50 border-cyan-400/30 text-cyan-100 placeholder-cyan-400/50 focus:border-cyan-400 focus:ring-cyan-500/20'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                    placeholder="Enter your email"
                  />
                </div>
                
                <div className="flex space-x-3">
                  <Button
                    onClick={handleForgotPassword}
                    className={`flex-1 h-12 rounded-xl text-white transition-all ${
                      theme === 'dark'
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700'
                        : 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700'
                    }`}
                  >
                    Send Reset Link
                  </Button>
                  <Button
                    onClick={() => setShowForgotPassword(false)}
                    variant="outline"
                    className={`flex-1 h-12 rounded-xl transition-colors ${
                      theme === 'dark'
                        ? 'border-cyan-400/30 text-cyan-400 hover:bg-cyan-500/10'
                        : 'border-blue-300 text-blue-600 hover:bg-blue-50'
                    }`}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;