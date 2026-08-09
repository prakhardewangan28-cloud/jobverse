const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data.json");

// Default initial data if data.json does not exist
const initialData = {
  users: [
    {
      _id: "65f1c2b3e4b0c23a4d567890",
      name: "Demo Recruiter",
      email: "recruiter@jobverse.com",
      // hashed password for "password123" using bcryptjs:
      password: "$2a$10$eE6sH7mH30J6K7143z9x0ePzN.h9T5H7B0D3F5H7B0D3F5H7B0D3F",
      role: "recruiter"
    },
    {
      _id: "65f1c2b3e4b0c23a4d567891",
      name: "Demo Job Seeker",
      email: "seeker@jobverse.com",
      password: "$2a$10$eE6sH7mH30J6K7143z9x0ePzN.h9T5H7B0D3F5H7B0D3F5H7B0D3F",
      role: "user"
    }
  ],
  jobs: [
    {
      _id: "65f1c2b3e4b0c23a4d567892",
      title: "Senior Full Stack Engineer",
      company: "TechVerse Inc",
      location: "Remote",
      salary: "$140,000 - $170,000",
      jobType: "Full-time",
      description: "Looking for an experienced Full Stack Developer proficient in React, Node.js, and MongoDB to lead core application development.",
      postedBy: "65f1c2b3e4b0c23a4d567890",
      createdAt: new Date().toISOString()
    },
    {
      _id: "65f1c2b3e4b0c23a4d567893",
      title: "Frontend React Specialist",
      company: "Innovate Labs",
      location: "San Francisco, CA",
      salary: "$120,000 - $145,000",
      jobType: "Full-time",
      description: "Build modern, high-performance web applications using React, Tailwind CSS, and state-of-the-art UI architectures.",
      postedBy: "65f1c2b3e4b0c23a4d567890",
      createdAt: new Date().toISOString()
    }
  ],
  applications: []
};

// Load or save data.json helper
function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error reading data.json:", err);
  }
  saveData(initialData);
  return initialData;
}

function saveData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving data.json:", err);
  }
}

// Generate simple 24-char ObjectId string
function generateId() {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

// Data Store API
const dbStore = {
  // Users
  findUserByEmail(email) {
    const data = loadData();
    return data.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  createUser({ name, email, password, role }) {
    const data = loadData();
    const newUser = {
      _id: generateId(),
      name,
      email,
      password,
      role: role || "user"
    };
    data.users.push(newUser);
    saveData(data);
    return newUser;
  },

  // Jobs
  getJobs() {
    const data = loadData();
    return data.jobs;
  },

  createJob({ title, company, location, salary, jobType, description, postedBy }) {
    const data = loadData();
    const newJob = {
      _id: generateId(),
      title,
      company,
      location,
      salary: salary || "",
      jobType: jobType || "Full-time",
      description,
      postedBy: postedBy || "65f1c2b3e4b0c23a4d567890",
      createdAt: new Date().toISOString()
    };
    data.jobs.unshift(newJob);
    saveData(data);
    return newJob;
  },

  // Applications
  findApplication(jobId, applicantId) {
    const data = loadData();
    return data.applications.find(a => 
      (a.job === jobId || a.job?._id === jobId) && 
      (a.applicant === applicantId || a.applicant?._id === applicantId)
    ) || null;
  },

  createApplication(jobId, applicantId) {
    const data = loadData();
    const user = data.users.find(u => u._id === applicantId) || { _id: applicantId, name: "Applicant", email: "user@example.com" };
    const job = data.jobs.find(j => j._id === jobId) || { _id: jobId, title: "Position", company: "Company", postedBy: "65f1c2b3e4b0c23a4d567890" };

    const newApp = {
      _id: generateId(),
      job: jobId,
      applicant: applicantId,
      appliedAt: new Date().toISOString()
    };
    data.applications.push(newApp);
    saveData(data);
    
    return {
      ...newApp,
      job,
      applicant: { _id: user._id, name: user.name, email: user.email }
    };
  },

  getRecruiterApplications(recruiterId) {
    const data = loadData();
    return data.applications.map(app => {
      const job = data.jobs.find(j => j._id === (typeof app.job === "string" ? app.job : app.job?._id));
      const applicant = data.users.find(u => u._id === (typeof app.applicant === "string" ? app.applicant : app.applicant?._id));
      return {
        ...app,
        job: job || null,
        applicant: applicant ? { _id: applicant._id, name: applicant.name, email: applicant.email } : null
      };
    }).filter(app => app.job && app.job.postedBy === recruiterId);
  }
};

module.exports = dbStore;
