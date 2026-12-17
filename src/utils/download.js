export function saveAs(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Leave time for the browser to start reading the download before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}
