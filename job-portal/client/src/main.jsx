import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Catch and display global javascript errors on screen for diagnostic reporting
window.onerror = function (message, source, lineno, colno, error) {
  const errorDiv = document.createElement("div");
  errorDiv.style.padding = "20px";
  errorDiv.style.color = "red";
  errorDiv.style.background = "#fee2e2";
  errorDiv.style.border = "1px solid #fecaca";
  errorDiv.style.fontFamily = "monospace";
  errorDiv.style.fontSize = "14px";
  errorDiv.style.margin = "20px";
  errorDiv.style.borderRadius = "8px";
  errorDiv.innerText = `Global Error: ${message}\nSource: ${source}\nLine: ${lineno}:${colno}\nStack: ${error ? error.stack : 'N/A'}`;
  document.body.appendChild(errorDiv);
  return false;
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

