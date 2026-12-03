import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installAuthFetchInterceptor } from './lib/authSession';
import { ErrorBoundary } from './components/ErrorBoundary';

// Intercept background Firebase auth network, popup, or third-party cross-origin script errors
if (typeof window !== "undefined") {
  installAuthFetchInterceptor();

  window.addEventListener("error", (event) => {
    const msg = event?.message || "";
    const isOpaqueCrossOriginScriptError =
      msg === "Script error." && !event?.filename && (!event?.lineno || event.lineno === 0);
    if (isOpaqueCrossOriginScriptError) {
      console.warn("Suppressed opaque cross-origin third-party script error.");
      event.preventDefault();
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event?.reason;
    const msg = reason?.message || String(reason || "");
    if (
      msg.includes("auth/network-request-failed") ||
      msg.includes("network-request-failed") ||
      reason?.code === "auth/network-request-failed" ||
      reason?.code === "auth/popup-closed-by-user" ||
      reason?.code === "auth/cancelled-popup-request"
    ) {
      console.warn("Handled Firebase Auth sandbox network exception:", msg);
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
