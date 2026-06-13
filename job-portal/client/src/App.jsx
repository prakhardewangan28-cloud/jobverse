import { useState, useEffect } from "react";
import Login from "./login";
import Register from "./register";
import Dashboard from "./Dashboard";

function App() {
  const [currentScreen, setCurrentScreen] = useState("login");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Check if user is already logged in on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setIsLoggedIn(true);
      setCurrentScreen("dashboard");
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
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