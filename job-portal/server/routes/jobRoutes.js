const express = require("express");
const router = express.Router();
const Job = require("../models/Job"); // Or "../models/job" depending on your exact casing

// 🎯 GET ALL JOBS (Must be just "/" because server.js adds "/api/jobs")
router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find();
    res.status(200).json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🎯 CREATE A JOB (Must be "/create" because server.js adds "/api/jobs")
router.post("/create", async (req, res) => {
  try {
    const { title, company, location, salary, jobType, description, postedBy } = req.body;
    const newJob = await Job.create({
      title,
      company,
      location,
      salary,
      jobType,
      description,
      postedBy
    });
    res.status(201).json(newJob);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;