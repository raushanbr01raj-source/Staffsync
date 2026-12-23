const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Leave = require('./models/Leave');
const Attendance = require('./models/Attendance');
const Announcement = require('./models/Announcement');
const Training = require('./models/Training');

dotenv.config();

async function seed() {
  await connectDB();

  console.log('Clearing existing StaffSync data...');
  await Promise.all([
    User.deleteMany({}),
    Leave.deleteMany({}),
    Attendance.deleteMany({}),
    Announcement.deleteMany({}),
    Training.deleteMany({}),
  ]);

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  const hrUser = await User.create({
    name: 'Priya Sharma',
    email: 'hr@staffsync.com',
    passwordHash: hash('password123'),
    role: 'hr',
    employeeId: 'HR-1001',
    department: 'Human Resources',
    designation: 'Head of People Operations',
    phone: '+91 98765 43210',
    address: 'Bengaluru, Karnataka',
    salary: 1450000,
    avatarColor: '#4F46E5',
    emergencyContact: { name: 'Rohan Sharma', phone: '+91 98765 00001', relation: 'Spouse' },
  });

  const managerUser = await User.create({
    name: 'Arjun Mehta',
    email: 'manager@staffsync.com',
    passwordHash: hash('password123'),
    role: 'manager',
    employeeId: 'MGR-2001',
    department: 'Engineering',
    designation: 'Engineering Manager',
    phone: '+91 98765 43211',
    address: 'Pune, Maharashtra',
    salary: 1850000,
    managerId: hrUser._id,
    avatarColor: '#0EA5E9',
    emergencyContact: { name: 'Kavita Mehta', phone: '+91 98765 00002', relation: 'Sister' },
  });

  const emp1 = await User.create({
    name: 'Raushan Raj',
    email: 'employee@staffsync.com',
    passwordHash: hash('password123'),
    role: 'employee',
    employeeId: 'EMP-3001',
    department: 'Engineering',
    designation: 'Full Stack Developer',
    phone: '+91 98765 43212',
    address: 'Patna, Bihar',
    salary: 950000,
    managerId: managerUser._id,
    avatarColor: '#10B981',
    emergencyContact: { name: 'Suresh Kumar', phone: '+91 98765 00003', relation: 'Father' },
  });

  const emp2 = await User.create({
    name: 'Ananya Verma',
    email: 'ananya@staffsync.com',
    passwordHash: hash('password123'),
    role: 'employee',
    employeeId: 'EMP-3002',
    department: 'Engineering',
    designation: 'Frontend Engineer',
    phone: '+91 98765 43213',
    address: 'Noida, Uttar Pradesh',
    salary: 880000,
    managerId: managerUser._id,
    avatarColor: '#EC4899',
  });

  const emp3 = await User.create({
    name: 'Vikram Patel',
    email: 'vikram@staffsync.com',
    passwordHash: hash('password123'),
    role: 'employee',
    employeeId: 'EMP-3003',
    department: 'Design',
    designation: 'Product Designer',
    phone: '+91 98765 43214',
    address: 'Ahmedabad, Gujarat',
    salary: 920000,
    managerId: hrUser._id,
    avatarColor: '#F59E0B',
  });

  const emp4 = await User.create({
    name: 'Neha Kapoor',
    email: 'neha@staffsync.com',
    passwordHash: hash('password123'),
    role: 'employee',
    employeeId: 'EMP-3004',
    department: 'Marketing',
    designation: 'Growth Specialist',
    phone: '+91 98765 43215',
    address: 'Mumbai, Maharashtra',
    salary: 780000,
    managerId: hrUser._id,
    avatarColor: '#8B5CF6',
  });

  // Seed last 7 days of attendance
  const allUsers = [hrUser, managerUser, emp1, emp2, emp3, emp4];
  const attendanceDocs = [];
  for (let i = 6; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    allUsers.forEach((u, idx) => {
      const checkIn = new Date(d);
      const isLate = (i + idx) % 5 === 0;
      checkIn.setHours(isLate ? 10 : 9, isLate ? 15 : 5, 0, 0);
      const checkOut = new Date(d);
      checkOut.setHours(18, isLate ? 30 : 10, 0, 0);
      const hours = Number(((checkOut - checkIn) / (1000 * 60 * 60)).toFixed(2));
      attendanceDocs.push({
        employeeId: u._id,
        date: dateKey,
        checkIn,
        checkOut,
        workHours: hours,
        status: isLate ? 'late' : 'present',
      });
    });
  }
  await Attendance.insertMany(attendanceDocs);

  // Seed Leave Requests
  const addDays = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  };

  await Leave.insertMany([
    {
      employeeId: emp1._id,
      type: 'annual',
      startDate: addDays(5),
      endDate: addDays(7),
      days: 3,
      reason: 'Family function out of town.',
      status: 'pending',
    },
    {
      employeeId: emp2._id,
      type: 'sick',
      startDate: addDays(-3),
      endDate: addDays(-2),
      days: 2,
      reason: 'Recovering from seasonal flu.',
      status: 'approved',
      reviewedBy: managerUser._id,
      reviewComment: 'Take care and get well soon!',
      reviewedAt: addDays(-3),
    },
    {
      employeeId: emp3._id,
      type: 'casual',
      startDate: addDays(10),
      endDate: addDays(10),
      days: 1,
      reason: 'Personal paperwork and bank visit.',
      status: 'pending',
    },
    {
      employeeId: emp4._id,
      type: 'annual',
      startDate: addDays(-10),
      endDate: addDays(-8),
      days: 3,
      reason: 'Planned weekend trip.',
      status: 'rejected',
      reviewedBy: hrUser._id,
      reviewComment: 'Overlaps with Q4 product launch campaign.',
      reviewedAt: addDays(-12),
    },
  ]);

  // Seed Announcements
  await Announcement.insertMany([
    {
      title: 'Welcome to StaffSync HRMS 1.0!',
      content:
        'We have migrated all core HR operations — attendance tracking, leave approvals, announcements, and training programs — to StaffSync. Please review your profile details and update your emergency contact.',
      category: 'general',
      audience: 'all',
      pinned: true,
      authorId: hrUser._id,
    },
    {
      title: 'Updated Hybrid Work Policy for 2027',
      content:
        'Starting next quarter, engineering and product teams will continue with 3 days in-office (Tue–Thu) and 2 flexible remote days. Please coordinate with your reporting manager.',
      category: 'policy',
      audience: 'all',
      pinned: false,
      authorId: hrUser._id,
    },
    {
      title: 'Annual Town Hall & Team Awards',
      content:
        'Join us next Friday at 4:00 PM IST for our quarterly Town Hall where leadership will share the product roadmap and celebrate outstanding team contributions.',
      category: 'event',
      audience: 'all',
      pinned: false,
      authorId: hrUser._id,
    },
    {
      title: 'Mandatory Security Awareness Training',
      content:
        'All employees must enroll in the Cloud & Application Security Fundamentals workshop before the end of this month.',
      category: 'urgent',
      audience: 'all',
      pinned: false,
      authorId: hrUser._id,
    },
  ]);

  // Seed Training Programs
  await Training.insertMany([
    {
      title: 'Cloud & Application Security Fundamentals',
      description:
        'Hands-on workshop covering OWASP Top 10, secure API design, JWT handling, and cloud IAM best practices.',
      instructor: 'Siddharth Rao',
      category: 'Security',
      startDate: addDays(2),
      endDate: addDays(16),
      capacity: 30,
      status: 'ongoing',
      createdBy: managerUser._id,
      participants: [
        { userId: emp1._id, progress: 65, status: 'in-progress' },
        { userId: emp2._id, progress: 40, status: 'in-progress' },
      ],
    },
    {
      title: 'Modern React & Performance Optimization',
      description:
        'Deep dive into React 18 patterns, memoization, code splitting, and building accessible enterprise UIs.',
      instructor: 'Arjun Mehta',
      category: 'Technical',
      startDate: addDays(12),
      endDate: addDays(26),
      capacity: 20,
      status: 'upcoming',
      createdBy: managerUser._id,
      participants: [{ userId: emp1._id, progress: 0, status: 'enrolled' }],
    },
    {
      title: 'Effective Leadership & Team Communication',
      description:
        'Practical coaching for aspiring leads and managers on running 1:1s, constructive feedback, and conflict resolution.',
      instructor: 'Priya Sharma',
      category: 'Leadership',
      startDate: addDays(-20),
      endDate: addDays(-5),
      capacity: 15,
      status: 'completed',
      createdBy: hrUser._id,
      participants: [
        { userId: managerUser._id, progress: 100, status: 'completed' },
        { userId: emp3._id, progress: 100, status: 'completed' },
      ],
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (password for all: password123):');
  console.log('  HR Admin : hr@staffsync.com');
  console.log('  Manager  : manager@staffsync.com');
  console.log('  Employee : employee@staffsync.com');

  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
