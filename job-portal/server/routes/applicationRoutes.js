const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Application = require("../models/application");
const Job = require("../models/Job");
const User = require("../models/user");
const Notification = require("../models/notification");
const emailService = require("../services/emailService");
const dbStore = require("../dbStore");

const isDbConnected = () => mongoose.connection.readyState === 1;

// Helper to send apply notifications & emails
async function notifyOnApply(application, candidateId, jobId) {
  try {
    const job = await Job.findById(jobId).populate("postedBy");
    const candidate = await User.findById(candidateId);
    
    if (job && candidate) {
      // 1. Notify Recruiter in-app
      await Notification.create({
        user: job.postedBy._id,
        title: "New Applicant Received 📬",
        message: `${candidate.name} applied for your opening: ${job.title}`,
        type: "new_applicant"
      });

      // 2. Notify Candidate in-app
      await Notification.create({
        user: candidate._id,
        title: "Application Submitted! 🚀",
        message: `You successfully applied for: ${job.title} at ${job.company}`,
        type: "application_success"
      });

      // 3. Recruiter email alert
      await emailService.sendRecruiterAlertEmail(job.postedBy, job, candidate.name);

      // 4. Candidate email success
      await emailService.sendEmail({
        to: candidate.email,
        subject: `Application Success: ${job.title} at ${job.company}`,
        html: `
          <h2>Hi ${candidate.name},</h2>
          <p>You have successfully applied for the <strong>${job.title}</strong> role at <strong>${job.company}</strong>.</p>
          <p>We've notified the recruitment team. You will receive an alert here when they review your application.</p>
        `
      });
    }
  } catch (err) {
    console.error("Error sending apply notifications/emails:", err);
  }
}

// 🎯 POST APPLICATION
router.post("/apply", async (req, res) => {
  try {
    const { jobId, applicantId } = req.body;

    if (!jobId || !applicantId) {
      return res.status(400).json({ message: "Job ID and Applicant ID are required." });
    }

    if (isDbConnected()) {
      try {
        const existingApplication = await Application.findOne({ job: jobId, applicant: applicantId });
        if (existingApplication) {
          return res.status(400).json({ message: "You have already applied for this job!" });
        }

        const newApplication = await Application.create({ job: jobId, applicant: applicantId });
        
        // Trigger notifications and emails in background
        notifyOnApply(newApplication, applicantId, jobId);

        return res.status(201).json({ message: "Application submitted successfully!", application: newApplication });
      } catch (err) {
        console.warn("Mongoose DB error on apply, using dbStore fallback:", err.message);
      }
    }

    const existingApplication = dbStore.findApplication(jobId, applicantId);
    if (existingApplication) {
      return res.status(400).json({ message: "You have already applied for this job!" });
    }

    const newApplication = dbStore.createApplication(jobId, applicantId);
    res.status(201).json({ message: "Application submitted successfully!", application: newApplication });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🎯 UPDATE APPLICATION STATUS (Recruiter action: Shortlist / Reject)
router.put("/status/:id", async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Shortlisted", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid application status state" });
    }

    const application = await Application.findById(req.params.id)
      .populate("job")
      .populate("applicant");

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    application.status = status;
    await application.save();

    const candidate = application.applicant;
    const job = application.job;

    // 1. Notify Candidate in-app
    await Notification.create({
      user: candidate._id,
      title: status === "Shortlisted" ? "Congratulations! Shortlisted 🎉" : "Application Update ℹ️",
      message: status === "Shortlisted" 
        ? `You have been shortlisted for the ${job.title} role at ${job.company}!`
        : `Your application for the ${job.title} role at ${job.company} was not selected.`,
      type: status === "Shortlisted" ? "candidate_shortlisted" : "candidate_rejected"
    });

    // 2. Send Candidate status email
    await emailService.sendApplicationStatusEmail(candidate, job, status);

    res.status(200).json({ message: `Candidate successfully ${status.toLowerCase()}`, application });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🎯 GET RECRUITER APPLICATIONS
router.get("/recruiter/:recruiterId", async (req, res) => {
  try {
    if (isDbConnected()) {
      try {
        const apps = await Application.find()
          .populate("job")
          .populate("applicant", "name email skills education experience resumeText");

        const recruiterApps = apps.filter(app => app.job && app.job.postedBy && app.job.postedBy.toString() === req.params.recruiterId);
        return res.status(200).json(recruiterApps);
      } catch (err) {
        console.warn("Mongoose DB error on recruiter applications, using dbStore fallback:", err.message);
      }
    }

    const recruiterApps = dbStore.getRecruiterApplications(req.params.recruiterId);
    res.status(200).json(recruiterApps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
