const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

const EMAIL_LOG_FILE = path.join(__dirname, "../email.log");

// Transporter using optional Env vars (SMTP fallback / Dev logging)
const createTransporter = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  return null;
};

const emailService = {
  async sendEmail({ to, subject, html }) {
    const timestamp = new Date().toISOString();
    const logMessage = `
[EMAIL LOG] ${timestamp}
To: ${to}
Subject: ${subject}
Content: ${html.replace(/<[^>]*>/g, "")} // Strip tags for log file readability
--------------------------------------------------
`;
    // 1. Write email details to local file system log for absolute persistence & debugging
    try {
      fs.appendFileSync(EMAIL_LOG_FILE, logMessage, "utf-8");
      console.log(`[Email Service] Logged notification to ${EMAIL_LOG_FILE}`);
    } catch (logErr) {
      console.error("[Email Service] Failed to write local email log:", logErr.message);
    }

    // 2. Attempt real SMTP transmission if configured
    const transporter = createTransporter();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM || '"JobVerse" <no-reply@jobverse.com>',
          to,
          subject,
          html
        });
        console.log(`[Email Service] Successfully transmitted email to ${to}`);
      } catch (sendErr) {
        console.warn(`[Email Service] SMTP delivery failed to ${to}:`, sendErr.message);
      }
    }
  },

  // Pre-configured email builders
  async sendWelcomeEmail(user) {
    await this.sendEmail({
      to: user.email,
      subject: "Welcome to JobVerse! 🚀",
      html: `
        <h1>Welcome, ${user.name}!</h1>
        <p>Thank you for registering at JobVerse. Your account profile workspace is now active.</p>
        <p>Log in now to browse opportunities, take skill assessments, or publish jobs.</p>
      `
    });
  },

  async sendApplicationStatusEmail(candidate, job, status) {
    await this.sendEmail({
      to: candidate.email,
      subject: `Application Update: ${job.title} at ${job.company}`,
      html: `
        <h2>Hi ${candidate.name},</h2>
        <p>Your application status for the <strong>${job.title}</strong> role at <strong>${job.company}</strong> has been updated to: <strong>${status}</strong>.</p>
        <p>Please check your JobVerse candidate dashboard for more details.</p>
      `
    });
  },

  async sendInterviewScheduledEmail(candidate, job, interview) {
    await this.sendEmail({
      to: candidate.email,
      subject: `Interview Scheduled: ${job.title} at ${job.company}`,
      html: `
        <h2>Hi ${candidate.name},</h2>
        <p>An interview has been scheduled for the <strong>${job.title}</strong> position at <strong>${job.company}</strong>.</p>
        <p><strong>Details:</strong></p>
        <ul>
          <li>Date & Time: ${new Date(interview.dateTime).toLocaleString()}</li>
          <li>Type: ${interview.type}</li>
          <li>Location/Link: <a href="${interview.locationOrLink}">${interview.locationOrLink}</a></li>
          <li>Notes: ${interview.notes || "None"}</li>
        </ul>
        <p>Best of luck with your preparation!</p>
      `
    });
  },

  async sendRecruiterAlertEmail(recruiter, job, candidateName) {
    await this.sendEmail({
      to: recruiter.email,
      subject: `New Applicant: ${job.title}`,
      html: `
        <h2>Hi,</h2>
        <p>A new candidate, <strong>${candidateName}</strong>, has applied for your job opening: <strong>${job.title}</strong>.</p>
        <p>Access your recruiter dashboard candidate pipeline to evaluate match scores and download their resume.</p>
      `
    });
  }
};

module.exports = emailService;
