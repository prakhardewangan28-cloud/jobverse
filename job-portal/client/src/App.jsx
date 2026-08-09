import { useState } from "react";
import Login from "./login";
import Register from "./register";
import Dashboard from "./Dashboard";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!localStorage.getItem("token"));
  const [currentScreen, setCurrentScreen] = useState(() => localStorage.getItem("token") ? "dashboard" : "login");

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 font-['Plus_Jakarta_Sans',sans-serif] bg-mesh flex items-center justify-center p-4 selection:bg-indigo-500/30">
      {isLoggedIn ? (
        <Dashboard onLogout={() => {
          localStorage.removeItem("token");
          setIsLoggedIn(false);
          setCurrentScreen("login");
        }} />
      ) : currentScreen === "login" ? (
        <Login 
          switchToRegister={() => setCurrentScreen("register")} 
          onLoginSuccess={() => {
            setIsLoggedIn(true);
            setCurrentScreen("dashboard");
          }}
        />
      ) : (
        <Register 
          switchToLogin={() => setCurrentScreen("login")} 
        />
      )}
    </div>
  );
}

export default App;