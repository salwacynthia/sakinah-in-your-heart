import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ensureSession } from "./lib/session";

// Warm up the guest session so the first reflection does not wait for it.
ensureSession().catch(() => { /* retried on submit */ });

createRoot(document.getElementById("root")!).render(<App />);
