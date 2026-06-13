import { useState } from "react";

function Login({ switchToRegister, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem("token", data.token);
        onLoginSuccess(); 
      } else {
        alert(`⚠️ ${data.message}`);
      }
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  return (
    <div className="w-full max-w-md bg-slate-800/90 border border-slate-700/80 rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden mx-auto my-auto">
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500 to-indigo-500"></div>
      
      <div className="flex flex-col items-center mb-8">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4">
          <span className="text-2xl font-black text-white">J</span>
        </div>
        <h2 className="text-2xl font-bold text-center text-white tracking-tight">Welcome Back 👋</h2>
        <p className="text-slate-400 text-xs text-center mt-1">Sign in to access your synchronized job board pipeline</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Email Address</label>
          <input 
            type="email" 
            required 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            placeholder="name@example.com" 
            className="w-full px-4 py-3 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500 transition-all" 
          />
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Password</label>
          <input 
            type="password" 
            required 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••" 
            className="w-full px-4 py-3 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-blue-500 transition-all" 
          />
        </div>

        <button type="submit" className="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg transition-all text-sm transform active:scale-[0.98]">
          Sign In Account ✨
        </button>
      </form>

      <p className="text-center text-xs text-slate-400 mt-8 pt-4 border-t border-slate-700/60">
        Don't have an account workspace?{" "}
        <button 
          type="button" 
          onClick={switchToRegister} 
          className="text-blue-400 font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
        >
          Register here
        </button>
      </p>
    </div>
  );
}

export default Login;