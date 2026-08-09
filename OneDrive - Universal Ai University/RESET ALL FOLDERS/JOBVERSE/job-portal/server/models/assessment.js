const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctOptionIndex: { type: Number, required: true }
});

const assessmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  durationMinutes: { type: Number, default: 15 },
  questions: [questionSchema]
});

const assessmentResultSchema = new mongoose.Schema({
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  assessment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Assessment",
    required: true
  },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  correctAnswersCount: { type: Number, required: true },
  incorrectAnswersCount: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  attemptedAt: { type: Date, default: Date.now }
});

const Assessment = mongoose.model("Assessment", assessmentSchema);
const AssessmentResult = mongoose.model("AssessmentResult", assessmentResultSchema);

module.exports = {
  Assessment,
  AssessmentResult
};
