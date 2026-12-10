// Normalize the mounted config before any app module reads it.
window.env.PUBLIC_URL = (window.env.PUBLIC_URL ?? "").replace(/\/$/, "");

// VFile, used by the legacy Markdown renderer, calls process.cwd().
window.process = { browser: true, cwd: () => "/", env: {} };
