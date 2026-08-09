const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const requireAuth = require("../middleware/authMiddleware");
const User = require("../models/user");
const Job = require("../models/Job");
const Application = require("../models/application");
const Notification = require("../models/notification");
const aiService = require("../services/aiService");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  }
});

// 1. UPLOAD RESUME & EXTRACT PROFILE DETAILS
router.post("/upload", requireAuth, upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No resume file uploaded" });
    }

    // Parse PDF text buffer
    const parsedPdf = await pdfParse(req.file.buffer);
    const resumeText = parsedPdf.text;

    if (!resumeText || resumeText.trim().length === 0) {
      return res.status(400).json({ message: "Could not extract readable text from PDF resume" });
    }

    // Call AI parsing service
    const extractedData = await aiService.parseResumeText(resumeText);

    // Save details directly to candidate's User document
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "Candidate user not found" });
    }

    user.skills = extractedData.skills || [];
    if (extractedData.education) user.education = extractedData.education;
    if (extractedData.experience) user.experience = extractedData.experience;
    user.resumeText = resumeText;
    
    // Set a mock resume URL or reference path
    user.resumeUrl = `/resumes/${user._id}.pdf`;

    await user.save();

    // Create Notification
    await Notification.create({
      user: user._id,
      title: "Resume Screen Completed 📄",
      message: "AI parsed your resume and successfully updated your profile skills, education, and experience details.",
      type: "resume_screen_completed"
    });

    res.status(200).json({
      message: "Resume processed and candidate profile updated successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        education: user.education,
        experience: user.experience,
        preferredRole: user.preferredRole,
        preferredLocation: user.preferredLocation
      }
    });

  } catch (error) {
    console.error("Resume Upload Error:", error);
    res.status(500).json({ message: error.message || "Failed to process resume upload" });
  }
});

// 2. GET AI RECOMMENDATIONS FOR CANDIDATE
router.get("/recommendations", requireAuth, async (req, res) => {
  try {
    const candidate = await User.findById(req.user.userId);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    // Fetch all active jobs
    const jobs = await Job.find();
    const recommendations = await aiService.getJobRecommendations(candidate, jobs);

    res.status(200).json(recommendations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. SCREEN CANDIDATE APPLICATION (For Recruiter applicant screening dashboard)
router.get("/screen/:applicationId", requireAuth, async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters can review applicant AI matching details." });
    }

    const application = await Application.findById(req.params.applicationId)
      .populate("job")
      .populate("applicant");

    if (!application) {
      return res.status(404).json({ message: "Application record not found." });
    }

    const candidate = application.applicant;
    const job = application.job;

    if (!candidate.resumeText) {
      return res.status(200).json({
        score: 0,
        matchedSkills: [],
        missingSkills: [],
        relevantExperience: [],
        strengths: ["No PDF resume uploaded yet by the candidate."],
        potentialGaps: ["Profile fields can be used for basic assessment."]
      });
    }

    // Call AI screening match service
    const matchAnalysis = await aiService.matchResumeToJob(candidate.resumeText, job);

    res.status(200).json(matchAnalysis);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. UPDATE USER PROFILE FIELDS MANUALLY
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const { skills, education, experience, preferredRole, preferredLocation } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (skills) user.skills = Array.isArray(skills) ? skills : skills.split(",").map(s => s.trim());
    if (education) user.education = education;
    if (experience) user.experience = experience;
    if (preferredRole) user.preferredRole = preferredRole;
    if (preferredLocation) user.preferredLocation = preferredLocation;

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        education: user.education,
        experience: user.experience,
        preferredRole: user.preferredRole,
        preferredLocation: user.preferredLocation
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
