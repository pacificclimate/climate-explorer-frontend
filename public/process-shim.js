// VFile, used by the legacy Markdown renderer, calls process.cwd().
window.process = { browser: true, cwd: () => "/", env: {} };
