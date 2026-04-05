const nodemailer = require('nodemailer');
const { Resend } = require('resend');

class EmailService {
  constructor() {
    this.transporter = null;
    this.resend = null;
    this.initializeService();
  }

  async initializeService() {
    // Temporarily disabled external services for development
    console.log('⚠️  Service using development mode - emails will be logged only');
    /*
    // Try to use Resend if API key is provided
    if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_your_api_key_here') {
      try {
        this.resend = new Resend(process.env.RESEND_API_KEY);
        console.log('✅ Resend email service initialized');
        return;
      } catch (error) {
        console.error('❌ Resend initialization error:', error.message);
      }
    }
    */

    /*
    // Try to use configured SMTP next
    if (process.env.EMAIL_HOST && 
        process.env.EMAIL_USER && 
        process.env.EMAIL_PASS &&
        process.env.EMAIL_USER !== 'your-email@gmail.com' &&
        process.env.EMAIL_PASS !== 'your-app-password' &&
        process.env.EMAIL_PASS !== 'NEED_APP_PASSWORD_HERE') {
      
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      // Verify connection configuration
      try {
        await this.transporter.verify();
        console.log('✅ SMTP Email service ready');
        return;
      } catch (error) {
        console.error('❌ SMTP Email service error:', error.message);
        console.log('🔄 Falling back to test email service...');
      }
    }
    */

    /*
    // Fallback to Ethereal Email for development if neither above is available
    try {
      console.log('🔄 Setting up test email service (Ethereal)...');
      const testAccount = await nodemailer.createTestAccount();
      
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });

      this.testMode = true;
      console.log('✅ Test email service ready - emails will be sent to test inbox');
      console.log('🌐 View emails at: https://ethereal.email/');
    } catch (error) {
      console.error('❌ Failed to set up test email service:', error.message);
      console.log('⚠️  Using development mode - emails will be logged only');
    }
    */
  }

  async sendEmail({ to, subject, html, text }) {
    const from = process.env.EMAIL_FROM || 'AgriConnect <noreply@agriconnect.et>';

    try {
      if (this.resend) {
        const { data, error } = await this.resend.emails.send({
          from,
          to: [to],
          subject,
          html,
          text
        });

        if (error) {
          console.error('❌ Resend API Error:', error);
          throw error;
        }

        console.log('✅ Email sent via Resend. ID:', data?.id);
        return { success: true, messageId: data?.id, provider: 'resend' };
      }

      if (this.transporter) {
        const info = await this.transporter.sendMail({
          from,
          to,
          subject,
          html,
          text
        });
        
        if (this.testMode) {
          console.log('✅ Test email sent to:', to);
          console.log('🌐 Preview URL:', nodemailer.getTestMessageUrl(info));
          return { success: true, messageId: info.messageId, provider: 'ethereal', previewUrl: nodemailer.getTestMessageUrl(info) };
        }
        
        console.log('✅ Email sent via SMTP:', info.messageId);
        return { success: true, messageId: info.messageId, provider: 'smtp' };
      }

      // Final fallback: just log to console
      return { success: true, provider: 'console' };

    } catch (error) {
      console.error('❌ Failed to send email:', error.message);
      throw error;
    }
  }

  async sendVerificationEmail(email, token, name) {
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${token}`;
    
    console.log('\n\n--- VERIFICATION LINK START ---');
    console.log(verificationUrl);
    console.log('--- VERIFICATION LINK END ---\n\n');
    
    return this.sendEmail({
      to: email,
      subject: 'Verify Your AgriConnect Account',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">AgriConnect</h1>
          </div>
          <div style="padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px; background: #fff;">
            <h2 style="color: #111;">Hello ${name || 'Farmer'},</h2>
            <p style="font-size: 16px; line-height: 1.6;">Thank you for joining AgriConnect! To complete your registration and start accessing market prices and weather alerts, please verify your email address by clicking the button below:</p>
            
            <div style="text-align: center; margin: 35px 0;">
              <a href="${verificationUrl}" style="background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verify Email Address</a>
            </div>
            
            <p style="font-size: 14px; color: #6b7280; margin-bottom: 25px;">If the button above doesn't work, copy and paste this link into your browser:</p>
            <div style="background: #f3f4f6; padding: 15px; border-radius: 4px; font-family: monospace; word-break: break-all; font-size: 13px;">${verificationUrl}</div>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;" />
            <p style="font-size: 14px; color: #6b7280;">If you didn't create an account with us, please ignore this email.</p>
          </div>
        </div>
      `,
      text: `Hello ${name},\n\nPlease verify your AgriConnect account by visiting: ${verificationUrl}`
    });
  }

  async sendPasswordResetEmail(email, token) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${token}`;
    
    console.log('\n\n--- PASSWORD RESET LINK START ---');
    console.log(resetUrl);
    console.log('--- PASSWORD RESET LINK END ---\n\n');
    
    return this.sendEmail({
      to: email,
      subject: 'Reset Your AgriConnect Password',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">AgriConnect</h1>
          </div>
          <div style="padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px; background: #fff;">
            <h2 style="color: #111;">Password Reset Request</h2>
            <p style="font-size: 16px; line-height: 1.6;">We received a request to reset the password for your AgriConnect account. Click the button below to set a new password:</p>
            
            <div style="text-align: center; margin: 35px 0;">
              <a href="${resetUrl}" style="background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            
            <p style="font-size: 14px; color: #6b7280; margin-bottom: 25px;">If the button above doesn't work, copy and paste this link into your browser:</p>
            <div style="background: #f3f4f6; padding: 15px; border-radius: 4px; font-family: monospace; word-break: break-all; font-size: 13px;">${resetUrl}</div>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;" />
            <p style="font-size: 14px; color: #6b7280;">This link will expire in 24 hours. If you didn't request a password reset, you can safely ignore this email.</p>
          </div>
        </div>
      `,
      text: `Reset your password by visiting: ${resetUrl}`
    });
  }
}

module.exports = new EmailService();