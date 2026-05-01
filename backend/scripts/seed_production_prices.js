const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: 'postgresql://agriconnect_db_user:K7mD3Y9K0QJjR7f3P9yv@dpg-csl6tntds78s73baqg8g-a.oregon-postgres.render.com/agriconnect_db',
  ssl: { rejectUnauthorized: false }
});

async function seedPrices() {
  try {
    // First, get a crop ID
    const cropRes = await pool.query('SELECT id FROM crops LIMIT 1');
    if (cropRes.rows.length === 0) {
      console.log('No crops found to link prices to.');
      return;
    }
    const cropId = cropRes.rows[0].id;

    // Insert sample prices
    await pool.query(`
      INSERT INTO market_prices (crop_id, market_name, price, unit, updated_at)
      VALUES 
      ($1, 'Addis Ababa Market', 45.50, 'kg', NOW()),
      ($1, 'Bahar Dar Market', 42.00, 'kg', NOW()),
      ($1, 'Nazareth Market', 44.00, 'kg', NOW())
      ON CONFLICT DO NOTHING;
    `, [cropId]);

    console.log('Sample market prices seeded successfully on Render!');
  } catch (err) {
    console.error('Error seeding prices:', err);
  } finally {
    await pool.end();
  }
}

seedPrices();
