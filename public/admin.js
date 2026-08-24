const $ = id => document.getElementById(id);
const loginView = $("loginView");
const dashboard = $("dashboard");

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}
function prettyDate(iso) {
  const [y,m,d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Kolkata" }).format(new Date(Date.UTC(y,m-1,d)));
}
function notice(text, error=false) {
  $("notice").textContent = (error ? "✕ " : "✓ ") + text;
  $("notice").className = "notice " + (error ? "error" : "success");
}
async function api(url, options={}) {
  const res = await fetch(url, { ...options, headers: {"Content-Type":"application/json", ...(options.headers||{})} });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function checkAuth() {
  try {
    await api("/api/admin/me");
    loginView.classList.add("hidden");
    dashboard.classList.remove("hidden");
    $("resultDate").value = todayISO();
    await loadDate();
  } catch {}
}
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  $("loginError").textContent = "";
  try {
    await api("/api/admin/login", {
      method:"POST",
      body:JSON.stringify({username:$("username").value,password:$("password").value})
    });
    loginView.classList.add("hidden");
    dashboard.classList.remove("hidden");
    $("resultDate").value = todayISO();
    await loadDate();
  } catch(err) {
    $("loginError").textContent = err.message;
  }
});
$("resultDate").addEventListener("change", loadDate);
async function loadDate() {
  try {
    const d = $("resultDate").value;
    const data = await api("/api/admin/result?date="+encodeURIComponent(d));
    $("resultInput").value = data.result || "";
    $("infoDate").textContent = prettyDate(d);
    $("infoStatus").textContent = data.isToday ? (data.published ? "PUBLISHED" : "WAITING FOR 4 PM") : "SCHEDULED";
    $("infoStatus").style.background = data.published ? "#1c9b58" : "#64748b";
  } catch(err) { notice(err.message, true); }
}
$("saveBtn").addEventListener("click", async () => {
  const date = $("resultDate").value;
  const result = $("resultInput").value.trim();
  if (!/^\d{6}$/.test(result)) return notice("Enter exactly 6 digits.", true);
  try {
    await api("/api/admin/result", {method:"PUT",body:JSON.stringify({date,result})});
    notice("Result saved. It will become public automatically at 4:00 PM on the selected date.");
    await loadDate();
  } catch(err) { notice(err.message, true); }
});
$("clearBtn").addEventListener("click", async () => {
  const date = $("resultDate").value;
  if (!confirm("Clear the result for "+date+"?")) return;
  try {
    await api("/api/admin/result", {method:"DELETE",body:JSON.stringify({date})});
    $("resultInput").value = "";
    notice("Result cleared.");
    await loadDate();
  } catch(err) { notice(err.message, true); }
});
$("logout").addEventListener("click", async () => {
  await api("/api/admin/logout", {method:"POST"});
  location.reload();
});
checkAuth();
