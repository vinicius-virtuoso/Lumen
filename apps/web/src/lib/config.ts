export const ACCESS_COOKIE = "lumen_access";
export const REFRESH_COOKIE = "lumen_refresh";

/** Base URL of the Nest API, called only from the server (the browser never talks to it directly). */
export const apiUrl = () => (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

export const demoModeOn = () => process.env.NEXT_PUBLIC_DEMO_MODE === "true";
