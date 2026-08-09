import { useState } from "react";

function Register({ switchToLogin }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await response.json();
      if (response.ok) {
        setSuccessMessage("🎉 Registration successful! Redirecting to login...");
        setTimeout(() => {
          switchToLogin();
        }, 1500);
      } else {
        setErrorMessage(data.message || "Registration failed. Please check inputs.");
      }
    } catch (error) {
      console.error("Register error:", error);
      setErrorMessage("Network error. Please check your backend connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto my-auto relative">
      {/* Background Decorative Soft Gradients */}
      <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="glass-card rounded-3xl p-8 sm:p-10 shadow-xl relative overflow-hidden border border-slate-200">
        {/* Top Accent Gradient Border */}
        <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"></div>

        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-600 flex items-center justify-center shadow-md shadow-indigo-600/20 mb-4">
            <span className="text-2xl font-black text-white tracking-wider">JV</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Create Account</h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1.5 font-normal">
            Join JobVerse to find roles or hire top tech talent
          </p>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div className="mb-5 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-600 text-xs font-semibold flex items-center gap-3">
            <span className="text-base">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-600 text-xs font-semibold flex items-center gap-3">
            <span className="text-base">✨</span>
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
              Full Name
            </label>
            <input 
              type="text" 
              required 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Sarah Jenkins" 
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-all font-medium" 
            />
          </div>

          {/* Email Address */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
              Email Address
            </label>
            <input 
              type="email" 
              required 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="sarah@example.com" 
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-all font-medium" 
            />
          </div>

          {/* Password */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
              Password
            </label>
            <input 
              type="password" 
              required 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="••••••••" 
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-all font-medium" 
            />
          </div>

          {/* Account Role Selector Cards */}
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
              Select Your Workspace Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={`p-3.5 rounded-xl border text-left flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === "user" 
                    ? "bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm ring-2 ring-indigo-600/20" 
                    : "bg-slate-50/50 border-slate-200 text-slate-500 hover:border-slate-300"
                }`}
              >
                <span className="text-xl">💼</span>
                <span className="text-xs font-bold">Job Seeker</span>
              </button>

              <button
                type="button"
                onClick={() => setRole("recruiter")}
                className={`p-3.5 rounded-xl border text-left flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === "recruiter" 
                    ? "bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm ring-2 ring-indigo-600/20" 
                    : "bg-slate-50/50 border-slate-200 text-slate-500 hover:border-slate-300"
                }`}
              >
                <span className="text-xl">📢</span>
                <span className="text-xs font-bold">Recruiter</span>
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3.5 mt-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/10 transition-all text-sm flex items-center justify-center gap-2 transform active:scale-[0.99] cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Creating Profile...
              </span>
            ) : (
              <>
                Register Account ✨
              </>
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500 font-medium">
            Already have a JobVerse account?{" "}
            <button 
              type="button" 
              onClick={switchToLogin} 
              className="text-indigo-600 font-bold hover:text-indigo-500 hover:underline bg-transparent border-none p-0 cursor-pointer transition-colors"
            >
              Sign In here →
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;