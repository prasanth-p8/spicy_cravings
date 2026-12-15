//backend address: set REACT_APP_API_URL in .env.development.local to use a local backend
export const API_URL =
  process.env.REACT_APP_API_URL || "https://spicy-carvings-backend.onrender.com";

// Google OAuth client ID (public, not a secret). Override with
// REACT_APP_GOOGLE_CLIENT_ID to use a different Google Cloud project.
export const GOOGLE_CLIENT_ID =
  process.env.REACT_APP_GOOGLE_CLIENT_ID ||
  "901976890381-lnqoki569afmou8e7mtrut4on71mnkcf.apps.googleusercontent.com";
