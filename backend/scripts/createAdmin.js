/**
 * Create Super Admin Script
 * Run this to create the first superadmin account
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const createSuperAdmin = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if superadmin already exists
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      console.log('⚠️  Super Admin already exists:');
      console.log(`   Email: ${existingSuperAdmin.email}`);
      console.log('   Use existing credentials or delete the user first');
      return;
    }

    // Create superadmin account
    const adminData = {
      email: 'superadmin@hospital.com',
      password: 'SuperAdmin123!',
      name: 'Super Administrator',
      role: 'superadmin',
      isActive: true
    };

    console.log('🔄 Creating Super Admin account...');
    const superAdmin = await User.create(adminData);

    console.log('\n✅ Super Admin Created Successfully!');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║              ADMIN CREDENTIALS               ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  Email:    ${adminData.email.padEnd(32)} ║`);
    console.log(`║  Password: ${adminData.password.padEnd(32)} ║`);
    console.log(`║  Role:     ${adminData.role.padEnd(32)} ║`);
    console.log('╚══════════════════════════════════════════════╝');

    console.log('\n⚠️  SECURITY NOTICE:');
    console.log('   1. Change the default password after first login');
    console.log('   2. Store these credentials securely');
    console.log('   3. Never share admin credentials');

    console.log('\n🌐 Login URL: http://localhost:5173/login');

  } catch (error) {
    console.error('❌ Error creating Super Admin:', error.message);

    if (error.code === 11000) {
      console.log('   This email already exists in the database');
    }
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

const createRegularAdmin = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const adminData = {
      email: 'admin@hospital.com',
      password: 'Admin123!',
      name: 'System Administrator',
      role: 'admin',
      isActive: true
    };

    console.log('🔄 Creating Admin account...');
    const admin = await User.create(adminData);

    console.log('\n✅ Admin Created Successfully!');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║              ADMIN CREDENTIALS               ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  Email:    ${adminData.email.padEnd(32)} ║`);
    console.log(`║  Password: ${adminData.password.padEnd(32)} ║`);
    console.log(`║  Role:     ${adminData.role.padEnd(32)} ║`);
    console.log('╚══════════════════════════════════════════════╝');

  } catch (error) {
    console.error('❌ Error creating Admin:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

// Check command line arguments
const args = process.argv.slice(2);
const createType = args[0] || 'superadmin';

if (createType === 'admin') {
  createRegularAdmin();
} else {
  createSuperAdmin();
}