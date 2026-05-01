const pool = require('../config/database');

async function migrate() {
    try {
        console.log('Starting migration to add media columns...');
        
        // Add columns to farmer_questions
        await pool.query(`
            ALTER TABLE farmer_questions 
            ADD COLUMN IF NOT EXISTS image_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS video_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS audio_url VARCHAR(500)
        `);
        console.log('✓ Added media columns to farmer_questions');

        // Add columns to forum_posts
        await pool.query(`
            ALTER TABLE forum_posts 
            ADD COLUMN IF NOT EXISTS image_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS video_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS audio_url VARCHAR(500)
        `);
        console.log('✓ Added media columns to forum_posts');

        console.log('Migration complete!');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
