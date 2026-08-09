const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const Interview = require("../models/interview");
const Notification = require("../models/notification");
const Job = require("../models/Job");
const User = require("../models/user");
const emailService = require("../services/emailService");

const router = express.Router();

// 1. GET ALL INTERVIEWS FOR ACTIVE USER (Candidate or Recruiter role-specific)
router.get("/", requireAuth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role?.toLowerCase() === "recruiter") {
      query.recruiter = req.user.userId;
    } else {
      query.candidate = req.user.userId;
    }

    const interviews = await Interview.find(query)
      .populate("job")
      .populate("candidate", "name email")
      .populate("recruiter", "name email")
      .sort({ dateTime: 1 });

    res.status(200).json(interviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. SCHEDULE INTERVIEW (Recruiter only)
router.post("/", requireAuth, async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters can schedule interviews" });
    }

    const { jobId, candidateId, dateTime, type, locationOrLink, notes } = req.body;

    if (!jobId || !candidateId || !dateTime || !locationOrLink) {
      return res.status(400).json({ message: "Missing required scheduling details." });
    }

    // Check for conflicting scheduled interview times for candidate
    const existingConflict = await Interview.findOne({
      candidate: candidateId,
      dateTime: new Date(dateTime),
      status: "Scheduled"
    });

    if (existingConflict) {
      return res.status(400).json({ message: "Conflict: Candidate already has an interview scheduled at this exact time." });
    }

    const interview = await Interview.create({
      job: jobId,
      candidate: candidateId,
      recruiter: req.user.userId,
      dateTime,
      type,
      locationOrLink,
      notes
    });

    // Populate references for notification and email logs
    const job = await Job.findById(jobId);
    const candidate = await User.findById(candidateId);

    // Trigger in-app notification
    await Notification.create({
      user: candidateId,
      title: "Interview Scheduled! 📅",
      message: `You have been scheduled for an interview for ${job ? job.title : "the position"} on ${new Date(dateTime).toLocaleString()}`,
      type: "interview_scheduled"
    });

    // Trigger email alert (fail-safe)
    if (candidate && job) {
      await emailService.sendInterviewScheduledEmail(candidate, job, interview);
    }

    res.status(201).json(interview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. RESCHEDULE/CANCEL INTERVIEW (Recruiter only)
router.put("/:id", requireAuth, async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters can modify interviews" });
    }

    const { dateTime, status, type, locationOrLink, notes } = req.body;
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({ message: "Interview record not found" });
    }

    // Update details
    if (dateTime) interview.dateTime = dateTime;
    if (status) interview.status = status;
    if (type) interview.type = type;
    if (locationOrLink) interview.locationOrLink = locationOrLink;
    if (notes) interview.notes = notes;

    await interview.save();

    // Populate details
    const job = await Job.findById(interview.job);
    const candidate = await User.findById(interview.candidate);

    // Create notification
    let titleMsg = "Interview Update";
    let bodyMsg = `Your interview status has been updated.`;

    if (status === "Cancelled") {
      titleMsg = "Interview Cancelled ❌";
      bodyMsg = `Your interview for ${job ? job.title : "the position"} has been cancelled.`;
    } else if (dateTime) {
      titleMsg = "Interview Rescheduled 📅";
      bodyMsg = `Your interview for ${job ? job.title : "the position"} has been rescheduled to ${new Date(dateTime).toLocaleString()}`;
    }

    await Notification.create({
      user: interview.candidate,
      title: titleMsg,
      message: bodyMsg,
      type: status === "Cancelled" ? "interview_cancelled" : "interview_updated"
    });

    // Send email alert (fail-safe)
    if (candidate && job) {
      await emailService.sendEmail({
        to: candidate.email,
        subject: `Update: Interview for ${job.title} at ${job.company}`,
        html: `
          <h2>Hi ${candidate.name},</h2>
          <p>${bodyMsg}</p>
          <p>Location/Link: <a href="${interview.locationOrLink}">${interview.locationOrLink}</a></p>
          <p>Notes: ${interview.notes || "None"}</p>
        `
      });
    }

    res.status(200).json(interview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
