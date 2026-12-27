/*
This helper file has the settings that change depending on where the backend is running:
  - API_URL: The backend's URL, which is the hosted one by default. To use a backend other than the default one, create a file called
    ".env.local" in the "frontend" folder with REACT_APP_API_URL inside of it (See ".env.example").
  - IS_DEMO: Whether the website is using the hosted demo backend, which only has sample data.
*/

export const API_URL =
  process.env.REACT_APP_API_URL || "https://constellation-utd-api.onrender.com";

export const IS_DEMO = !API_URL.includes("//localhost");
