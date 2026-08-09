const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Job = require("../models/Job");
const dbStore = require("../dbStore");

const isDbConnected = () => mongoose.connection.readyState === 1;

// 🎯 GET ALL JOBS
router.get("/", async (req, res) => {
  try {
    if (isDbConnected()) {
      try {
        const jobs = await Job.find().sort({ createdAt: -1 });
        return res.status(200).json(jobs);
      } catch (err) {
        console.warn("Mongoose DB error on getJobs, using dbStore fallback:", err.message);
      }
    }

    const jobs = dbStore.getJobs();
    res.status(200).json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🎯 CREATE A JOB
router.post("/create", async (req, res) => {
  try {
    const { title, company, location, salary, jobType, description, postedBy } = req.body;

    if (!title || !company || !location || !description) {
      return res.status(400).json({ message: "Please fill in all required job details." });
    }

    if (isDbConnected()) {
      try {
        const newJob = await Job.create({
          title,
          company,
          location,
          salary,
          jobType,
          description,
          postedBy
        });
        return res.status(201).json(newJob);
      } catch (err) {
        console.warn("Mongoose DB error on createJob, using dbStore fallback:", err.message);
      }
    }

    const newJob = dbStore.createJob({ title, company, location, salary, jobType, description, postedBy });
    res.status(201).json(newJob);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;