const twilio = require('twilio');
const axios = require('axios');

/**
 * Normalize farmer phone numbers to E.164 for Ethiopia (+251…).
 * Twilio requires E.164 for most destinations.
 */
function normalizeToE164Ethiopia(phone) {
  if (!phone || typeof phone !== 'string') return null;
  let p = phone.replace(/[()\s]/g, '').replace(/-/g, '').trim();
  if (!p) return null;
  if (p.startsWith('+')) return p;
  if (p.startsWith('00')) return `+${p.slice(2)}`;
  if (p.startsWith('251')) return `+${p}`;
  if (p.startsWith('0') && p.length >= 10) return `+251${p.slice(1)}`;
  if (/^9\d{8}$/.test(p)) return `+251${p}`;
  return null;
}

/** E.164 if Ethiopia-normalized, or already +… international. */
function resolveE164(phone) {
  const eth = normalizeToE164Ethiopia(phone);
  if (eth) return eth;
  const t = String(phone).replace(/[()\s]/g, '').trim();
  if (/^\+\d{10,15}$/.test(t)) return t;
  return null;
}

function normalizeSmsProvider() {
  const raw = (process.env.SMS_PROVIDER || 'twilio').toLowerCase().replace(/-/g, '_');
  if (raw === 'africas_talking' || raw === 'africastalking' || raw === 'at') {
    return 'africastalking';
  }
  return 'twilio';
}

class SMSGateway {
  constructor() {
    this.provider = normalizeSmsProvider();
  }

  async sendSMS(phoneNumber, message) {
    try {
      this.provider = normalizeSmsProvider();
      if (this.provider === 'twilio') {
        return await this.sendViaTwilio(phoneNumber, message);
      }
      if (this.provider === 'africastalking') {
        return await this.sendViaAfricasTalking(phoneNumber, message);
      }
      console.log(`[SMS unsupported provider: ${this.provider}] To: ${phoneNumber}`);
      return {
        success: false,
        error: `SMS_PROVIDER is not supported. Use twilio or africas_talking (got "${process.env.SMS_PROVIDER || 'twilio'}").`
      };
    } catch (error) {
      console.error('Error sending SMS:', error);
      return { success: false, error: error.message || 'SMS send failed' };
    }
  }

  /**
   * Africa's Talking HTTP API (no extra npm package).
   * Env: AFRICASTALKING_USERNAME, AFRICASTALKING_API_KEY; optional AFRICASTALKING_SENDER_ID, AFRICASTALKING_SANDBOX=true
   * Legacy aliases: AFRICAS_TALKING_USERNAME, AFRICAS_TALKING_API_KEY, AFRICAS_TALKING_SHORTCODE
   */
  async sendViaAfricasTalking(phoneNumber, message) {
    const username =
      process.env.AFRICASTALKING_USERNAME || process.env.AFRICAS_TALKING_USERNAME;
    const apiKey =
      process.env.AFRICASTALKING_API_KEY || process.env.AFRICAS_TALKING_API_KEY;
    const from = (
      process.env.AFRICASTALKING_SENDER_ID ||
      process.env.AFRICAS_TALKING_SHORTCODE ||
      ''
    )
      .trim()
      .replace(/\s+/g, '');
    const sandbox = process.env.AFRICASTALKING_SANDBOX === 'true';
    const simulate = process.env.SMS_SIMULATION === 'true';

    if (!username || !apiKey) {
      if (simulate) {
        console.log('[SMS_SIMULATION] Africa\'s Talking not configured — logging only');
        console.log(`To: ${phoneNumber}\nMessage: ${message}`);
        return { success: true, provider: 'simulation' };
      }
      return {
        success: false,
        error:
          "Africa's Talking not configured. Set AFRICASTALKING_USERNAME and AFRICASTALKING_API_KEY (or SMS_SIMULATION=true)."
      };
    }

    const to = resolveE164(phoneNumber);
    if (!to) {
      return {
        success: false,
        error: `Invalid phone format (use E.164 e.g. +2519XXXXXXXX): ${phoneNumber}`
      };
    }

    const base = sandbox
      ? 'https://api.sandbox.africastalking.com'
      : 'https://api.africastalking.com';
    const url = `${base}/version1/messaging`;

    const params = new URLSearchParams();
    params.set('username', username);
    params.set('to', to);
    params.set('message', message);
    if (from) {
      params.set('from', from);
    }

    try {
      const { data } = await axios.post(url, params.toString(), {
        headers: {
          apiKey,
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 30000
      });

      const recipients = data?.SMSMessageData?.Recipients;
      if (!Array.isArray(recipients) || recipients.length === 0) {
        return {
          success: false,
          error: data?.SMSMessageData?.Message || 'Africa\'s Talking: empty response'
        };
      }

      const r = recipients[0];
      const status = (r.status || '').toLowerCase();
      const code = r.statusCode;
      const ok =
        status === 'success' ||
        status === 'sent' ||
        code === 101 ||
        code === '101';
      if (ok) {
        return { success: true, provider: 'africastalking', messageId: r.messageId };
      }

      return {
        success: false,
        error: r.status || `Africa's Talking statusCode=${code}`,
        code
      };
    } catch (err) {
      const msg =
        err.response?.data?.SMSMessageData?.Message ||
        err.response?.data?.errorMessage ||
        err.message ||
        String(err);
      console.error('[Africa\'s Talking] Send failed:', err.response?.status, msg);
      return { success: false, error: msg, code: err.response?.status };
    }
  }

  async sendViaTwilio(phoneNumber, message) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    let fromNumber = (process.env.TWILIO_PHONE_NUMBER || '').trim().replace(/\s+/g, '');
    if (fromNumber && !fromNumber.startsWith('+') && /^\d{10,15}$/.test(fromNumber)) {
      fromNumber = `+${fromNumber}`;
    }
    const simulate = process.env.SMS_SIMULATION === 'true';

    if (!accountSid || !authToken || !fromNumber) {
      if (simulate) {
        console.log('[SMS_SIMULATION] Twilio not configured — logging only');
        console.log(`To: ${phoneNumber}\nMessage: ${message}`);
        return { success: true, provider: 'simulation' };
      }
      console.warn('[Twilio] Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_PHONE_NUMBER');
      return {
        success: false,
        error: 'Twilio is not configured. Set TWILIO_* in .env or use SMS_SIMULATION=true for local testing.'
      };
    }

    const to = resolveE164(phoneNumber);
    if (!to) {
      return {
        success: false,
        error: `Invalid phone format (use E.164 e.g. +2519XXXXXXXX): ${phoneNumber}`
      };
    }

    try {
      const client = twilio(accountSid, authToken);
      const created = await client.messages.create({
        body: message,
        from: fromNumber,
        to
      });
      return { success: true, provider: 'twilio', messageId: created.sid };
    } catch (err) {
      const msg = err.message || String(err);
      const code = err.code || err.status;
      console.error('[Twilio] Send failed:', code, msg);
      return { success: false, error: msg, code };
    }
  }
}

module.exports = new SMSGateway();
