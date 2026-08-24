const dateEl = document.getElementById("date");
const resultEl = document.getElementById("result");
const statusEl = document.getElementById("status");
document.getElementById("year").textContent = new Date().getFullYear();

function prettyDate(iso) {
  const [y,m,d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Kolkata" }).format(new Date(Date.UTC(y,m-1,d)));
}

function showDigits(value) {
  resultEl.innerHTML = "";
  if (!value) {
    resultEl.innerHTML = '<div class="muted" style="width:100%;padding:20px">Result will be announced at 4:00 PM</div>';
    return;
  }
  [...value].forEach(n => {
    const el = document.createElement("div");
    el.className = "digit";
    el.textContent = n;
    resultEl.appendChild(el);
  });
}

async function loadToday() {
  try {
    const res = await fetch("/api/today", { cache: "no-store" });
    const data = await res.json();
    dateEl.textContent = prettyDate(data.date);
    showDigits(data.result);
    statusEl.textContent = data.published && data.result ? "◷  Published at 4:00 PM" : "◷  Result will be published at 4:00 PM";
  } catch {
    statusEl.textContent = "Unable to load today's result";
  }
}
loadToday();
setInterval(loadToday, 30000);
