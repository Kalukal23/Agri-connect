const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const notificationService = require('../services/notificationService');

// Distinct farmer profile locations (for alert targeting / SMS matching)
router.get('/farmer-locations',
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT DISTINCT TRIM(location) AS location
         FROM users
         WHERE role = 'farmer'
           AND location IS NOT NULL
           AND TRIM(location) <> ''
         ORDER BY location`
      );
      res.json(result.rows.map((row) => row.location));
    } catch (error) {
      console.error('Error fetching farmer locations:', error);
      res.status(500).json({ error: 'Failed to fetch farmer locations' });
    }
  }
);

// Get all active weather alerts (optionally filtered by location)
router.get('/', authenticate, async (req, res) => {
  try {
    const { location } = req.query;
    
    let query = `
      SELECT * FROM weather_alerts 
      WHERE (expires_at IS NULL OR expires_at > NOW())
    `;
    const params = [];
    
    if (location) {
      query += ' AND location ILIKE $1';
      params.push(`%${location}%`);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching weather alerts:', error);
    res.status(500).json({ error: 'Failed to fetch weather alerts' });
  }
});

// Create weather alert (Admin or Extension Officer)
router.post('/',
  authenticate,
  authorize(['admin', 'extension_officer']),
  [
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('alert_type').isIn(['Heavy Rainfall', 'Flood Risk', 'Drought', 'Extreme Heat', 'Strong Winds'])
      .withMessage('Invalid alert type'),
    body('severity').isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid severity level'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    body('expires_at').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid expiration date')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { location, alert_type, severity, message, expires_at, notify_all_farmers } = req.body;
      const notifyAll =
        notify_all_farmers === true ||
        notify_all_farmers === 'true' ||
        notify_all_farmers === 1 ||
        notify_all_farmers === '1';

      const result = await pool.query(
        `INSERT INTO weather_alerts (location, alert_type, severity, message, expires_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [location, alert_type, severity, message, expires_at || null]
      );

      const smsResults = await notificationService.notifyWeatherAlert(
        location,
        alert_type,
        severity,
        message,
        { notifyAll }
      );

      const smsPayload = {
        sent: smsResults.sent,
        failed: smsResults.failed,
        total: smsResults.total,
        withPhone: smsResults.withPhone,
        skippedNoPhone: smsResults.skippedNoPhone,
        notifyAll: smsResults.notifyAll,
        errors: (smsResults.errors || []).slice(0, 8)
      };

      if (smsResults.total === 0 && !notifyAll) {
        smsPayload.hint =
          'No farmers matched this alert location. Pick a location from the suggestions list (same as farmer profiles), or check "Notify all farmers".';
      } else if (smsResults.total === 0 && notifyAll) {
        smsPayload.hint = 'No farmers are registered yet, so no SMS could be sent.';
      } else if (smsResults.withPhone === 0) {
        smsPayload.hint =
          'Farmers matched but none have a phone number saved. Add phone on farmer profiles (+251… or 09…).';
      } else if (smsResults.failed > 0 && smsResults.sent === 0) {
        const err0 =
          (smsResults.errors && smsResults.errors[0] && smsResults.errors[0].error) || '';
        const prov = (process.env.SMS_PROVIDER || 'twilio').toLowerCase().replace(/-/g, '_');
        const useAfrica =
          prov === 'africas_talking' || prov === 'africastalking' || prov === 'at';
        if (useAfrica) {
          smsPayload.hint =
            "All SMS failed via Africa's Talking. Check AFRICASTALKING_USERNAME, AFRICASTALKING_API_KEY, optional sender ID, and AFRICASTALKING_SANDBOX=true for sandbox. First error: " +
            (err0 ? err0.slice(0, 180) : 'unknown');
        } else if (/SMS_PROVIDER|not supported|Africa|Twilio is not configured/i.test(err0)) {
          smsPayload.hint = err0.length > 280 ? `${err0.slice(0, 277)}...` : err0;
        } else {
          smsPayload.hint =
            'Twilio rejected all sends. Trial accounts must use verified numbers; check TWILIO_PHONE_NUMBER (E.164) and Twilio error logs.';
        }
      }

      res.status(201).json({
        alert: result.rows[0],
        notifications: {
          inApp: smsResults.total,
          sms: smsPayload
        }
      });
    } catch (error) {
      console.error('Error creating weather alert:', error);
      res.status(500).json({ error: 'Failed to create weather alert' });
    }
  }
);

// Delete weather alert (Admin or Extension Officer)
router.delete('/:id',
  authenticate,
  authorize(['admin', 'extension_officer']),
  async (req, res) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(
        'DELETE FROM weather_alerts WHERE id = $1 RETURNING *',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Weather alert not found' });
      }

      res.json({ message: 'Weather alert deleted successfully' });
    } catch (error) {
      console.error('Error deleting weather alert:', error);
      res.status(500).json({ error: 'Failed to delete weather alert' });
    }
  }
);

module.exports = router;