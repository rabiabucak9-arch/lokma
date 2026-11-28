const foods = [
  ["Elma", 52], ["Muz", 89], ["Portakal", 47], ["Çilek", 32],
  ["Haşlanmış yumurta", 155], ["Tam yağlı sade yoğurt", 61], ["Tam yağlı süt", 61],
  ["Tam buğday ekmeği", 247], ["Yulaf ezmesi (kuru)", 379], ["Feta peyniri", 264],
  ["Tavuk göğsü (pişmiş, derisiz)", 165], ["Somon (pişmiş)", 206],
  ["Beyaz pirinç (pişmiş)", 130], ["Makarna (haşlanmış)", 158],
  ["Bulgur (pişmiş)", 83], ["Mercimek (haşlanmış)", 116], ["Nohut (haşlanmış)", 164],
  ["Patates (haşlanmış)", 87], ["Salatalık", 15], ["Domates", 18],
  ["Brokoli (haşlanmış)", 35], ["Badem", 579], ["Ceviz", 654], ["Zeytinyağı", 884],
  ["Avokado", 160], ["Armut", 57], ["Kivi", 61], ["Üzüm", 69],
  ["Karpuz", 30], ["Şeftali", 39], ["Yaban mersini", 57], ["Ananas", 50],
  ["Kuru kayısı", 241], ["Kuru üzüm", 299], ["Havuç", 41], ["Kabak", 17],
  ["Ispanak (haşlanmış)", 23], ["Karnabahar (haşlanmış)", 23],
  ["Bezelye (haşlanmış)", 84], ["Taze fasulye (haşlanmış)", 35],
  ["Kuru fasulye (haşlanmış)", 127], ["Mısır (haşlanmış)", 96],
  ["Esmer pirinç (pişmiş)", 123], ["Kinoa (pişmiş)", 120],
  ["Kuskus (pişmiş)", 112], ["Beyaz ekmek", 266],
  ["Ton balığı (suda, süzülmüş)", 116], ["Karides (pişmiş)", 99],
  ["Hindi göğsü (fırında, derisiz)", 147], ["Tofu (sert)", 144],
  ["Yer fıstığı (çiğ)", 567], ["Fındık (çiğ)", 628], ["Antep fıstığı (çiğ)", 560],
  ["Tahin", 595], ["Bal", 304], ["Tereyağı", 717],
  ["Humus", 166], ["Domates çorbası (hazırlanmış)", 30],
].sort(([a], [b]) => a.localeCompare(b, "tr"));

const meals = [
  ["breakfast", "Kahvaltı", "☀"],
  ["lunch", "Öğle yemeği", "◐"],
  ["dinner", "Akşam yemeği", "☾"],
];
const storageKey = "lokma.diary.v1";
const byId = (id) => document.getElementById(id);
const formatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const kcal = (value) => formatter.format(value) + " kcal";
const currentDay = () => new Date().toLocaleDateString("en-CA");
const form = byId("form");
const food = byId("food");
const grams = byId("grams");
const customName = byId("custom-name");
const customKcal = byId("custom-kcal");
const status = byId("status");
const profileFields = ["height", "weight", "goal"].map(byId);
const profileKey = "lokma.profile.v1";
let day = "";
let entries = [];
let memory = {};
const send = byId("send");
const sendStatus = byId("send-status");
const fullName = byId("full-name");
let sending = false;
let readyToSend = false;
let lastAttempt;

foods.forEach(([name, value], index) => food.add(new Option(name + " · " + value + " kcal / 100 g", String(index))));
food.add(new Option("Özel yiyecek ekle", "custom"));

function readDiary() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) memory = saved;
  } catch {
    // Continue with in-memory entries when storage is unavailable.
  }
  return memory;
}

function saveDiary(message) {
  const diary = readDiary();
  diary[day] = entries;
  try {
    localStorage.setItem(storageKey, JSON.stringify(diary));
    status.textContent = message;
  } catch {
    status.textContent = message + " Tarayıcı kalıcı kayda izin vermiyor.";
  }
  render();
}

function refreshDay() {
  const nextDay = currentDay();
  if (nextDay !== day) {
    day = nextDay;
    const date = byId("today");
    date.dateTime = new Intl.DateTimeFormat("sv-SE").format(new Date());
    date.textContent = new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  }
  const saved = readDiary()[day];
  entries = Array.isArray(saved) ? saved : [];
  render();
}

function make(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

const sum = (items) => items.reduce((total, item) => total + item.kcal, 0);
function render() {
  send.disabled = sending || !readyToSend || !entries.length;
  byId("total").textContent = formatter.format(sum(entries));
  byId("count").textContent = entries.length + " yiyecek eklendi";
  const diary = byId("diary");
  byId("meal-totals").replaceChildren(...meals.map(([id, name, symbol]) => {
    const tile = make("div", "meal-tile");
    const icon = make("span", "symbol", symbol);
    icon.setAttribute("aria-hidden", "true");
    tile.append(icon, make("span", "", name), make("strong", "", kcal(sum(entries.filter((item) => item.meal === id)))));
    return tile;
  }));
  renderProfile();
  diary.replaceChildren(...meals.map(([id, name, symbol]) => {
    const items = entries.filter((item) => item.meal === id);
    const group = make("section", "meal-group");
    const header = make("div", "meal-head");
    const icon = make("span", "symbol", symbol);
    icon.setAttribute("aria-hidden", "true");
    header.append(icon, make("h3", "", name), make("strong", "", kcal(sum(items))));
    group.append(header);
    if (!items.length) {
      group.append(make("p", "empty", "Bu öğüne henüz yiyecek eklenmedi."));
      return group;
    }
    const list = make("ul", "items");
    for (const item of items) {
      const row = make("li", "item");
      const detail = make("p", "", item.name);
      detail.append(make("small", "", formatter.format(item.grams) + " g"));
      const remove = make("button", "remove", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", item.name + " kaydını sil");
      remove.addEventListener("click", () => {
        refreshDay();
        entries = entries.filter((entry) => entry.id !== item.id);
        saveDiary("Yiyecek silindi.");
      });
      row.append(detail, make("strong", "", kcal(item.kcal)), remove);
      list.append(row);
    }
    group.append(list);
    return group;
  }));
}

if (location.protocol === "https:") {
  fetch("/api/records", { method: "HEAD", cache: "no-store" }).then((response) => {
    readyToSend = response.status === 204;
  }).catch(() => {}).finally(() => {
    if (!readyToSend) sendStatus.textContent = "Gönderim şu anda kullanılamıyor.";
    render();
  });
}

send.addEventListener("click", async () => {
  refreshDay();
  if (send.disabled) return;
  const name = fullName.value.trim().replace(/\s+/g, " ");
  fullName.setCustomValidity(name.includes(" ") ? "" : "Adını ve soyadını yaz.");
  if (!fullName.reportValidity()) return;
  const totals = Object.fromEntries(meals.map(([id]) => [id, sum(entries.filter((item) => item.meal === id))]));
  const fingerprint = JSON.stringify([day, name, totals]);
  if (lastAttempt?.fingerprint !== fingerprint) {
    lastAttempt = { fingerprint, id: crypto.randomUUID() };
  }
  sending = true;
  render();
  sendStatus.textContent = "Gönderiliyor…";
  try {
    const response = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lastAttempt.id, name, totals }),
    });
    if (!response.ok) {
      const reason = response.status === 400
        ? "Ad soyad ve öğün toplamlarını kontrol et."
        : "Gönderilemedi. Biraz sonra tekrar dene.";
      sendStatus.textContent = reason;
      return;
    }
    sendStatus.textContent = "Öğünlerin yöneticiye gönderildi.";
  } catch {
    sendStatus.textContent = "Gönderilemedi. Biraz sonra tekrar dene.";
  } finally {
    sending = false;
    render();
  }
});
fullName.addEventListener("input", () => fullName.setCustomValidity(""));

function renderProfile() {
  const [height, weight, goal] = profileFields.map((field) => field.validity.valid ? field.valueAsNumber : NaN);
  byId("bmi").textContent = Number.isFinite(height) && Number.isFinite(weight)
    ? "Vücut kitle indeksi (VKİ): " + formatter.format(weight / (height / 100) ** 2)
    : "Boy ve kilonu girerek vücut kitle indeksini (VKİ) gör.";
  const total = sum(entries);
  const difference = Number((goal - total).toFixed(1));
  let message = "Hedef girersen aldığın kaloriyi hedefinle karşılaştırabilirsin.";
  if (Number.isFinite(goal)) {
    message = "Günlük hedefine ulaştın.";
    if (difference > 0) message = "Bugün kaydettiğin kalori, hedefinin " + kcal(difference) + " altında.";
    if (difference < 0) message = "Bugün kaydettiğin kalori, hedefinin " + kcal(-difference) + " üzerinde.";
  }
  byId("goal-status").textContent = message;
}

try {
  const savedProfile = JSON.parse(localStorage.getItem(profileKey) || "{}");
  for (const field of profileFields) field.value = savedProfile?.[field.id] || "";
} catch {
  // Profile fields are still usable when browser storage is unavailable.
}
for (const field of profileFields) {
  field.addEventListener("input", () => {
    renderProfile();
    try {
      localStorage.setItem(profileKey, JSON.stringify(Object.fromEntries(profileFields.map((input) => [input.id, input.value]))));
    } catch {
      // Keep displaying the current profile in this tab.
    }
  });
}

function selection() {
  if (food.value === "custom") return [customName.value.trim(), customKcal.valueAsNumber];
  return food.value ? foods[Number(food.value)] : ["", NaN];
}

function updateEstimate() {
  const custom = food.value === "custom";
  byId("custom").hidden = !custom;
  customName.disabled = customKcal.disabled = !custom;
  customName.required = customKcal.required = custom;
  const [, density] = selection();
  const valid = Number.isFinite(density) && (!custom || customKcal.validity.valid) && grams.validity.valid;
  byId("estimate").value = valid ? kcal(density * grams.valueAsNumber / 100) : "—";
}

form.addEventListener("input", updateEstimate);
form.addEventListener("change", updateEstimate);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const [name, density] = selection();
  if (!name || !Number.isFinite(density)) {
    status.textContent = "Yiyecek adını ve 100 gramlık kalori değerini gir.";
    return;
  }
  const weight = grams.valueAsNumber;
  if (!Number.isFinite(weight) || !form.reportValidity()) return;
  refreshDay();
  entries = [...entries, {
    id: crypto.randomUUID(),
    meal: new FormData(form).get("meal"),
    name,
    grams: weight,
    kcal: density * weight / 100,
  }];
  saveDiary("Yiyecek öğüne eklendi.");
  grams.value = "";
  updateEstimate();
  grams.focus();
});

const qr = byId("qr");
const qrImage = byId("qr-image");
const qrLink = byId("qr-link");
const qrStatus = byId("qr-status");
byId("share").addEventListener("click", () => {
  qr.showModal();
  if (!/^https?:$/.test(location.protocol) || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    qrStatus.textContent = "Paylaşılabilir QR kodu canlı sitede oluşur.";
    qrLink.hidden = true;
    return;
  }
  const address = new URL(location.pathname, location.origin).href;
  const url = new URL("https://api.qrserver.com/v1/create-qr-code/");
  url.search = new URLSearchParams({ size: "432x432", margin: "16", data: address });
  qrLink.href = url.href;
  qrStatus.textContent = "QR kodu yükleniyor…";
  qrImage.onload = () => { qrImage.hidden = false; qrStatus.textContent = ""; };
  qrImage.onerror = () => { qrImage.hidden = true; qrStatus.textContent = "QR kodu yüklenemedi."; qrLink.hidden = false; };
  qrImage.src = url.href;
});

addEventListener("storage", (event) => { if (event.key === storageKey || event.key === null) refreshDay(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDay(); });
setInterval(() => { if (currentDay() !== day) refreshDay(); }, 30000);
refreshDay();
updateEstimate();
