import { useState, useEffect } from "react";

function Dashboard({ onLogout }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [salary, setSalary] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [description, setDescription] = useState("");
  const [userProfile, setUserProfile] = useState(null);

  // 🔍 Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilterType, setSelectedFilterType] = useState("All");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payloadBase64 = token.split(".")[1];
        const decodedPayload = JSON.parse(atob(payloadBase64));
        setUserProfile(decodedPayload);
        
        if (decodedPayload.role?.toLowerCase() === "recruiter") {
          fetchRecruiterApplications(decodedPayload.userId || decodedPayload.id);
        }
      } catch (error) {
        console.error("Failed to decode session key:", error);
      }
    }
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/jobs");
      const data = await response.json();
      setJobs(data);
    } catch (error) {
      console.error("Error fetching listings:", error);
    }
  };

  const fetchRecruiterApplications = async (recruiterId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/applications/recruiter/${recruiterId}`);
      if (response.ok) {
        const data = await response.json();
        setApplications(data);
      }
    } catch (error) {
      console.error("Error fetching applications:", error);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const activeUserId = userProfile?.userId || userProfile?.id || "65f1c2b3e4b0c23a4d567890";

    try {
      const response = await fetch("http://localhost:5000/api/jobs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        fetchJobs();
      }
    } catch (error) {
      console.error("Error creating job:", error);
    }
  };

  const handleApplyJob = async (jobId, jobTitle, companyName) => {
    const activeUserId = userProfile?.userId || userProfile?.id;
    if (!activeUserId) return alert("Please log in to apply!");

    try {
      const response = await fetch("http://localhost:5000/api/applications/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, applicantId: activeUserId })
      });

      const data = await response.json();
      if (response.ok) {
        alert(`🎉 Successfully applied for the ${jobTitle} role at ${companyName}!`);
      } else {
        alert(`⚠️ ${data.message || "Failed to submit application."}`);
      }
    } catch (error) {
      console.error("Error applying:", error);
    }
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedFilterType === "All" || job.jobType === selectedFilterType;
    return matchesSearch && matchesType;
  });

  const isRecruiter = userProfile?.role?.toLowerCase() === "recruiter";

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-200 antialiased selection:bg-blue-500/30">
      
      {/* Premium Glassmorphism Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-[#0f172a]/70 border-b border-slate-800/60 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <span className="text-xl font-black text-white">J</span>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                JobVerse <span className="text-xs font-semibold px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full">HQ</span>
              </h1>
              {userProfile?.role && (
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  Role • <span className="text-blue-400">{userProfile.role}</span>
                </p>
              )}
            </div>
          </div>

          <button 
            onClick={onLogout}
            className="px-5 py-2.5 bg-slate-800 hover:bg-rose-600/90 hover:text-white text-slate-300 rounded-xl text-sm font-semibold shadow-sm transition-all duration-200 border border-slate-700/50 transform active:scale-95"
          >
            Sign Out
          </button>
        </div>
      </nav>

      {/* Main Content Area Wrapper */}
      <main className="max-w-7xl mx-auto px-6 py-10">
        
        {/* 🔍 Dynamic Search Hero Section */}
        <div className="mb-12 relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 to-[#131b2e] border border-slate-800/80 p-8 sm:p-10 shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Discover your next career leap.
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2">
              Filter through pristine backend database entries or post an entirely new production workspace opportunity instantly.
            </p>
          </div>

          {/* Search Inputs Grid */}
          <div className="flex flex-col md:flex-row gap-4 relative z-10">
            <div className="flex-1 relative">
              <span className="absolute left-4 top-3.5 text-slate-500 text-lg">🔍</span>
              <input 
                type="text" 
                placeholder="Search by job title, company name, or office location..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all text-sm"
              />
            </div>
            <select 
              value={selectedFilterType}
              onChange={(e) => setSelectedFilterType(e.target.value)}
              className="px-5 py-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-white font-medium focus:outline-none focus:border-blue-500 cursor-pointer text-sm min-w-[180px]"
            >
              <option value="All">💼 All Job Types</option>
              <option value="Full-time">📅 Full-time</option>
              <option value="Part-time">⏳ Part-time</option>
              <option value="Contract">📜 Contract</option>
              <option value="Remote">🌐 Remote</option>
            </select>
          </div>
        </div>

        {/* Workspace Columns Splitter */}
        <div className={`grid grid-cols-1 ${isRecruiter ? "lg:grid-cols-3" : "grid-cols-1"} gap-10 items-start`}>
          
          {/* RECRUITER POSTING PANEL */}
          {isRecruiter && (
            <div className="sticky top-28 bg-[#0f172a]/90 border border-slate-800/80 rounded-2xl p-6 shadow-xl relative overflow-hidden backdrop-blur-sm">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                Post an Opening <span className="text-sm">🚀</span>
              </h3>
              
              <form onSubmit={handleCreateJob} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Job Title</label>
                  <input type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Senior Staff Engineer" className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Company Name</label>
                  <input type="text" required value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Stripe, Inc." className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Location</label>
                    <input type="text" required value={location} onChange={e => setLocation(e.target.value)} placeholder="Remote / NY" className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Salary Package</label>
                    <input type="text" value={salary} onChange={e => setSalary(e.target.value)} placeholder="$140k/yr" className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Job Type</label>
                  <select value={jobType} onChange={e => setJobType(e.target.value)} className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none cursor-pointer">
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Job Description</label>
                  <textarea placeholder="Outline team responsibilities, tech stacks, and daily system requirements..." required rows="4" value={description} onChange={e => setDescription(e.target.value)} className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500 resize-none" />
                </div>
                
                <button type="submit" className="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-bold rounded-xl shadow-lg shadow-indigo-600/10 transition-all text-white text-sm transform active:scale-[0.98]">
                  Publish Listing ✨
                </button>
              </form>
            </div>
          )}

          {/* JOB LISTINGS DISPLAY SPACE */}
          <div className={`${isRecruiter ? "lg:col-span-2" : "w-full"} space-y-12`}>
            
            {/* Section A: Job Cards */}
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  Available Opportunities 
                  <span className="text-xs font-medium px-2.5 py-0.5 bg-slate-800 text-slate-400 rounded-full border border-slate-700/60">{filteredJobs.length}</span>
                </h3>
              </div>

              <div className="space-y-4">
                {filteredJobs.length === 0 ? (
                  <div className="text-slate-500 italic bg-slate-900/30 border border-slate-800/60 rounded-2xl p-10 text-center shadow-inner">
                    <p className="text-base text-slate-400 font-medium">No open positions found.</p>
                    <p className="text-xs text-slate-500 mt-1">Try tweaking your title keywords or search tags layout.</p>
                  </div>
                ) : (
                  filteredJobs.map((job) => (
                    <div key={job._id} className="group bg-[#0f172a]/40 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-blue-500/10 transition-all"></div>
                      
                      <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                        <div className="space-y-2">
                          <h4 className="text-xl font-bold text-white tracking-tight group-hover:text-blue-400 transition-colors duration-200">
                            {job.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-slate-400 text-sm font-medium">
                            <span className="text-slate-300 font-semibold">{job.company}</span>
                            <span className="text-slate-600">•</span>
                            <span>📍 {job.location}</span>
                          </div>
                          
                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider">
                              {job.jobType || "Full-time"}
                            </span>
                          </div>
                        </div>

                        {job.salary && (
                          <div className="bg-emerald-500/5 text-emerald-400 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-emerald-500/20 shadow-sm whitespace-nowrap self-start">
                            💰 {job.salary}
                          </div>
                        )}
                      </div>

                      <p className="text-slate-400 text-sm mt-4 leading-relaxed whitespace-pre-wrap line-clamp-3 bg-slate-950/20 border border-slate-900 rounded-xl p-4">
                        {job.description}
                      </p>

                      {!isRecruiter && (
                        <div className="mt-5 pt-4 border-t border-slate-800/80 flex justify-end">
                          <button 
                            onClick={() => handleApplyJob(job._id, job.title, job.company)} 
                            className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/10 transition-all transform active:scale-95"
                          >
                            Apply Instantly 🚀
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Section B: Recruiter Candidate Pipeline */}
            {isRecruiter && (
              <div className="border-t border-slate-800/80 pt-8">
                <h3 className="text-lg font-bold text-white tracking-tight mb-6 flex items-center gap-2">
                  Received Applications 📬
                  <span className="text-xs font-medium px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-full border border-indigo-500/20">{applications.length}</span>
                </h3>

                <div className="space-y-4">
                  {applications.length === 0 ? (
                    <div className="text-slate-500 italic bg-slate-900/30 border border-slate-800/60 rounded-2xl p-10 text-center">
                      <p className="text-base text-slate-400 font-medium">Pipeline empty.</p>
                      <p className="text-xs text-slate-500 mt-1">Incoming applicant records will stream here automatically.</p>
                    </div>
                  ) : (
                    applications.map((app) => (
                      <div key={app._id} className="bg-[#0f172a]/20 border border-slate-800/80 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-6 hover:bg-[#0f172a]/40 transition-all duration-200">
                        <div className="flex items-start gap-4">
                          <div className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center border border-slate-700 text-slate-300 font-bold shadow-inner">
                            {app.applicant?.name?.charAt(0).toUpperCase() || "A"}
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest block">Active Candidate</span>
                            <h4 className="text-base font-bold text-white mt-0.5">{app.applicant?.name || "Anonymous Name"}</h4>
                            <p className="text-xs text-slate-400 font-medium">{app.applicant?.email}</p>
                          </div>
                        </div>

                        <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-xl min-w-[240px] shadow-sm">
                          <span className="text-[9px] uppercase font-bold text-slate-500 block tracking-wider">Target Position</span>
                          <span className="text-sm font-bold text-indigo-400 block mt-0.5">{app.job?.title || "Archived Listing"}</span>
                          <span className="text-xs font-medium text-slate-400 block">{app.job?.company}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;