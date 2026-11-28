const login = document.getElementById("login");
const logout = document.getElementById("logout");
const statusLine = document.getElementById("admin-status");
const records = document.getElementById("records");
const formatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });
const meals = { breakfast: "Kahvaltı", lunch: "Öğle", dinner: "Akşam" };
let auth = "";
let timer;
let lastRecords = "";

function signOut() {
  auth = "";
  clearTimeout(timer);
  records.replaceChildren();
  lastRecords = "";
  login.hidden = false;
  logout.hidden = true;
  statusLine.textContent = "";
}

async function refresh() {
  const currentAuth = auth;
  try {
    const response = await fetch("/api/records", { headers: { Authorization: currentAuth }, cache: "no-store" });
    if (currentAuth !== auth) return;
    if (response.status === 401) {
      signOut();
      statusLine.textContent = "Kullanıcı adı veya şifre hatalı.";
      return;
    }
    if (!response.ok) throw new Error("Panel unavailable");
    const { records: items } = await response.json();
    if (currentAuth !== auth) return;
    login.hidden = true;
    logout.hidden = false;
    statusLine.textContent = items.length ? items.length + " gönderim · Otomatik güncelleniyor" : "Henüz gönderim yok. Yeni kayıtlar burada görünecek.";
    const fingerprint = JSON.stringify(items);
    if (fingerprint !== lastRecords) {
      lastRecords = fingerprint;
      records.replaceChildren(...items.map((record) => {
        const group = document.createElement("details");
        group.className = "meal-group";
        const heading = document.createElement("summary");
        heading.className = "meal-head";
        const total = Object.values(record.totals).reduce((sum, value) => sum + value, 0);
        heading.textContent = record.name + " · " + date.format(new Date(record.received)) + " · Toplam " + formatter.format(total) + " kcal";
        const list = document.createElement("ul");
        for (const [key, label] of Object.entries(meals)) {
          const row = document.createElement("li");
          row.textContent = label + " · " + formatter.format(record.totals[key]) + " kcal";
          list.append(row);
        }
        group.append(heading, list);
        group.open = true;
        return group;
      }));
    }
  } catch {
    if (currentAuth === auth) statusLine.textContent = "Panele şu anda ulaşılamıyor.";
  } finally {
    if (currentAuth === auth && auth) timer = setTimeout(refresh, document.hidden ? 15000 : 2000);
  }
}

login.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(timer);
  const username = document.getElementById("username").value;
  const password = document.getElementById("password");
  const bytes = new TextEncoder().encode(username + ":" + password.value);
  auth = "Basic " + btoa(String.fromCharCode(...bytes));
  password.value = "";
  statusLine.textContent = "Bağlanılıyor…";
  refresh();
});
logout.addEventListener("click", signOut);
