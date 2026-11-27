// Apply the saved theme before first paint to avoid a flash.
try {
  const t = JSON.parse(localStorage.getItem("edl.settings") || "{}").theme || "system";
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
} catch (e) {
  document.documentElement.dataset.theme = "light";
}
// On the web (not the Windows app, which sets its own policy): only allow this
// site's own files, and network calls to Edulink and nowhere else.
if (!window.__TAURI__ && location.protocol !== "file:") {
  const m = document.createElement("meta");
  m.httpEquiv = "Content-Security-Policy";
  m.content = "default-src 'self'; connect-src 'self' https://edulinkone.com https://*.edulinkone.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'";
  document.head.appendChild(m);
}
