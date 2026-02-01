const mongoose = require('mongoose');
const Appointment = require('./models/Appointment');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
require('dotenv').config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Clear existing data
    await Appointment.deleteMany({});
    await Patient.deleteMany({});
    await Doctor.deleteMany({});

    // Create sample data
    const patients = await Patient.insertMany([
      { name: 'John Smith', email: 'john@email.com', phone: '123-456-7890' },
      { name: 'Emma Wilson', email: 'emma@email.com', phone: '123-456-7891' },
      { name: 'Robert Davis', email: 'robert@email.com', phone: '123-456-7892' },
      { name: 'Lisa Anderson', email: 'lisa@email.com', phone: '123-456-7893' },
    ]);

    const doctors = await Doctor.insertMany([
      { name: 'Sarah Johnson', email: 'sarah@hospital.com', specialization: 'Cardiology' },
      { name: 'Michael Brown', email: 'michael@hospital.com', specialization: 'Neurology' },
      { name: 'Emily Davis', email: 'emily@hospital.com', specialization: 'Pediatrics' },
    ]);

    // Create appointments for different dates
    const appointments = [];
    for (let i = 0; i < 50; i++) {
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 30));
      date.setHours(9 + Math.floor(Math.random() * 8), 0, 0, 0);

      appointments.push({
        patient: patients[Math.floor(Math.random() * patients.length)]._id,
        doctor: doctors[Math.floor(Math.random() * doctors.length)]._id,
        date: date,
        status: ['Scheduled', 'Confirmed', 'Completed'][Math.floor(Math.random() * 3)],
        type: ['Consultation', 'Checkup', 'Follow-up'][Math.floor(Math.random() * 3)]
      });
    }

    await Appointment.insertMany(appointments);
    console.log('✅ Sample data created!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

seedData();