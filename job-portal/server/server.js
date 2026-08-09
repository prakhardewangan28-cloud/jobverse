const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const authRoutes = require("./routes/authRoutes");
const jobRoutes = require("./routes/jobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");    
const notificationRoutes = require("./routes/notificationRoutes");
const interviewRoutes = require("./routes/interviewRoutes");
const assessmentRoutes = require("./routes/assessmentRoutes");
const resumeRoutes = require("./routes/resumeRoutes");

const { Assessment } = require("./models/assessment");

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/assessments", assessmentRoutes);
app.use("/api/resume", resumeRoutes);

// Seed Default Skill Assessments
async function seedAssessments() {
  try {
    const count = await Assessment.countDocuments();
    if (count === 0) {
      console.log("Seeding default skill assessments...");
      await Assessment.create([
        {
          title: "React JS Core Certification",
          category: "React",
          durationMinutes: 10,
          questions: [
            {
              questionText: "What is the purpose of React's virtual DOM?",
              options: [
                "To interact directly with the native browser DOM",
                "To keep a lightweight in-memory representation of the UI and sync it via reconciliation",
                "To compile React JSX components into native machine assembly code",
                "To implement virtual styling structures"
              ],
              correctOptionIndex: 1
            },
            {
              questionText: "Which hook should be used to perform side effects in functional components?",
              options: ["useState", "useMemo", "useEffect", "useCallback"],
              correctOptionIndex: 2
            },
            {
              questionText: "What parameter does the useMemo hook expect as its second argument?",
              options: ["A callback function", "A numeric timeout limit", "An array of dependencies", "A configuration object"],
              correctOptionIndex: 2
            }
          ]
        },
        {
          title: "NodeJS & Express Backend",
          category: "Node.js",
          durationMinutes: 10,
          questions: [
            {
              questionText: "Which core module is used to handle file path operations natively in Node?",
              options: ["fs", "path", "http", "url"],
              correctOptionIndex: 1
            },
            {
              questionText: "What does the Express middleware 'next()' function do?",
              options: [
                "Terminates the request-response cycle immediately",
                "Passes control to the next middleware function in the stack",
                "Redirects the browser to the next page",
                "Executes database queries"
              ],
              correctOptionIndex: 1
            },
            {
              questionText: "Which NPM command is used to install Node packages locally as devDependencies?",
              options: ["npm install -g <pkg>", "npm install --save-dev <pkg>", "npm install --global <pkg>", "npm run dev <pkg>"],
              correctOptionIndex: 1
            }
          ]
        },
        {
          title: "SQL & Relational Databases",
          category: "SQL",
          durationMinutes: 10,
          questions: [
            {
              questionText: "Which SQL clause is used to filter records in a query based on aggregate functions?",
              options: ["WHERE", "HAVING", "GROUP BY", "ORDER BY"],
              correctOptionIndex: 1
            },
            {
              questionText: "What is a FOREIGN KEY constraint used for in SQL databases?",
              options: [
                "To store encrypted global configurations",
                "To link two tables together and enforce referential integrity",
                "To index text fields for faster lookup speed",
                "To define temporary memory values"
              ],
              correctOptionIndex: 1
            },
            {
              questionText: "Which command removes all rows from a table without logging individual row deletions?",
              options: ["DROP TABLE", "DELETE FROM", "TRUNCATE TABLE", "REMOVE TABLE"],
              correctOptionIndex: 2
            }
          ]
        }
      ]);
      console.log("Assessments seeded successfully!");
    }
  } catch (err) {
    console.error("Error seeding assessments:", err);
  }
}

// MongoDB Connection
const connectDB = async () => {
  if (process.env.MONGO_URI) {
    try {
      console.log("Attempting MongoDB Atlas connection...");
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 4000 });
      console.log("MongoDB Atlas Connected!");
      await seedAssessments();
      return;
    } catch (err) {
      console.warn("MongoDB Atlas connection failed:", err.message);
      console.log("Falling back to In-Memory MongoDB Server...");
    }
  }

  try {
    const mongoServer = await MongoMemoryServer.create({ binary: { version: "5.0.26" } });
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
    console.log("MongoDB Connected via In-Memory Server:", mongoUri);
    await seedAssessments();
  } catch (err) {
    console.error("Failed to connect to In-Memory MongoDB Server:", err);
  }
};

connectDB();

// Test Route
app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Server Start
app.listen(process.env.PORT || 5000, () => {
  console.log("Server running on port 5000");
});
