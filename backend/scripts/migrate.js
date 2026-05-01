const pool = require('../config/database');

async function migrate() {
    try {
        console.log('--- Database Migration Started ---');
        
        // 1. Add media columns to farmer_questions
        await pool.query(`
            ALTER TABLE farmer_questions 
            ADD COLUMN IF NOT EXISTS image_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS video_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS audio_url VARCHAR(500)
        `);
        console.log('✓ farmer_questions: Media columns verified');

        // 2. Add media columns to forum_posts
        await pool.query(`
            ALTER TABLE forum_posts 
            ADD COLUMN IF NOT EXISTS image_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS video_url VARCHAR(500),
            ADD COLUMN IF NOT EXISTS audio_url VARCHAR(500)
        `);
        console.log('✓ forum_posts: Media columns verified');

        // 3. Update notifications type constraint
        // First, check if the constraint exists
        const constraintCheck = await pool.query(`
            SELECT constraint_name 
            FROM information_schema.constraint_column_usage 
            WHERE table_name = 'notifications' AND column_name = 'type'
        `);
        
        if (constraintCheck.rows.length > 0) {
            const constraintName = constraintCheck.rows[0].constraint_name;
            await pool.query(`ALTER TABLE notifications DROP CONSTRAINT IF EXISTS ${constraintName}`);
        }

        await pool.query(`
            ALTER TABLE notifications 
            ADD CONSTRAINT notifications_type_check 
            CHECK (type IN ('advice', 'weather_alert', 'price_change', 'question_answered', 'new_question'))
        `);
        console.log('✓ notifications: Type constraint updated');

        console.log('--- Migration Complete! ---');
    } catch (err) {
        console.error('--- Migration Failed! ---');
        console.error(err);
        // Don't exit(1) here to allow the server to still try and start
    }
}

module.exports = migrate;
