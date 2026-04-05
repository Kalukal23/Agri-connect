const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeAdmin } = require('../middleware/auth');
const multer = require('multer');
const { createStorage } = require('../config/cloudinary');

// Configure Cloudinary storage for profile photo uploads
const storage = createStorage('profiles', ['jpg', 'jpeg', 'png', 'gif']);

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Admin: Get all users
router.get('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, phone, role, location, approval_status, verification_document, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to retrieve users' });
  }
});

// Admin: Get pending extension officers
router.get('/pending-officers', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, location, verification_document, created_at 
       FROM users 
       WHERE role = 'extension_officer' AND approval_status = 'pending'
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Get pending officers error:', error);
    res.status(500).json({ error: 'Failed to retrieve pending officers' });
  }
});

// Admin: Approve extension officer
router.patch('/:id/approve', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "UPDATE users SET approval_status = 'approved' WHERE id = $1 AND role = 'extension_officer' RETURNING id, name, email, approval_status",
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Extension officer not found' });
    res.json({ message: 'Extension officer approved', user: result.rows[0] });
  } catch (error) {
    console.error('Approve officer error:', error);
    res.status(500).json({ error: 'Failed to approve officer' });
  }
});

// Admin: Ban user
router.patch('/:id/ban', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) === req.user.id) return res.status(400).json({ error: 'Cannot ban your own account' });
    const result = await pool.query(
      "UPDATE users SET approval_status = 'banned' WHERE id = $1 RETURNING id, name, email, role, approval_status",
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User banned successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ error: 'Failed to ban user' });
  }
});

// Admin: Unban user
router.patch('/:id/unban', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "UPDATE users SET approval_status = 'approved' WHERE id = $1 RETURNING id, name, email, role, approval_status",
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User unbanned successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({ error: 'Failed to unban user' });
  }
});

// Admin: Delete user (Hard Delete with related data)
router.delete('/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    if (parseInt(id) === req.user.id) return res.status(400).json({ error: 'Cannot delete your own account' });
    await client.query('BEGIN');
    await client.query('DELETE FROM notifications WHERE user_id = $1', [id]);
    await client.query('DELETE FROM advice_ratings WHERE farmer_id = $1', [id]);
    await client.query('DELETE FROM advice_reviews WHERE farmer_id = $1', [id]);
    await client.query('DELETE FROM forum_post_likes WHERE user_id = $1', [id]);
    await client.query('DELETE FROM forum_comments WHERE user_id = $1', [id]);
    await client.query('DELETE FROM forum_posts WHERE user_id = $1', [id]);
    await client.query('DELETE FROM advice_articles WHERE extension_officer_id = $1', [id]);
    await client.query('DELETE FROM answers WHERE extension_officer_id = $1', [id]);
    const result = await client.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }
    await client.query('COMMIT');
    res.json({ message: 'User and all related data deleted successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  } finally {
    client.release();
  }
});

// User: Update own profile
router.put('/profile', authenticateToken, upload.single('profile_photo'), async (req, res) => {
  try {
    const { name, email, phone, location } = req.body;
    const userId = req.user.id;
    let query = 'UPDATE users SET name = $1, email = $2, phone = $3, location = $4';
    let params = [name, email, phone, location];
    if (req.file) {
      query += ', profile_photo = $5';
      params.push(req.file.path); // Cloudinary URL
    }
    query += ' WHERE id = $' + (params.length + 1) + ' RETURNING id, name, email, phone, location, role, profile_photo, created_at';
    params.push(userId);
    const result = await pool.query(query, params);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'Profile updated successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;
