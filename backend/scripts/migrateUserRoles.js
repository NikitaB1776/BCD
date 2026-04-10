/**
 * Migration script to rename 'user' role to 'researcher'
 */
import mongoose from 'mongoose';
import User from '../models/User.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const migrateUserRoles = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all users with 'user' role
    const usersToUpdate = await User.find({ role: 'user' });
    console.log(`📊 Found ${usersToUpdate.length} users with 'user' role to migrate`);

    if (usersToUpdate.length === 0) {
      console.log('✅ No migration needed - all roles are already up to date');
      return;
    }

    // Update all 'user' roles to 'researcher'
    console.log('🔄 Migrating user roles from "user" to "researcher"...');
    const result = await User.updateMany(
      { role: 'user' },
      { role: 'researcher' }
    );

    console.log('✅ Migration completed successfully!');
    console.log(`   Updated ${result.modifiedCount} user records`);

    // Verify the migration
    const remainingUsers = await User.find({ role: 'user' });
    const newResearchers = await User.find({ role: 'researcher' });

    console.log('\n📋 Post-migration summary:');
    console.log(`   Users with 'user' role: ${remainingUsers.length}`);
    console.log(`   Users with 'researcher' role: ${newResearchers.length}`);

    if (remainingUsers.length === 0) {
      console.log('✅ All user roles successfully migrated to researcher');
    } else {
      console.log('⚠️  Some users still have "user" role - manual review needed');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

migrateUserRoles();