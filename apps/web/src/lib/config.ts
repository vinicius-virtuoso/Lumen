export const ACCESS_COOKIE = "lumen_access";
export const REFRESH_COOKIE = "lumen_refresh";

/** Base URL of the Nest API, called only from the server (the browser never talks to it directly). */
export const apiUrl = () => (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

/** Read at request time on the server, so the demo buttons follow the deployment's env without a rebuild. */
export const demoModeOn = () => process.env.DEMO_MODE === "true";
