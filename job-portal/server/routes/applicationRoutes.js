const express = require("express");
const router = express.Router();
const Application = require("../models/application");

// 🎯 POST APPLICATION (Must be "/apply" because server.js adds "/api/applications")
router.post("/apply", async (req, res) => {
  try {
    const { jobId, applicantId } = req.body;
    const existingApplication = await Application.findOne({ job: jobId, applicant: applicantId });
    if (existingApplication) {
      return res.status(400).json({ message: "You have already applied for this job!" });
    }

    const newApplication = await Application.create({ job: jobId, applicant: applicantId });
    res.status(201).json({ message: "Application submitted successfully!", application: newApplication });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🎯 GET RECRUITER APPLICATIONS
router.get("/recruiter/:recruiterId", async (req, res) => {
  try {
    const apps = await Application.find()
      .populate("job")
      .populate("applicant", "name email");

    const recruiterApps = apps.filter(app => app.job && app.job.postedBy.toString() === req.params.recruiterId);
    res.status(200).json(recruiterApps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;