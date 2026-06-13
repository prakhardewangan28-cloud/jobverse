const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const jobRoutes = require("./routes/jobRoutes"); // 🛠️ Step 1: Import your job routes
const applicationRoutes = require("./routes/applicationRoutes");    
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes); // 🛠️ Step 2: Mount the job endpoints
app.use("/api/applications", applicationRoutes);
// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// Test Route
app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Server Start
app.listen(process.env.PORT || 5000, () => {
  console.log("Server running on port 5000");
});