import { useState, useEffect, useRef } from "react";

function Dashboard({ onLogout }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [userProfile, setUserProfile] = useState(null);

  // Tab management: "jobs" | "recommendations" | "assessments" | "interviews" | "profile"
  const [activeTab, setActiveTab] = useState("jobs");

  // Form state for recruiters creating jobs
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [salary, setSalary] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [description, setDescription] = useState("");
  const [publishing, setPublishing] = useState(false);

  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  // Upcoming Interviews State
  const [interviews, setInterviews] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  
  // Schedule Interview Form Fields
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [interviewType, setInterviewType] = useState("Online");
  const [interviewLink, setInterviewLink] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");
  const [scheduling, setScheduling] = useState(false);

  // Assessments State
  const [assessments, setAssessments] = useState([]);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [assessmentAnswers, setAssessmentAnswers] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [assessmentTimeRemaining, setAssessmentTimeRemaining] = useState(0);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [completedAssessments, setCompletedAssessments] = useState([]);
  const timerRef = useRef(null);

  // AI Recommendations State
  const [recommendations, setRecommendations] = useState([]);

  // AI Screening Match Scores (Indexed by Application ID)
  const [screeningResults, setScreeningResults] = useState({});
  const [loadingScreening, setLoadingScreening] = useState({});

  // Applicant Verified assessment scores (Indexed by Candidate ID)
  const [candidateAssessmentScores, setCandidateAssessmentScores] = useState({});

  // Resume Upload State
  const [uploadingResume, setUploadingResume] = useState(false);
  const fileInputRef = useRef(null);

  // User Profile Fields Form (Edit Mode)
  const [profileSkills, setProfileSkills] = useState("");
  const [profileEducation, setProfileEducation] = useState("");
  const [profileExperience, setProfileExperience] = useState("");
  const [profileRole, setProfileRole] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilterType, setSelectedFilterType] = useState("All");

  // Applied job IDs tracker for instant visual state feedback
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [toastMessage, setToastMessage] = useState("");

  const isRecruiter = userProfile?.role?.toLowerCase() === "recruiter";

  // Helper HSL Gradients for dynamic company logos
  const getAvatarGradient = (str) => {
    const safeStr = str || "";
    const hash = safeStr.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const hues = [
      "from-indigo-500 to-indigo-600",
      "from-blue-500 to-blue-600",
      "from-emerald-500 to-emerald-600",
      "from-purple-500 to-purple-600",
      "from-amber-500 to-amber-600"
    ];
    return hues[hash % hues.length];
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    };
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  // --------------------------------------------------
  // 📥 API Fetch Handlers
  // --------------------------------------------------
  const fetchJobs = async () => {
    setLoadingJobs(true);
    try {
      const response = await fetch("http://localhost:5000/api/jobs");
      const data = await response.json();
      setJobs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching listings:", error);
    } finally {
      setLoadingJobs(false);
    }
  };

  const triggerAIScreening = async (applicationId) => {
    setLoadingScreening(prev => ({ ...prev, [applicationId]: true }));
    try {
      const response = await fetch(`http://localhost:5000/api/resume/screen/${applicationId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setScreeningResults(prev => ({ ...prev, [applicationId]: data }));
      }
    } catch (error) {
      console.error("Error trigger AI match:", error);
    } finally {
      setLoadingScreening(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  const fetchRecruiterApplications = async (recruiterId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/applications/recruiter/${recruiterId}`);
      if (response.ok) {
        const data = await response.json();
        setApplications(Array.isArray(data) ? data : []);
        // Automatically fetch candidate match scores
        data.forEach(app => {
          triggerAIScreening(app._id);
          fetchCandidateAssessmentResults(app.applicant?._id || app.applicant?.id);
        });
      }
    } catch (error) {
      console.error("Error fetching applications:", error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/notifications", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const fetchInterviews = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/interviews", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setInterviews(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error fetching interviews:", error);
    }
  };

  const fetchAssessments = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/assessments", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setAssessments(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error fetching assessments:", error);
    }
  };

  const fetchCompletedAssessments = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/assessments/results", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setCompletedAssessments(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error completed assessments:", error);
    }
  };

  const fetchCandidateAssessmentResults = async (candidateId) => {
    if (!candidateId) return;
    try {
      const response = await fetch(`http://localhost:5000/api/assessments/results/candidate/${candidateId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setCandidateAssessmentScores(prev => ({
          ...prev,
          [candidateId]: Array.isArray(data) ? data : []
        }));
      }
    } catch (error) {
      console.error("Error fetching candidate assessments:", error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/resume/recommendations", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setRecommendations(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error fetching recommendations:", error);
    }
  };

  // Declare auto-submit helper early to satisfy block scope references
  const submitAssessmentAuto = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    handleSubmitAssessment();
  };

  const handleSubmitAssessment = async () => {
    if (!activeAssessment) return;
    try {
      const response = await fetch(`http://localhost:5000/api/assessments/${activeAssessment._id}/submit`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ answers: assessmentAnswers })
      });

      if (response.ok) {
        const data = await response.json();
        setAssessmentResult(data);
        showToast("🎓 Assessment submitted successfully!");
        fetchCompletedAssessments();
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error submitting assessment:", error);
    }
  };

  // Timer effect for Skill Assessments
  useEffect(() => {
    if (activeAssessment && assessmentTimeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setAssessmentTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            submitAssessmentAuto();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeAssessment, assessmentTimeRemaining]);

  // Load User Data & Fetch Feed Items
  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payloadBase64 = token.split(".")[1];
        const decodedPayload = JSON.parse(atob(payloadBase64));
        setUserProfile(decodedPayload);

        // Prefill profile edit fields
        if (decodedPayload.skills) setProfileSkills(decodedPayload.skills.join(", "));
        if (decodedPayload.education) setProfileEducation(decodedPayload.education);
        if (decodedPayload.experience) setProfileExperience(decodedPayload.experience);
        if (decodedPayload.preferredRole) setProfileRole(decodedPayload.preferredRole);
        if (decodedPayload.preferredLocation) setProfileLocation(decodedPayload.preferredLocation);

        fetchNotifications();
        fetchInterviews();
        fetchAssessments();

        if (decodedPayload.role?.toLowerCase() === "recruiter") {
          fetchRecruiterApplications(decodedPayload.userId || decodedPayload.id);
        } else {
          fetchCompletedAssessments();
          fetchRecommendations();
        }
      } catch (error) {
        console.error("Failed to decode session token:", error);
      }
    }
    fetchJobs();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  // --------------------------------------------------
  // 🧠 AI Features & Actions
  // --------------------------------------------------


  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("resume", file);

    setUploadingResume(true);
    showToast("Processing resume using AI. Please wait...");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/resume/upload", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (response.ok) {
        showToast("✨ Resume processed! Profile skills updated successfully.");
        if (data.user) {
          setProfileSkills(data.user.skills?.join(", ") || "");
          setProfileEducation(data.user.education || "");
          setProfileExperience(data.user.experience || "");
        }
        fetchRecommendations();
        fetchNotifications();
      } else {
        showToast(`⚠️ ${data.message || "Failed to process resume."}`);
      }
    } catch (error) {
      console.error("Resume process error:", error);
      showToast("⚠️ Network error uploading resume.");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);

    try {
      const response = await fetch("http://localhost:5000/api/resume/profile", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          skills: profileSkills,
          education: profileEducation,
          experience: profileExperience,
          preferredRole: profileRole,
          preferredLocation: profileLocation
        })
      });

      const data = await response.json();
      if (response.ok) {
        showToast("✨ Profile updated successfully!");
        fetchRecommendations();
      } else {
        showToast(`⚠️ ${data.message}`);
      }
    } catch (error) {
      console.error("Profile update error:", error);
    } finally {
      setUpdatingProfile(false);
    }
  };

  // --------------------------------------------------
  // 📅 Notification Actions
  // --------------------------------------------------
  const handleMarkAsRead = async (id) => {
    try {
      const response = await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: "PUT",
        headers: getAuthHeaders()
      });
      if (response.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error marking read:", error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/notifications/read-all", {
        method: "PUT",
        headers: getAuthHeaders()
      });
      if (response.ok) {
        fetchNotifications();
        showToast("All notifications marked as read.");
      }
    } catch (error) {
      console.error("Error marking all read:", error);
    }
  };

  // --------------------------------------------------
  // 📝 Job & Application Actions
  // --------------------------------------------------
  const handleCreateJob = async (e) => {
    e.preventDefault();
    setPublishing(true);
    const activeUserId = userProfile?.userId || userProfile?.id || "65f1c2b3e4b0c23a4d567890";

    try {
      const response = await fetch("http://localhost:5000/api/jobs/create", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title,
          company,
          location,
          salary,
          jobType,
          description,
          postedBy: activeUserId
        })
      });

      if (response.ok) {
        setTitle(""); setCompany(""); setLocation(""); setSalary(""); setJobType("Full-time"); setDescription("");
        showToast("✨ New job listing published successfully!");
        fetchJobs();
      } else {
        const errData = await response.json();
        showToast(`⚠️ ${errData.message || "Failed to publish job."}`);
      }
    } catch (error) {
      console.error("Error creating job:", error);
      showToast("⚠️ Network error creating job.");
    } finally {
      setPublishing(false);
    }
  };

  const handleApplyJob = async (jobId, jobTitle, companyName) => {
    const activeUserId = userProfile?.userId || userProfile?.id;
    if (!activeUserId) return showToast("⚠️ Please log in to apply!");

    try {
      const response = await fetch("http://localhost:5000/api/applications/apply", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ jobId, applicantId: activeUserId })
      });

      const data = await response.json();
      if (response.ok) {
        setAppliedJobIds(prev => new Set([...prev, jobId]));
        showToast(`🎉 Applied for ${jobTitle} at ${companyName}!`);
        fetchNotifications();
      } else {
        showToast(`ℹ️ ${data.message || "Could not apply."}`);
      }
    } catch (error) {
      console.error("Error applying:", error);
      showToast("⚠️ Network error submitting application.");
    }
  };

  const handleUpdateStatus = async (applicationId, status) => {
    try {
      const response = await fetch(`http://localhost:5000/api/applications/status/${applicationId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        showToast(`Candidate successfully ${status.toLowerCase()}!`);
        fetchRecruiterApplications(userProfile.userId || userProfile.id);
      }
    } catch (error) {
      console.error("Error status update:", error);
    }
  };

  // --------------------------------------------------
  // 📅 Scheduling Handlers
  // --------------------------------------------------
  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    setScheduling(true);
    const combinedDateTime = `${interviewDate}T${interviewTime}`;

    try {
      const response = await fetch("http://localhost:5000/api/interviews", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          jobId: selectedApplication.job?._id || selectedApplication.job?.id || selectedApplication.job,
          candidateId: selectedApplication.applicant?._id || selectedApplication.applicant?.id || selectedApplication.applicant,
          dateTime: combinedDateTime,
          type: interviewType,
          locationOrLink: interviewLink,
          notes: interviewNotes
        })
      });

      const data = await response.json();
      if (response.ok) {
        showToast("🎉 Interview scheduled successfully!");
        setInterviewDate(""); setInterviewTime(""); setInterviewLink(""); setInterviewNotes("");
        setShowScheduleModal(false);
        fetchInterviews();
      } else {
        showToast(`⚠️ ${data.message}`);
      }
    } catch (error) {
      console.error("Error scheduling:", error);
      showToast("⚠️ Conflict or network scheduling error.");
    } finally {
      setScheduling(false);
    }
  };

  const handleUpdateInterview = async (id, status) => {
    try {
      const response = await fetch(`http://localhost:5000/api/interviews/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        showToast(`Interview status updated to ${status}!`);
        fetchInterviews();
      }
    } catch (error) {
      console.error("Error updating interview:", error);
    }
  };

  const startAssessment = (assessment) => {
    setActiveAssessment(assessment);
    setAssessmentAnswers(new Array(assessment.questions.length).fill(null));
    setCurrentQuestionIndex(0);
    setAssessmentTimeRemaining(assessment.durationMinutes * 60);
    setAssessmentResult(null);
  };

  const selectAssessmentAnswer = (index) => {
    const newAnswers = [...assessmentAnswers];
    newAnswers[currentQuestionIndex] = index; // update current index selection
    setAssessmentAnswers(newAnswers);
  };

  const filteredJobs = jobs.filter((job) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      (job.title && job.title.toLowerCase().includes(query)) ||
      (job.company && job.company.toLowerCase().includes(query)) ||
      (job.location && job.location.toLowerCase().includes(query));
    const matchesType = selectedFilterType === "All" || job.jobType === selectedFilterType;
    return matchesSearch && matchesType;
  });

  // Unread Notification calculations
  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-700 font-['Plus_Jakarta_Sans',sans-serif] bg-mesh selection:bg-indigo-500/10">
      
      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3.5 bg-slate-900 text-white rounded-2xl shadow-xl flex items-center gap-3 text-sm font-semibold animate-bounce">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modern Glassmorphic Top Bar */}
      <header className="sticky top-0 z-40 glass-nav shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-600 flex items-center justify-center shadow-md shadow-indigo-600/15">
              <span className="text-xl font-black text-white tracking-wider">JV</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-slate-900">JobVerse</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-full uppercase tracking-wider">PRO</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">Modern Career Network & Recruitment Engine</p>
            </div>
          </div>

          {/* Nav Controls & Profile / Notification Bell */}
          <div className="flex items-center gap-4">
            
            {/* IN-APP NOTIFICATIONS BELL */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                className="h-10 w-10 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center justify-center text-lg relative cursor-pointer transition-colors"
              >
                🔔
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center shadow-md ring-2 ring-white">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {showNotificationsDropdown && (
                <div className="absolute right-0 mt-3 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 animate-fade-in max-h-96 overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 mb-3">
                    <span className="font-bold text-slate-800 text-sm">Notifications ({unreadNotificationsCount})</span>
                    {unreadNotificationsCount > 0 && (
                      <button 
                        onClick={handleMarkAllRead}
                        className="text-xs text-indigo-600 hover:underline bg-transparent border-none font-semibold cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No notifications yet.</p>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n._id}
                          onClick={() => handleMarkAsRead(n._id)}
                          className={`p-3 rounded-xl border transition-all text-left cursor-pointer ${
                            n.isRead 
                              ? "bg-slate-50/50 border-slate-100 text-slate-500" 
                              : "bg-indigo-50/30 border-indigo-100 text-slate-800 hover:bg-indigo-50/50"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="font-bold text-xs">{n.title}</span>
                            {!n.isRead && <span className="h-1.5 w-1.5 bg-indigo-600 rounded-full shrink-0 mt-1"></span>}
                          </div>
                          <p className="text-[11px] mt-0.5 leading-snug">{n.message}</p>
                          <span className="text-[9px] text-slate-400 block mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar Badge */}
            {userProfile && (
              <div className="hidden md:flex items-center gap-3 pl-4 border-l border-slate-200">
                <div className="h-9 w-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-indigo-600 font-bold text-sm">
                  {(userProfile.name || userProfile.email || "U").charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-800">{userProfile.name || "Active Account"}</p>
                  <p className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider">
                    {isRecruiter ? "Recruiter" : "Job Seeker"}
                  </p>
                </div>
              </div>
            )}

            <button 
              onClick={onLogout}
              className="px-4 py-2 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-xl text-xs font-bold transition-all duration-200 border border-slate-200 hover:border-rose-200 cursor-pointer shadow-sm active:scale-95"
            >
              Sign Out 🚪
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-10">
        
        {/* 🚀 Clean Hero Banner & Quick Search */}
        <div className="mb-12 relative rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-md p-8 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left Content */}
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                Connected Pipeline Ecosystem
              </div>
              
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Empowering next-gen <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">tech careers</span>.
              </h2>
              
              <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-xl font-normal">
                Discover match percentage ratings using AI evaluations, take assessments for verified skill badges, and coordinate interview pipelines directly.
              </p>
            </div>

            {/* Right Picture Box */}
            <div className="md:col-span-5 flex justify-center">
              <img 
                src="/hero_career_art.jpg" 
                alt="Career Success" 
                className="w-full max-h-56 md:max-h-64 object-cover rounded-2xl shadow-md border border-slate-100" 
              />
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-8 border-t border-slate-100">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-xs text-slate-500 font-bold block">Total Openings</span>
              <span className="text-lg font-extrabold text-slate-800 mt-0.5 block">{jobs.length} Jobs</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-xs text-slate-500 font-bold block">Remote Friendly</span>
              <span className="text-lg font-extrabold text-indigo-600 mt-0.5 block">
                {jobs.filter(j => j.jobType === "Remote" || j.location?.toLowerCase().includes("remote")).length} Roles
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-xs text-slate-500 font-bold block">Candidate Pool</span>
              <span className="text-lg font-extrabold text-purple-600 mt-0.5 block">2,400+</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <span className="text-xs text-slate-500 font-bold block">Verified Companies</span>
              <span className="text-lg font-extrabold text-emerald-600 mt-0.5 block">180+</span>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs Selector */}
        <div className="flex border-b border-slate-200 mb-8 overflow-x-auto gap-4">
          <button 
            onClick={() => setActiveTab("jobs")} 
            className={`pb-4 px-2 text-sm font-bold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === "jobs" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
          >
            💼 Job Search Feed
          </button>
          
          {!isRecruiter && (
            <>
              <button 
                onClick={() => setActiveTab("recommendations")} 
                className={`pb-4 px-2 text-sm font-bold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === "recommendations" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              >
                ✨ Recommended For You
              </button>
              <button 
                onClick={() => setActiveTab("assessments")} 
                className={`pb-4 px-2 text-sm font-bold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === "assessments" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              >
                🎓 Skill Assessments
              </button>
            </>
          )}

          <button 
            onClick={() => setActiveTab("interviews")} 
            className={`pb-4 px-2 text-sm font-bold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === "interviews" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
          >
            📅 Interviews Pipeline
          </button>

          {!isRecruiter && (
            <button 
              onClick={() => setActiveTab("profile")} 
              className={`pb-4 px-2 text-sm font-bold border-b-2 cursor-pointer transition-all whitespace-nowrap ${activeTab === "profile" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
            >
              👤 Profile & Resume
            </button>
          )}
        </div>

        {/* --------------------------------------------------
            TAB: JOBS & RECRUITER APPLICANTS
            -------------------------------------------------- */}
        {activeTab === "jobs" && (
          <div className={`grid grid-cols-1 ${isRecruiter ? "lg:grid-cols-3" : "grid-cols-1"} gap-8 items-start`}>
            
            {/* RECRUITER PANEL */}
            {isRecruiter && (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm sticky top-28 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 pb-3 border-b border-slate-100 flex items-center gap-2">
                    📢 Post New Opening
                  </h3>
                  <form onSubmit={handleCreateJob} className="space-y-4 mt-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Job Title</label>
                      <input type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="Lead Frontend Architect" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-indigo-500" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Company Name</label>
                      <input type="text" required value={company} onChange={e => setCompany(e.target.value)} placeholder="Stripe, Vercel" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-indigo-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Location</label>
                        <input type="text" required value={location} onChange={e => setLocation(e.target.value)} placeholder="Remote / SF" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-indigo-500" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Salary</label>
                        <input type="text" value={salary} onChange={e => setSalary(e.target.value)} placeholder="$140k - $160k" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-indigo-500" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Job Type</label>
                      <select value={jobType} onChange={e => setJobType(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none cursor-pointer">
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Remote">Remote</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Description</label>
                      <textarea placeholder="Outline requirements..." required rows="4" value={description} onChange={e => setDescription(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:bg-white focus:border-indigo-500 resize-none" />
                    </div>
                    <button type="submit" disabled={publishing} className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-xs cursor-pointer transform active:scale-98">
                      {publishing ? "Publishing..." : "Publish Job Opening ✨"}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* JOB FEED OR RECRUITER APPLICANT PIPELINE */}
            <div className={`${isRecruiter ? "lg:col-span-2" : "w-full"} space-y-8`}>
              
              {/* Recruiter Active Applicant Pipeline */}
              {isRecruiter && (
                <div>
                  <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                    📬 Received Applications ({applications.length})
                  </h3>

                  <div className="space-y-4">
                    {applications.length === 0 ? (
                      <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
                        <p className="text-slate-400 text-xs">No applicant profiles in queue yet.</p>
                      </div>
                    ) : (
                      applications.map((app) => {
                        const screening = screeningResults[app._id];
                        const loading = loadingScreening[app._id];
                        const verifiedScores = candidateAssessmentScores[app.applicant?._id || app.applicant?.id] || [];

                        return (
                          <div key={app._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
                            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                              <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
                                  {(app.applicant?.name || "A").charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <h4 className="text-base font-bold text-slate-900">{app.applicant?.name}</h4>
                                  <p className="text-xs text-slate-500">{app.applicant?.email}</p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 rounded-full text-[10px] font-bold">
                                  Target: {app.job?.title}
                                </span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  app.status === "Shortlisted" 
                                    ? "bg-emerald-50 text-emerald-600 border border-emerald-200" 
                                    : app.status === "Rejected"
                                    ? "bg-rose-50 text-rose-600 border border-rose-200"
                                    : "bg-indigo-50 text-indigo-600 border border-indigo-200"
                                }`}>
                                  {app.status}
                                </span>
                              </div>
                            </div>

                            {/* Verified Assessment Badges */}
                            {verifiedScores.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Verified Badges:</span>
                                {verifiedScores.map(score => (
                                  <span key={score._id} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${score.passed ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                    🎓 {score.assessment?.category}: {score.score}% ({score.passed ? "Passed" : "Failed"})
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Candidate Skills & Experience Profile Details */}
                            <div className="text-xs grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                              <div>
                                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[9px] mb-0.5">Reported Skills</span>
                                <p className="text-slate-700 font-semibold">{app.applicant?.skills?.join(", ") || "None listed"}</p>
                              </div>
                              <div>
                                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[9px] mb-0.5">Education & Experience</span>
                                <p className="text-slate-700 font-semibold">
                                  {app.applicant?.education || "N/A"} • {app.applicant?.experience || "N/A"}
                                </p>
                              </div>
                            </div>

                            {/* AI RESUME SCREENING MATCH PANEL */}
                            <div className="pt-4 border-t border-slate-100">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                  🤖 AI Match Score & Analysis
                                </span>
                                {loading && <span className="text-xs text-indigo-600 animate-pulse">Running screening analysis...</span>}
                              </div>

                              {screening ? (
                                <div className="space-y-2 animate-fade-in text-xs">
                                  <div className="flex items-center gap-3">
                                    <div className="h-8 w-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-black text-indigo-600">
                                      {screening.score}%
                                    </div>
                                    <div className="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${screening.score}%` }}></div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-2 border-t border-slate-100">
                                    <div>
                                      <span className="font-bold text-emerald-600 block mb-0.5">Strengths:</span>
                                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600 font-medium">
                                        {screening.strengths?.map((s, i) => <li key={i}>{s}</li>)}
                                      </ul>
                                    </div>
                                    <div>
                                      <span className="font-bold text-amber-600 block mb-0.5">Potential Gaps:</span>
                                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600 font-medium">
                                        {screening.potentialGaps?.map((g, i) => <li key={i}>{g}</li>)}
                                      </ul>
                                    </div>
                                  </div>

                                  <div className="pt-2">
                                    <span className="font-bold text-indigo-600 block">Matching Skills:</span>
                                    <p className="text-slate-600 mt-0.5 font-medium">{screening.matchedSkills?.join(", ") || "None verified"}</p>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-slate-400 italic">No AI parsed resume data. Candidate must upload a PDF resume.</p>
                              )}
                            </div>

                            {/* Recruiter Evaluation Status Controls */}
                            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2 justify-end">
                              <button 
                                onClick={() => handleUpdateStatus(app._id, "Rejected")}
                                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                              >
                                Reject Candidate
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(app._id, "Shortlisted")}
                                className="px-4 py-2 bg-indigo-50 border border-indigo-100 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                              >
                                Shortlist
                              </button>
                              {app.status === "Shortlisted" && (
                                <button 
                                  onClick={() => {
                                    setSelectedApplication(app);
                                    setShowScheduleModal(true);
                                  }}
                                  className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs transition-all cursor-pointer"
                                >
                                  Schedule Interview 📅
                                </button>
                              )}
                            </div>

                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Standard Jobs feed */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    💼 Available Positions Feed ({filteredJobs.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      placeholder="Search title, company, location..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm w-48 sm:w-60"
                    />
                    <select
                      value={selectedFilterType}
                      onChange={(e) => setSelectedFilterType(e.target.value)}
                      className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm cursor-pointer"
                    >
                      <option value="All">All Types</option>
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Contract">Contract</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {loadingJobs ? (
                    <p className="text-xs text-slate-400">Loading listings...</p>
                  ) : filteredJobs.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
                      <p className="text-slate-400 text-xs">No opportunities matches.</p>
                    </div>
                  ) : (
                    filteredJobs.map((job) => {
                      const isApplied = appliedJobIds.has(job._id);
                      return (
                        <div key={job._id} className="bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-lg rounded-3xl p-6 transition-all duration-300 relative overflow-hidden group">
                          <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                            <div className="flex items-start gap-4">
                              <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${getAvatarGradient(job.company)} flex items-center justify-center text-white font-extrabold text-lg shadow-md shrink-0`}>
                                {(job.company || "C").charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight group-hover:text-indigo-600 transition-colors">
                                  {job.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 text-xs font-semibold mt-1">
                                  <span className="text-slate-800 font-bold">{job.company}</span>
                                  <span className="text-slate-300">•</span>
                                  <span>📍 {job.location}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 self-start">
                              <span className="px-3 py-1 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl text-xs font-bold uppercase tracking-wider">
                                {job.jobType || "Full-time"}
                              </span>
                              {job.salary && (
                                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl text-xs font-bold">
                                  💰 {job.salary}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-600 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                            {job.description}
                          </div>

                          {!isRecruiter && (
                            <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
                              <button 
                                onClick={() => handleApplyJob(job._id, job.title, job.company)} 
                                disabled={isApplied}
                                className={`px-6 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer transform active:scale-95 ${
                                  isApplied
                                    ? "bg-emerald-50 border border-emerald-200 text-emerald-600 cursor-default shadow-none"
                                    : "bg-indigo-600 text-white hover:bg-indigo-500"
                                }`}
                              >
                                {isApplied ? "Applied Successfully ✅" : "Apply Instantly 🚀"}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* --------------------------------------------------
            TAB: AI OPPORTUNITIES RECOMMENDATIONS (Job Seeker only)
            -------------------------------------------------- */}
        {activeTab === "recommendations" && !isRecruiter && (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">✨ Recommended for You</h3>
              <p className="text-slate-500 text-sm mt-1">
                AI matches your skills, experience, and preferred roles against all job database entries.
              </p>
            </div>

            <div className="space-y-4">
              {recommendations.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm">
                  <div className="text-3xl mb-2">🤖</div>
                  <h4 className="text-base font-bold text-slate-800">No Recommendations Yet</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Please upload your PDF resume or manually update your skills in the profile tab to generate AI matches.
                  </p>
                </div>
              ) : (
                recommendations.map((rec) => {
                  const job = jobs.find(j => j._id === rec.jobId || j.id === rec.jobId);
                  if (!job) return null;
                  const isApplied = appliedJobIds.has(job._id);

                  return (
                    <div key={rec.jobId} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                      
                      {/* AI Match Badge */}
                      <div className="absolute top-0 right-0 p-4">
                        <span className="px-3 py-1.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-full text-xs font-black">
                          ⚡ {rec.matchPercentage}% Match
                        </span>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${getAvatarGradient(job.company)} flex items-center justify-center text-white font-extrabold text-lg shadow-md shrink-0`}>
                          {(job.company || "C").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mr-28">
                            {job.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 text-xs font-semibold mt-1">
                            <span className="text-slate-800 font-bold">{job.company}</span>
                            <span className="text-slate-300">•</span>
                            <span>📍 {job.location}</span>
                          </div>
                        </div>
                      </div>

                      {/* Matching Explanation */}
                      <div className="mt-4 p-3 bg-indigo-50/30 border border-indigo-100 rounded-2xl text-xs font-bold text-indigo-700 flex items-center gap-2">
                        <span>🤖 AI Reason:</span>
                        <span className="font-semibold text-indigo-900">{rec.explanation}</span>
                      </div>

                      <div className="mt-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-600 text-xs leading-relaxed">
                        {job.description}
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
                        <button 
                          onClick={() => handleApplyJob(job._id, job.title, job.company)} 
                          disabled={isApplied}
                          className={`px-6 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer transform active:scale-95 ${
                            isApplied
                              ? "bg-emerald-50 border border-emerald-200 text-emerald-600 cursor-default shadow-none"
                              : "bg-indigo-600 text-white hover:bg-indigo-500"
                          }`}
                        >
                          {isApplied ? "Applied Successfully ✅" : "Apply Instantly 🚀"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* --------------------------------------------------
            TAB: SKILL ASSESSMENTS (Job Seeker only)
            -------------------------------------------------- */}
        {activeTab === "assessments" && !isRecruiter && (
          <div className="space-y-6">
            
            {/* Active Test Screen */}
            {activeAssessment ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-md space-y-6">
                
                {/* Assessment Header */}
                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Skill Assessment</span>
                    <h3 className="text-xl font-bold text-slate-900">{activeAssessment.title}</h3>
                  </div>

                  {/* Test Timer */}
                  <div className="px-4 py-2 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold flex items-center gap-2">
                    ⏱️ Timer: {Math.floor(assessmentTimeRemaining / 60)}:{(assessmentTimeRemaining % 60).toString().padStart(2, "0")}
                  </div>
                </div>

                {/* Scorecard Result Report Page */}
                {assessmentResult ? (
                  <div className="space-y-6 animate-fade-in">
                    <div className="text-center p-6 bg-slate-50 border border-slate-100 rounded-3xl max-w-sm mx-auto">
                      <div className="text-5xl mb-3">{assessmentResult.result.passed ? "🏆" : "💪"}</div>
                      <h4 className="text-lg font-bold text-slate-900">Assessment Submitted</h4>
                      
                      <div className="mt-4 flex items-center justify-center gap-3">
                        <div className="text-3xl font-extrabold text-indigo-600">{assessmentResult.result.score}%</div>
                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${assessmentResult.result.passed ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'}`}>
                          {assessmentResult.result.passed ? "Passed" : "Failed"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 mt-2 font-medium">
                        Passing score rating is 60%. Verified badges will show on your applications queue.
                      </p>

                      <button
                        onClick={() => {
                          setActiveAssessment(null);
                          setAssessmentResult(null);
                        }}
                        className="mt-6 w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Back to Assessments List
                      </button>
                    </div>

                    {/* Detailed evaluation answers breakdown */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-900 text-sm">Question Feedback Evaluation</h4>
                      {assessmentResult.evaluation.map((q, idx) => (
                        <div key={idx} className={`p-4 rounded-2xl border ${q.isCorrect ? 'bg-emerald-50/20 border-emerald-200' : 'bg-rose-50/20 border-rose-200'}`}>
                          <p className="text-xs font-bold text-slate-800">Q{idx + 1}: {q.questionText}</p>
                          <div className="mt-2 space-y-1">
                            {q.options.map((opt, oIdx) => {
                              const isUserSelect = q.userIndex === oIdx;
                              const isCorrect = q.correctIndex === oIdx;
                              return (
                                <div key={oIdx} className={`p-2 rounded-lg text-xs font-medium flex justify-between ${
                                  isCorrect 
                                    ? 'bg-emerald-500/10 text-emerald-700 font-bold' 
                                    : isUserSelect
                                    ? 'bg-rose-500/10 text-rose-700 font-bold'
                                    : 'text-slate-500'
                                }`}>
                                  <span>{opt}</span>
                                  {isCorrect && <span>Correct Answer</span>}
                                  {isUserSelect && !isCorrect && <span>Your Answer</span>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  // Question panel
                  <div className="space-y-6">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block mb-1">
                        Question {currentQuestionIndex + 1} of {activeAssessment.questions.length}
                      </span>
                      <p className="text-base sm:text-lg font-bold text-slate-800">
                        {activeAssessment.questions[currentQuestionIndex].questionText}
                      </p>
                    </div>

                    <div className="space-y-3">
                      {activeAssessment.questions[currentQuestionIndex].options.map((option, idx) => {
                        const isSelected = assessmentAnswers[currentQuestionIndex] === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => selectAssessmentAnswer(idx)}
                            className={`w-full p-4 rounded-2xl text-left text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm ring-2 ring-indigo-500/20"
                                : "bg-slate-50/50 border-slate-200 text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>

                    {/* Question navigation controls */}
                    <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                        disabled={currentQuestionIndex === 0}
                        className="px-4 py-2 border border-slate-200 text-slate-600 disabled:opacity-30 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        ← Previous
                      </button>

                      {currentQuestionIndex < activeAssessment.questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Next Question →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmitAssessment}
                          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md"
                        >
                          Submit Assessment 🎓
                        </button>
                      )}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              // List assessments
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900">🎓 Verified Skill Assessments</h3>
                  <p className="text-slate-500 text-sm mt-1">
                    Take testing modules to earn verified talent badges for your profile pipelines.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {assessments.map((test) => {
                    const prevResult = completedAssessments.find(c => c.assessment?._id === test._id || c.assessment?.id === test._id || c.assessment === test._id);
                    return (
                      <div key={test._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between gap-6">
                        <div className="space-y-2">
                          <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{test.category}</span>
                          <h4 className="text-lg font-bold text-slate-900">{test.title}</h4>
                          <p className="text-xs text-slate-400 font-medium">⏱️ Duration limit: {test.durationMinutes} Minutes</p>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                          {prevResult ? (
                            <div className="flex justify-between items-center bg-slate-50 border border-slate-100 p-3 rounded-2xl">
                              <div>
                                <span className="text-[9px] uppercase font-bold text-slate-400 block">Best Score</span>
                                <span className="text-sm font-extrabold text-slate-800">{prevResult.score}%</span>
                              </div>
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${prevResult.passed ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'}`}>
                                {prevResult.passed ? "Passed" : "Failed"}
                              </span>
                            </div>
                          ) : (
                            <button
                              onClick={() => startAssessment(test)}
                              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs cursor-pointer shadow-sm text-center block"
                            >
                              Begin Assessment 🚀
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        )}

        {/* --------------------------------------------------
            TAB: INTERVIEWS PIPELINE
            -------------------------------------------------- */}
        {activeTab === "interviews" && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">📅 Interviews Pipeline</h3>
              <p className="text-slate-500 text-sm mt-1">
                Active scheduling pipeline tracking online, phone, and offline candidate assessments.
              </p>
            </div>

            <div className="space-y-4">
              {interviews.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm">
                  <p className="text-slate-400 text-xs">No scheduled interviews currently.</p>
                </div>
              ) : (
                interviews.map((int) => (
                  <div key={int._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          {int.type} Interview
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          int.status === "Cancelled" 
                            ? "bg-rose-50 text-rose-600 border border-rose-200" 
                            : "bg-indigo-50 text-indigo-600 border border-indigo-200"
                        }`}>
                          {int.status}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-slate-800">
                        {int.job?.title || "Position Opening"} • <span className="font-semibold text-slate-500">{int.job?.company}</span>
                      </h4>

                      <p className="text-xs text-slate-400 font-medium">
                        Candidate: <strong>{int.candidate?.name}</strong> ({int.candidate?.email})
                      </p>

                      <div className="text-xs text-slate-500 font-semibold space-y-1 pt-1">
                        <div>📅 Date & Time: {new Date(int.dateTime).toLocaleString()}</div>
                        <div>🔗 Link/Location: <a href={int.locationOrLink} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">{int.locationOrLink}</a></div>
                        {int.notes && <div className="font-normal text-slate-500 mt-1 italic">Note: "{int.notes}"</div>}
                      </div>
                    </div>

                    {isRecruiter && int.status !== "Cancelled" && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateInterview(int._id, "Cancelled")}
                          className="px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --------------------------------------------------
            TAB: PROFILE & RESUME AI EXTRATION (Job Seeker only)
            -------------------------------------------------- */}
        {activeTab === "profile" && !isRecruiter && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            
            {/* AI Resume Upload Box */}
            <div className="glass-card rounded-3xl p-6 border border-slate-200 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  🤖 Resume Screening Parser
                </h3>
                <p className="text-slate-500 text-xs mt-1">
                  Upload a PDF resume. AI will scan text, extract details, and autofill profile data.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 text-center">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleResumeUpload} 
                  accept="application/pdf" 
                  className="hidden" 
                />
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingResume}
                  className="w-full py-6 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/10 hover:bg-indigo-50/20 text-slate-600 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  <span className="text-3xl">📄</span>
                  <span className="text-xs font-bold">
                    {uploadingResume ? "AI Parsing Resume..." : "Upload PDF Resume (5MB max)"}
                  </span>
                </button>
              </div>
            </div>

            {/* Profile fields Form */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 pb-3 border-b border-slate-100 mb-6">
                👤 Candidate Profile Details
              </h3>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Skills (Comma separated list)
                  </label>
                  <input 
                    type="text" 
                    value={profileSkills} 
                    onChange={e => setProfileSkills(e.target.value)} 
                    placeholder="React, Node.js, SQL, Docker, Python" 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-indigo-500" 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                      Preferred Job Role
                    </label>
                    <input 
                      type="text" 
                      value={profileRole} 
                      onChange={e => setProfileRole(e.target.value)} 
                      placeholder="Senior Full Stack Engineer" 
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-indigo-500" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                      Preferred Location
                    </label>
                    <input 
                      type="text" 
                      value={profileLocation} 
                      onChange={e => setProfileLocation(e.target.value)} 
                      placeholder="Remote / SF" 
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-indigo-500" 
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Education Summary
                  </label>
                  <input 
                    type="text" 
                    value={profileEducation} 
                    onChange={e => setProfileEducation(e.target.value)} 
                    placeholder="BS in Computer Science, Stanford University" 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-indigo-500" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                    Experience Summary
                  </label>
                  <textarea 
                    value={profileExperience} 
                    onChange={e => setProfileExperience(e.target.value)} 
                    placeholder="3+ Years software engineer building enterprise SaaS React backends..." 
                    rows="4" 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-indigo-500 resize-none" 
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={updatingProfile} 
                  className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-xs cursor-pointer shadow-sm active:scale-98 disabled:opacity-50"
                >
                  {updatingProfile ? "Saving Details..." : "Save Profile Details ✨"}
                </button>
              </form>
            </div>
          </div>
        )}

      </main>

      {/* --------------------------------------------------
          MODAL: RECRUITER SCHEDULE INTERVIEW MODAL
          -------------------------------------------------- */}
      {showScheduleModal && selectedApplication && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative animate-scale-up">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Schedule Interview Pipeline</h3>
            <p className="text-xs text-slate-400 font-medium mb-6">
              Scheduling for <strong>{selectedApplication.applicant?.name}</strong> targeting the <strong>{selectedApplication.job?.title}</strong> role.
            </p>

            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Select Date</label>
                  <input 
                    type="date" 
                    required 
                    value={interviewDate} 
                    onChange={e => setInterviewDate(e.target.value)} 
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:bg-white" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Select Time</label>
                  <input 
                    type="time" 
                    required 
                    value={interviewTime} 
                    onChange={e => setInterviewTime(e.target.value)} 
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:bg-white" 
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Interview Type</label>
                <select 
                  value={interviewType} 
                  onChange={e => setInterviewType(e.target.value)} 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="Online">Online Video Call</option>
                  <option value="Phone">Phone Assessment</option>
                  <option value="Offline">Offline / On-Site</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Meeting Link or Office Location</label>
                <input 
                  type="text" 
                  required 
                  value={interviewLink} 
                  onChange={e => setInterviewLink(e.target.value)} 
                  placeholder="https://meet.google.com/abc-defg-hij" 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:bg-white" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Instructions / Notes for Candidate</label>
                <textarea 
                  value={interviewNotes} 
                  onChange={e => setInterviewNotes(e.target.value)} 
                  placeholder="Prepare a 5-min walk-through of your portfolio systems..." 
                  rows="3" 
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:bg-white resize-none" 
                />
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button" 
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={scheduling}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md"
                >
                  {scheduling ? "Scheduling..." : "Confirm Schedule 📅"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Dashboard;