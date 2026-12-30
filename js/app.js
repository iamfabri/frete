// Telas e interação / Screens and interaction

import {
  CATEGORIES, formatField, formatMoney, localDate, monthBalance, monthOf,
  parseMoney, shiftMonth, tripTotals, tripsOfMonth,
} from "./calc.js";
import { deleteTrip, getTrips, putTrip } from "./db.js";
import { TEXT } from "./i18n.js";

const byId = (id) => document.getElementById(id);

const state = {
  trips: [],
  month: monthOf(localDate()),
  current: null, // frete aberto no editor / trip open in the editor
  lang: "pt",
};

const t = (key) => TEXT[state.lang][key];
const locale = () => (state.lang === "pt" ? "pt-BR" : "en-US");

// ---------- Preferências / Preferences ----------

function readPref(key) {
  try { return localStorage.getItem(`frete-${key}`); } catch { return null; }
}

function writePref(key, value) {
  try { localStorage.setItem(`frete-${key}`, value); } catch { /* só perde a preferência / only the preference is lost */ }
}

// ---------- Ajudantes / Helpers ----------

// Usa sempre texto puro, nunca innerHTML: o que a pessoa digita não vira código.
// Always plain text, never innerHTML: what the person types never becomes code.
function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) { node.className = className; }
  node.append(...children);
  return node;
}

const signClass = (cents) => (cents < 0 ? "bad" : "good");

// Meio-dia evita que o fuso jogue a data para o dia anterior.
// Noon keeps the time zone from pushing the date to the day before.
const toDate = (date) => new Date(`${date}T12:00:00`);

function formatDay(date) {
  return new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "short" }).format(toDate(date));
}

function formatMonth(month) {
  const text = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" })
    .format(toDate(`${month}-01`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function tripName(trip) {
  return [trip.origin.trim(), trip.destination.trim()].filter(Boolean).join(" → ") || t("untitled");
}

function newId() {
  // randomUUID só existe em HTTPS ou localhost / only exists on HTTPS or localhost
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ---------- Gravação / Saving ----------

async function store(action) {
  try {
    await action();
    byId("saveError").hidden = true;
  } catch (error) {
    console.error(error);
    byId("saveError").hidden = false;
  }
}

function saveCurrent() {
  const trip = state.current;
  trip.updatedAt = Date.now();
  if (!state.trips.includes(trip)) {
    // Primeiro dado digitado: o frete passa a existir e ganha endereço próprio.
    // First typed data: the trip starts to exist and gets its own address.
    state.trips.push(trip);
    history.replaceState(null, "", `#/trip/${trip.id}`);
    // Pede ao navegador para não apagar os dados / Asks the browser not to evict the data
    navigator.storage?.persist?.().catch(() => {});
  }
  store(() => putTrip(trip));
}

// ---------- Lista e balanço / List and balance ----------

function renderTrips() {
  const list = tripsOfMonth(state.trips, state.month);
  byId("tripList").replaceChildren(...list.map((trip) => {
    const { profit } = tripTotals(trip);
    const link = el("a", "",
      el("div", "", tripName(trip), el("small", "", formatDay(trip.date))),
      el("span", `amount ${signClass(profit)}`, formatMoney(profit)));
    link.href = `#/trip/${trip.id}`;
    return el("li", "", link);
  }));
  byId("noTrips").hidden = list.length > 0;
}

function line(label, value, className = "") {
  return el("div", `line ${className}`, el("span", "", label), el("span", "amount", value));
}

function renderBalance() {
  const balance = monthBalance(state.trips, state.month);
  const previous = monthBalance(state.trips, shiftMonth(state.month, -1));

  const total = el("div", "card balance-total",
    el("strong", "", t(balance.profit < 0 ? "monthLoss" : "monthProfit")),
    el("span", `profit ${signClass(balance.profit)}`, formatMoney(balance.profit)));

  const summary = el("div", "card",
    line(t(balance.count === 1 ? "tripCountOne" : "tripCount"), String(balance.count)),
    line(t("received"), formatMoney(balance.freight)),
    line(t("totalExpenses"), formatMoney(balance.expenses)));

  const cards = [total, summary];

  if (balance.expenses > 0) {
    const categories = el("div", "card", el("h2", "", t("byCategory")));
    const ordered = [...CATEGORIES].sort((a, b) => balance.byCategory[b] - balance.byCategory[a]);
    for (const name of ordered) {
      const cents = balance.byCategory[name];
      const share = cents / balance.expenses;
      const fill = el("div");
      fill.style.width = `${share * 100}%`;
      categories.append(
        line(`${t(name)} (${Math.round(share * 100)}%)`, formatMoney(cents)),
        el("div", "bar", fill));
    }
    cards.push(categories);
  }

  if (balance.count > 1 && balance.best !== balance.worst) {
    const highlight = (label, trip) => {
      const { profit } = tripTotals(trip);
      return el("div", "line",
        el("div", "", el("small", "", label), tripName(trip)),
        el("span", `amount ${signClass(profit)}`, formatMoney(profit)));
    };
    cards.push(el("div", "card",
      el("h2", "", t("highlights")),
      highlight(t("best"), balance.best),
      highlight(t("worst"), balance.worst)));
  }

  if (previous.count > 0) {
    const difference = balance.profit - previous.profit;
    cards.push(el("div", "card",
      line(`${t("previous")} (${formatMonth(shiftMonth(state.month, -1))})`, formatMoney(previous.profit)),
      line(t("difference"), (difference > 0 ? "+" : "") + formatMoney(difference), "total")));
  }

  byId("balanceView").replaceChildren(...cards);
}

function renderHome() {
  byId("monthName").textContent = formatMonth(state.month);
  renderTrips();
  renderBalance();
}

// ---------- Editor ----------

function renderResult() {
  const { profit, expenses } = tripTotals(state.current);
  byId("profitLabel").textContent = t(profit < 0 ? "loss" : "profit");
  byId("spentLine").textContent = `${formatMoney(expenses)} ${t("spent")}`;
  byId("profitValue").textContent = formatMoney(profit);
  byId("profitValue").className = `profit ${signClass(profit)}`;
}

function renderExpenses() {
  const trip = state.current;
  byId("expenseList").replaceChildren(...[...trip.expenses].reverse().map((expense) => {
    const remove = el("button", "", "✕");
    remove.type = "button";
    remove.setAttribute("aria-label",
      `${t("remove")}: ${t(expense.category)} ${formatMoney(expense.cents)}`);
    remove.addEventListener("click", () => {
      if (!confirm(t("confirmRemove"))) { return; }
      trip.expenses = trip.expenses.filter((item) => item.id !== expense.id);
      saveCurrent();
      renderExpenses();
      renderResult();
    });
    return el("li", "line",
      el("span", "", t(expense.category)),
      el("span", "amount", formatMoney(expense.cents)),
      remove);
  }));
  byId("noExpenses").hidden = trip.expenses.length > 0;
}

function renderCategories() {
  byId("categories").replaceChildren(...CATEGORIES.map((name) => {
    const button = el("button", "", t(name));
    button.type = "button";
    button.addEventListener("click", () => addExpense(name));
    return button;
  }));
}

function addExpense(category) {
  const input = byId("amount");
  const cents = parseMoney(input.value);
  if (cents === 0) {
    byId("amountHint").textContent = t("amountFirst");
    input.focus();
    return;
  }
  state.current.expenses.push({ id: newId(), category, cents, createdAt: Date.now() });
  input.value = "";
  byId("amountHint").textContent = t("addHint");
  saveCurrent();
  renderExpenses();
  renderResult();
}

function renderEditor() {
  const trip = state.current;
  byId("freight").value = formatField(trip.freightCents);
  byId("origin").value = trip.origin;
  byId("destination").value = trip.destination;
  byId("date").value = trip.date;
  byId("amountHint").textContent = t("addHint");
  renderCategories();
  renderExpenses();
  renderResult();
}

function emptyTrip() {
  // Mês atual: hoje. Outro mês: dia 1 dele, para o frete cair no mês que está na tela.
  // Current month: today. Another month: its day 1, so the trip lands in the month shown.
  const today = localDate();
  const now = Date.now();
  return {
    id: newId(),
    date: monthOf(today) === state.month ? today : `${state.month}-01`,
    origin: "",
    destination: "",
    freightCents: 0,
    expenses: [],
    createdAt: now,
    updatedAt: now,
  };
}

// ---------- Rotas / Routes ----------
// Cada tela tem um endereço (#/...), então o "voltar" do Android funciona.
// Each screen has an address (#/...), so the Android back button works.

function route() {
  const [, view, id] = location.hash.split("/");

  if (view === "trip") {
    const trip = id === "new" ? emptyTrip() : state.trips.find((item) => item.id === id);
    if (!trip) {
      location.replace("#/trips");
      return;
    }
    state.current = trip;
    byId("amount").value = "";
    document.body.dataset.view = "editor";
    renderEditor();
  } else {
    // Ao sair do frete, mostra o mês dele / When leaving a trip, show its month
    if (state.current && state.trips.includes(state.current)) {
      state.month = monthOf(state.current.date);
    }
    state.current = null;
    const name = view === "balance" ? "balance" : "trips";
    document.body.dataset.view = name;
    byId("tabTrips").toggleAttribute("aria-current", false);
    byId("tabBalance").toggleAttribute("aria-current", false);
    byId(name === "trips" ? "tabTrips" : "tabBalance").setAttribute("aria-current", "page");
    renderHome();
  }
  scrollTo(0, 0);
}

// ---------- Idioma e tema / Language and theme ----------

function applyLang() {
  document.documentElement.lang = locale();
  document.title = t("title");
  for (const node of document.querySelectorAll("[data-i18n]")) {
    node.textContent = t(node.dataset.i18n);
  }
  byId("langBtn").textContent = state.lang === "pt" ? "EN" : "PT";
  const site = state.lang === "pt" ? "https://iamfabri.com/pt-br/" : "https://iamfabri.com/";
  byId("privacyLink").href = site + "privacy/";
  byId("privacyLink").textContent = state.lang === "pt" ? "Privacidade" : "Privacy";
  byId("contactLink").href = site + "contact/";
  byId("contactLink").textContent = state.lang === "pt" ? "Contato" : "Contact";
  byId("langBtn").setAttribute("aria-label", t("language"));
  byId("themeBtn").setAttribute("aria-label", t("theme"));
  byId("prevMonth").setAttribute("aria-label", t("prevMonth"));
  byId("nextMonth").setAttribute("aria-label", t("nextMonth"));
  byId("amount").setAttribute("aria-label", t("amount"));
  byId("installText").textContent = t(isIos ? "installIos" : "installOther");
}

const systemDark = matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
  const theme = readPref("theme") ?? (systemDark.matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111513" : "#f3f4f1";
}

// ---------- Instalação / Installation ----------

// iPad recente se apresenta como Mac, mas tem toque / Recent iPads claim to be a Mac, but have touch
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
const isInstalled = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let installPrompt = null;

function setUpInstallTip() {
  const tip = byId("installTip");
  const dismissed = readPref("install-dismissed") === "yes";
  if (isIos && !isInstalled && !dismissed) { tip.hidden = false; }

  // Android e computador avisam quando dá para instalar; o iPhone não tem esse aviso.
  // Android and desktop tell when it can be installed; iPhone has no such event.
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    byId("installBtn").hidden = false;
    if (!dismissed) { tip.hidden = false; }
  });
  addEventListener("appinstalled", () => { tip.hidden = true; });

  byId("installBtn").addEventListener("click", () => {
    installPrompt?.prompt();
    installPrompt = null;
    tip.hidden = true;
  });
  byId("installDismiss").addEventListener("click", () => {
    writePref("install-dismissed", "yes");
    tip.hidden = true;
  });
}

// ---------- Eventos / Events ----------

function setUpEvents() {
  byId("newTrip").addEventListener("click", () => { location.hash = "#/trip/new"; });
  byId("backBtn").addEventListener("click", () => { location.hash = "#/trips"; });
  byId("prevMonth").addEventListener("click", () => { state.month = shiftMonth(state.month, -1); renderHome(); });
  byId("nextMonth").addEventListener("click", () => { state.month = shiftMonth(state.month, 1); renderHome(); });

  const freight = byId("freight");
  freight.addEventListener("input", () => {
    state.current.freightCents = parseMoney(freight.value);
    saveCurrent();
    renderResult();
  });
  freight.addEventListener("blur", () => {
    if (state.current) { freight.value = formatField(state.current.freightCents); }
  });

  for (const name of ["origin", "destination"]) {
    byId(name).addEventListener("input", (event) => {
      state.current[name] = event.target.value;
      saveCurrent();
    });
  }

  byId("date").addEventListener("change", (event) => {
    // Sem data o frete não teria mês: volta para a anterior.
    // With no date the trip would have no month: go back to the previous one.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) {
      event.target.value = state.current.date;
      return;
    }
    state.current.date = event.target.value;
    saveCurrent();
  });

  // Tocar num campo de dinheiro seleciona o valor / Tapping a money field selects its value
  for (const input of [freight, byId("amount")]) {
    input.addEventListener("focus", () => setTimeout(() => input.select(), 0));
  }
  // "OK" do teclado fecha o teclado / Keyboard "Done" closes the keyboard
  byId("editorView").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.tagName === "INPUT") { event.target.blur(); }
  });

  byId("deleteTrip").addEventListener("click", async () => {
    const trip = state.current;
    const isSaved = state.trips.includes(trip);
    if (isSaved) {
      if (!confirm(t("confirmDelete"))) { return; }
      state.trips = state.trips.filter((item) => item !== trip);
      await store(() => deleteTrip(trip.id));
    }
    location.replace("#/trips");
  });

  byId("langBtn").addEventListener("click", () => {
    state.lang = state.lang === "pt" ? "en" : "pt";
    writePref("lang", state.lang);
    applyLang();
    if (state.current) {
      renderEditor();
    } else {
      renderHome();
    }
  });
  byId("themeBtn").addEventListener("click", () => {
    writePref("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    applyTheme();
  });
  systemDark.addEventListener("change", applyTheme);
  addEventListener("hashchange", route);
}

// ---------- Início / Start ----------

async function start() {
  if (readPref("lang") === "en") { state.lang = "en"; }
  applyTheme();
  applyLang();
  setUpInstallTip();
  await store(async () => { state.trips = await getTrips(); });
  setUpEvents();
  route();
  navigator.serviceWorker?.register("sw.js").catch(console.error);
}

start();
