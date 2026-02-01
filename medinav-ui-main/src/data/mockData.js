// Mock data for the Hospital Management System

export const mockDoctors = [
  {
    id: '1',
    name: 'Dr. Sarah Johnson',
    specialization: 'Cardiology',
    department: 'Internal Medicine',
    email: 'sarah.johnson@hms.com',
    phone: '(555) 123-4567',
    availability: ['Monday', 'Wednesday', 'Friday'],
    rating: 4.9,
    experience: '15 years',
    avatar: '/api/placeholder/100/100'
  },
  {
    id: '2',
    name: 'Dr. Michael Brown',
    specialization: 'Orthopedics',
    department: 'Surgery',
    email: 'michael.brown@hms.com',
    phone: '(555) 234-5678',
    availability: ['Tuesday', 'Thursday', 'Saturday'],
    rating: 4.8,
    experience: '12 years',
    avatar: '/api/placeholder/100/100'
  },
  {
    id: '3',
    name: 'Dr. Emily Davis',
    specialization: 'Dermatology',
    department: 'Outpatient',
    email: 'emily.davis@hms.com',
    phone: '(555) 345-6789',
    availability: ['Monday', 'Tuesday', 'Friday'],
    rating: 4.7,
    experience: '8 years',
    avatar: '/api/placeholder/100/100'
  },
  {
    id: '4',
    name: 'Dr. John Smith',
    specialization: 'Pediatrics',
    department: 'Children\'s Health',
    email: 'john.smith@hms.com',
    phone: '(555) 456-7890',
    availability: ['Wednesday', 'Thursday', 'Saturday'],
    rating: 4.9,
    experience: '20 years',
    avatar: '/api/placeholder/100/100'
  },
];

export const mockPatients = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john.smith@email.com',
    phone: '(555) 123-4567',
    dateOfBirth: '1980-05-15',
    gender: 'Male',
    address: '123 Main St, City, State 12345',
    bloodType: 'O+',
    allergies: ['Penicillin', 'Peanuts'],
    emergencyContact: {
      name: 'Jane Smith',
      phone: '(555) 987-6543',
      relationship: 'Spouse'
    },
    registrationDate: '2023-01-15',
    avatar: '/api/placeholder/100/100'
  },
  {
    id: '2',
    name: 'Emma Wilson',
    email: 'emma.wilson@email.com',
    phone: '(555) 234-5678',
    dateOfBirth: '1992-08-22',
    gender: 'Female',
    address: '456 Oak Ave, City, State 12345',
    bloodType: 'A-',
    allergies: ['Shellfish'],
    emergencyContact: {
      name: 'Robert Wilson',
      phone: '(555) 876-5432',
      relationship: 'Father'
    },
    registrationDate: '2023-02-20',
    avatar: '/api/placeholder/100/100'
  },
];

export const mockAppointments = [
  {
    id: '1',
    patientId: '1',
    patientName: 'John Smith',
    doctorId: '1',
    doctorName: 'Dr. Sarah Johnson',
    date: '2024-01-20',
    time: '10:00',
    duration: 30,
    type: 'Consultation',
    status: 'Confirmed',
    reason: 'Regular checkup',
    notes: 'Patient complains of chest discomfort',
    location: 'Room 205'
  },
  {
    id: '2',
    patientId: '2',
    patientName: 'Emma Wilson',
    doctorId: '2',
    doctorName: 'Dr. Michael Brown',
    date: '2024-01-22',
    time: '14:30',
    duration: 45,
    type: 'Follow-up',
    status: 'Pending',
    reason: 'Knee pain follow-up',
    notes: 'Review MRI results',
    location: 'Room 310'
  },
];

export const mockInvoices = [
  {
    id: '1',
    patientId: '1',
    patientName: 'John Smith',
    date: '2024-01-15',
    dueDate: '2024-01-30',
    amount: 250.00,
    status: 'Paid',
    services: [
      { description: 'Consultation', amount: 150.00 },
      { description: 'Blood Test', amount: 75.00 },
      { description: 'ECG', amount: 25.00 }
    ],
    paymentMethod: 'Credit Card',
    paymentDate: '2024-01-16'
  },
  {
    id: '2',
    patientId: '2',
    patientName: 'Emma Wilson',
    date: '2024-01-18',
    dueDate: '2024-02-02',
    amount: 320.00,
    status: 'Pending',
    services: [
      { description: 'Consultation', amount: 150.00 },
      { description: 'X-Ray', amount: 120.00 },
      { description: 'Prescription', amount: 50.00 }
    ],
    paymentMethod: null,
    paymentDate: null
  },
];

export const mockCaseSheets = [
  {
    id: '1',
    patientId: '1',
    doctorId: '1',
    date: '2024-01-15',
    chiefComplaint: 'Chest discomfort and shortness of breath',
    vitals: {
      temperature: 98.6,
      bloodPressure: '140/90',
      heartRate: 88,
      respiratoryRate: 18,
      oxygenSaturation: 98,
      weight: 180,
      height: 70
    },
    physicalExamination: 'Normal heart sounds, no murmurs detected',
    diagnosis: 'Hypertension, mild',
    prescription: [
      { medicine: 'Lisinopril 10mg', dosage: '1 tablet daily', duration: '30 days' },
      { medicine: 'Aspirin 81mg', dosage: '1 tablet daily', duration: '30 days' }
    ],
    labTests: ['Lipid Panel', 'Complete Blood Count'],
    followUp: 'Return in 4 weeks for blood pressure monitoring',
    notes: 'Patient advised on lifestyle modifications including diet and exercise'
  }
];

export const mockHealthMetrics = {
  monthlyPatients: [
    { month: 'Jan', count: 1250 },
    { month: 'Feb', count: 1180 },
    { month: 'Mar', count: 1340 },
    { month: 'Apr', count: 1280 },
    { month: 'May', count: 1420 },
    { month: 'Jun', count: 1380 }
  ],
  departmentStats: [
    { name: 'Cardiology', patients: 320, revenue: 85000 },
    { name: 'Orthopedics', patients: 280, revenue: 75000 },
    { name: 'Pediatrics', patients: 420, revenue: 60000 },
    { name: 'Dermatology', patients: 180, revenue: 40000 },
    { name: 'Internal Medicine', patients: 380, revenue: 95000 }
  ],
  dailyAppointments: [
    { day: 'Mon', appointments: 45 },
    { day: 'Tue', appointments: 52 },
    { day: 'Wed', appointments: 38 },
    { day: 'Thu', appointments: 61 },
    { day: 'Fri', appointments: 48 },
    { day: 'Sat', appointments: 32 },
    { day: 'Sun', appointments: 28 }
  ]
};