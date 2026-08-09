const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    default: "user"
  },

  // Candidate Profile Extension Fields
  skills: {
    type: [String],
    default: []
  },
  education: {
    type: String,
    default: ""
  },
  experience: {
    type: String,
    default: ""
  },
  preferredRole: {
    type: String,
    default: ""
  },
  preferredLocation: {
    type: String,
    default: ""
  },
  resumeText: {
    type: String,
    default: ""
  },
  resumeUrl: {
    type: String,
    default: ""
  }
});

module.exports = mongoose.model("User", userSchema);