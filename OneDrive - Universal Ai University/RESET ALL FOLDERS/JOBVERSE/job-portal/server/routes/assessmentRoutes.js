const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const { Assessment, AssessmentResult } = require("../models/assessment");
const Notification = require("../models/notification");
const emailService = require("../services/emailService");
const User = require("../models/user");

const router = express.Router();

// 1. GET ALL ASSESSMENTS
router.get("/", requireAuth, async (req, res) => {
  try {
    const assessments = await Assessment.find().select("-questions.correctOptionIndex");
    res.status(200).json(assessments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. GET ASSESSMENT RESULTS FOR ACTIVE CANDIDATE
router.get("/results", requireAuth, async (req, res) => {
  try {
    const results = await AssessmentResult.find({ candidate: req.user.userId })
      .populate("assessment", "title category");
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. GET RESULTS FOR RECRUITER TO REVIEW CANDIDATE SCORES
router.get("/results/candidate/:candidateId", requireAuth, async (req, res) => {
  try {
    const results = await AssessmentResult.find({ candidate: req.params.candidateId })
      .populate("assessment", "title category");
    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. SUBMIT ASSESSMENT ATTEMPT
router.post("/:id/submit", requireAuth, async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ message: "Assessment module not found" });
    }

    const { answers } = req.body; // Array of selected option indices corresponding to questions
    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "Invalid submission data format." });
    }

    let correctAnswersCount = 0;
    let incorrectAnswersCount = 0;

    const evaluation = assessment.questions.map((q, idx) => {
      const selectedIndex = answers[idx];
      const isCorrect = selectedIndex === q.correctOptionIndex;
      if (isCorrect) {
        correctAnswersCount++;
      } else {
        incorrectAnswersCount++;
      }
      return {
        questionText: q.questionText,
        options: q.options,
        correctIndex: q.correctOptionIndex,
        userIndex: selectedIndex,
        isCorrect
      };
    });

    const totalQuestions = assessment.questions.length;
    const score = Math.round((correctAnswersCount / totalQuestions) * 100);
    const passed = score >= 60; // 60% passing mark

    const result = await AssessmentResult.create({
      candidate: req.user.userId,
      assessment: req.params.id,
      score,
      totalQuestions,
      correctAnswersCount,
      incorrectAnswersCount,
      passed
    });

    // Create notification
    await Notification.create({
      user: req.user.userId,
      title: passed ? "Assessment Passed! 🎓" : "Assessment Completed",
      message: `You scored ${score}% on the ${assessment.title} assessment. Status: ${passed ? 'PASSED' : 'FAILED'}`,
      type: "assessment_completed"
    });

    // Send email alert
    const user = await User.findById(req.user.userId);
    if (user) {
      await emailService.sendEmail({
        to: user.email,
        subject: `JobVerse Skill Assessment Report: ${assessment.title}`,
        html: `
          <h2>Hi ${user.name},</h2>
          <p>You have successfully completed the <strong>${assessment.title}</strong> skill assessment.</p>
          <p><strong>Score Summary:</strong></p>
          <ul>
            <li>Total Questions: ${totalQuestions}</li>
            <li>Correct Answers: ${correctAnswersCount}</li>
            <li>Match Rating: ${score}%</li>
            <li>Result: <strong>${passed ? "PASSED (Verified Badge)" : "FAILED (Needs improvement)"}</strong></li>
          </ul>
          <p>Verified badges will appear on your candidate profile cards when recruiters review your applications.</p>
        `
      });
    }

    res.status(200).json({
      result,
      evaluation
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
