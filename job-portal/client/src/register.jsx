import { useState } from "react";

function Register({ switchToLogin }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await response.json();
      if (response.ok) {
        alert("Registration successful! Proceed to Login.");
        switchToLogin(); 
      } else {
        alert(`⚠️ ${data.message}`);
      }
    } catch (error) {
      console.error("Register error:", error);
    }
  };

  return (
    <div className="w-full max-w-md bg-slate-800/90 border border-slate-700/80 rounded-3xl p-8 shadow-2xl relative overflow-hidden mx-auto my-auto">
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500 to-indigo-500"></div>
      
      <div className="flex flex-col items-center mb-6">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4">
          <span className="text-2xl font-black text-white">J</span>
        </div>
        <h2 className="text-2xl font-bold text-center text-white tracking-tight">Create Account 🚀</h2>
        <p className="text-slate-400 text-xs text-center mt-1">Build your personalized portal workspace credentials</p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Full Name</label>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Email Address</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500" />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Account Type (Role)</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none cursor-pointer font-medium">
            <option value="user">User / Job Seeker</option>
            <option value="recruiter">Recruiter / Employer</option>
          </select>
        </div>

        <button type="submit" className="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg transition-all text-sm transform active:scale-[0.98]">
          Register Now ✨
        </button>
      </form>

      <p className="text-center text-xs text-slate-400 mt-6 pt-4 border-t border-slate-700/60">
        Already have an account?{" "}
        <button 
          type="button" 
          onClick={switchToLogin} 
          className="text-blue-400 font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
        >
          Login here
        </button>
      </p>
    </div>
  );
}

export default Register;