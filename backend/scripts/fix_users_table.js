const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function fixTable() {
  try {
    console.log('Adding missing columns to users table...');
    
    // Add verification_document
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS verification_document VARCHAR(500)
    `);
    console.log('✓ verification_document added');

    // Add verification_token
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS verification_token VARCHAR(255)
    `);
    console.log('✓ verification_token added');

    // Add verification_token_expiry
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS verification_token_expiry TIMESTAMP
    `);
    console.log('✓ verification_token_expiry added');

    // Double check is_verified (though it seemed to exist in my previous check)
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE
    `);
    console.log('✓ is_verified checked/added');

    // Set all existing users to verified so they don't get locked out
    await pool.query('UPDATE users SET is_verified = TRUE WHERE is_verified IS NULL');
    console.log('✓ Existing users set to verified');

    console.log('\nDatabase fix completed successfully!');
    await pool.end();
  } catch (err) {
    console.error('Error fixing database:', err);
    process.exit(1);
  }
}

fixTable();
