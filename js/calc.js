// Contas do app, sem tela e sem banco, para poderem ser testadas sozinhas.
// App calculations, with no screen and no database, so they can be tested alone.
//
// Todo valor é guardado em centavos (inteiro): 0.1 + 0.2 não dá 0.3 em JavaScript.
// Every amount is stored in cents (integer): 0.1 + 0.2 is not 0.3 in JavaScript.

export const CATEGORIES = ["fuel", "toll", "food", "tire"];

const MAX_CENTS = 99_999_999_999;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const plain = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Aceita "1.300,50", "1300.50", "1,300.50" e "1.300" (mil e trezentos).
// Accepts "1.300,50", "1300.50", "1,300.50" and "1.300" (thirteen hundred).
export function parseMoney(raw) {
  const text = String(raw ?? "").replace(/[^\d.,]/g, "");
  // Só é decimal se vierem 1 ou 2 dígitos depois do último separador.
  // It is a decimal only if 1 or 2 digits follow the last separator.
  const match = text.match(/^(.*)[.,](\d{1,2})$/);
  const whole = (match ? match[1] : text).replace(/\D/g, "");
  const decimals = match ? match[2].padEnd(2, "0") : "00";
  const cents = Number((whole || "0") + decimals);
  return Math.min(cents, MAX_CENTS);
}

export function formatMoney(cents) {
  return brl.format(cents / 100);
}

// Sem o "R$", para dentro do campo / Without "R$", for inside the field
export function formatField(cents) {
  return cents > 0 ? plain.format(cents / 100) : "";
}

export function tripTotals(trip) {
  const byCategory = Object.fromEntries(CATEGORIES.map((name) => [name, 0]));
  let expenses = 0;
  for (const expense of trip.expenses) {
    byCategory[expense.category] += expense.cents;
    expenses += expense.cents;
  }
  return {
    freight: trip.freightCents,
    byCategory,
    expenses,
    profit: trip.freightCents - expenses,
  };
}

// "2026-12-24" -> "2026-12"
export function monthOf(date) {
  return date.slice(0, 7);
}

export function shiftMonth(month, delta) {
  const [year, number] = month.split("-").map(Number);
  const index = year * 12 + (number - 1) + delta;
  const newYear = String(Math.floor(index / 12)).padStart(4, "0");
  return `${newYear}-${String((index % 12) + 1).padStart(2, "0")}`;
}

// Data local do aparelho; toISOString() usaria UTC e viraria o dia às 21h.
// Local device date; toISOString() would use UTC and flip the day at 9 pm.
export function localDate(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function tripsOfMonth(trips, month) {
  return trips
    .filter((trip) => monthOf(trip.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export function monthBalance(trips, month) {
  const list = tripsOfMonth(trips, month);
  const balance = {
    count: list.length,
    freight: 0,
    expenses: 0,
    profit: 0,
    byCategory: Object.fromEntries(CATEGORIES.map((name) => [name, 0])),
    best: null,
    worst: null,
  };
  let bestProfit = -Infinity;
  let worstProfit = Infinity;
  for (const trip of list) {
    const totals = tripTotals(trip);
    balance.freight += totals.freight;
    balance.expenses += totals.expenses;
    balance.profit += totals.profit;
    for (const name of CATEGORIES) {
      balance.byCategory[name] += totals.byCategory[name];
    }
    if (totals.profit > bestProfit) {
      bestProfit = totals.profit;
      balance.best = trip;
    }
    if (totals.profit < worstProfit) {
      worstProfit = totals.profit;
      balance.worst = trip;
    }
  }
  return balance;
}
