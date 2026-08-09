const { GoogleGenerativeAI } = require("@google/generative-ai");

// Heuristic keyword lists for fallback parser
const SKILL_KEYWORDS = [
  "javascript", "typescript", "python", "java", "c++", "c#", "ruby", "php", "go", "rust", "swift", "kotlin",
  "react", "angular", "vue", "next.js", "nuxt", "svelte", "jquery", "bootstrap", "tailwind",
  "node", "express", "django", "flask", "fastapi", "spring", "asp.net", "laravel",
  "mongodb", "postgresql", "mysql", "sqlite", "redis", "cassandra", "dynamodb", "sql", "nosql",
  "aws", "azure", "gcp", "docker", "kubernetes", "git", "ci/cd", "graphql", "rest api", "testing",
  "machine learning", "deep learning", "nlp", "computer vision", "data science", "html", "css"
];

const ROLE_KEYWORDS = [
  "frontend", "backend", "full stack", "mobile", "ios", "android", "devops", "cloud",
  "data scientist", "data engineer", "qa engineer", "software engineer", "developer", "architect"
];

// Heuristic Fallback Matcher
function heuristicResumeParse(text) {
  const normalizedText = text.toLowerCase();
  
  // Extract Name (Fallback: find first capitalized line or default)
  let name = "Parsed Applicant";
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length > 0) {
    name = lines[0];
  }

  // Extract Skills
  const skills = [];
  SKILL_KEYWORDS.forEach(skill => {
    if (new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(normalizedText)) {
      skills.push(skill.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
    }
  });

  // Extract Education
  let education = "Not Specified";
  const eduRegex = /(bachelor|master|phd|b\.s|m\.s|degree|university|college|b\.tech|m\.tech)\b/i;
  const eduMatch = eduRegex.exec(normalizedText);
  if (eduMatch) {
    // find the line containing this match
    const matchingLine = lines.find(l => l.toLowerCase().includes(eduMatch[1].toLowerCase()));
    if (matchingLine) education = matchingLine;
  }

  // Extract Experience
  let experience = "Entry Level";
  const expRegex = /(\d+)\+?\s*years?\s*of?\s*experience/i;
  const expMatch = expRegex.exec(normalizedText);
  if (expMatch) {
    experience = `${expMatch[1]}+ Years Experience`;
  } else if (/senior|lead|principal/i.test(normalizedText)) {
    experience = "Senior Level";
  } else if (/mid|intermediate/i.test(normalizedText)) {
    experience = "Mid Level";
  }

  return {
    name,
    education,
    skills,
    experience,
    projects: "Various Projects parsed",
    certifications: "Self-certified/Verified qualifications"
  };
}

function heuristicMatch(resumeText, job) {
  const text = resumeText.toLowerCase();
  const title = (job.title || "").toLowerCase();
  const desc = (job.description || "").toLowerCase();
  
  const matchedSkills = [];
  const missingSkills = [];
  const relevantExperience = [];
  const strengths = [];
  const potentialGaps = [];

  // Match skills
  SKILL_KEYWORDS.forEach(skill => {
    const hasResume = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);
    const hasJob = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(title + " " + desc);
    
    if (hasJob) {
      if (hasResume) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }
  });

  // Strengths & Gaps
  if (matchedSkills.length > 0) {
    strengths.push(`Matches essential tools: ${matchedSkills.slice(0, 3).join(", ")}`);
  }
  if (missingSkills.length > 0) {
    potentialGaps.push(`Missing core skills: ${missingSkills.slice(0, 3).join(", ")}`);
  }

  // Calculate Match Score
  let score = 50; // base score
  if (matchedSkills.length > 0) score += (matchedSkills.length / (matchedSkills.length + missingSkills.length)) * 40;
  
  // Title matching check
  let roleMatch = false;
  ROLE_KEYWORDS.forEach(role => {
    if (title.includes(role) && text.includes(role)) {
      roleMatch = true;
    }
  });
  if (roleMatch) {
    score += 10;
    relevantExperience.push("Role background aligns with " + job.title);
  }

  score = Math.min(Math.round(score), 100);

  return {
    score,
    matchedSkills: matchedSkills.map(s => s.toUpperCase()),
    missingSkills: missingSkills.map(s => s.toUpperCase()),
    relevantExperience,
    strengths,
    potentialGaps
  };
}

// Service Export
const aiService = {
  async parseResumeText(text) {
    if (!text || text.trim().length === 0) {
      throw new Error("Resume text is empty");
    }

    if (process.env.GEMINI_API_KEY) {
      try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `
          Analyze the following raw text from a PDF resume and extract structure in JSON format.
          Return ONLY valid JSON. Do not include markdown code block characters like \`\`\`json.
          
          Required JSON Structure:
          {
            "name": "Candidate Name",
            "education": "Highest Education Qualification",
            "skills": ["Skill 1", "Skill 2", ...],
            "experience": "Brief summary of experience",
            "projects": "Brief summary of key projects",
            "certifications": "Brief summary of certifications"
          }

          Resume Text:
          ${text}
        `;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text().trim();
        // Strip markdown backticks if returned
        const cleaned = responseText.replace(/```json|```/g, "").trim();
        return JSON.parse(cleaned);
      } catch (err) {
        console.warn("Gemini API resume parsing error, falling back to heuristics:", err.message);
      }
    }

    return heuristicResumeParse(text);
  },

  async matchResumeToJob(resumeText, job) {
    if (process.env.GEMINI_API_KEY) {
      try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `
          Compare the applicant's resume with the job requirements and output screening results in JSON format.
          Return ONLY valid JSON. Do not include markdown code block characters.
          
          Required JSON Structure:
          {
            "score": 85, // integer 0-100 match score
            "matchedSkills": ["REACT", "NODE"],
            "missingSkills": ["DOCKER"],
            "relevantExperience": ["2+ years in full stack engineering"],
            "strengths": ["Strong frontend matching", "Strong portfolio"],
            "potentialGaps": ["No devops experience"]
          }

          Job Title: ${job.title}
          Job Description: ${job.description}

          Applicant Resume:
          ${resumeText}
        `;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text().trim();
        const cleaned = responseText.replace(/```json|```/g, "").trim();
        return JSON.parse(cleaned);
      } catch (err) {
        console.warn("Gemini API match evaluation error, falling back to heuristics:", err.message);
      }
    }

    return heuristicMatch(resumeText, job);
  },

  async getJobRecommendations(candidateProfile, jobs) {
    // Generate matches for all active jobs
    const recommendations = [];
    
    for (const job of jobs) {
      const resumeText = [
        candidateProfile.skills ? candidateProfile.skills.join(" ") : "",
        candidateProfile.experience || "",
        candidateProfile.preferredRole || "",
        candidateProfile.preferredLocation || ""
      ].join(" ");
      
      const matchDetails = heuristicMatch(resumeText, job);
      
      // Compute matching reason explanation
      const reasons = [];
      if (matchDetails.matchedSkills.length > 0) {
        reasons.push(`Matching skills: ${matchDetails.matchedSkills.slice(0, 3).join(", ").toLowerCase()}`);
      }
      if (job.location && candidateProfile.preferredLocation && 
          job.location.toLowerCase().includes(candidateProfile.preferredLocation.toLowerCase())) {
        reasons.push("Preferred location match");
      }
      if (job.title && candidateProfile.preferredRole &&
          job.title.toLowerCase().includes(candidateProfile.preferredRole.toLowerCase())) {
        reasons.push("Matching preferred role");
      }

      recommendations.push({
        jobId: job._id,
        matchPercentage: matchDetails.score,
        explanation: reasons.join(". ") || "Relevant tech opportunity matching your profile."
      });
    }

    // Sort by match percentage descending
    return recommendations.sort((a, b) => b.matchPercentage - a.matchPercentage);
  }
};

module.exports = aiService;
