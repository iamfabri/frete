import test from "node:test";
import assert from "node:assert/strict";
import {
  formatField, localDate, monthBalance, parseMoney, shiftMonth, tripTotals, tripsOfMonth,
} from "../js/calc.js";

const trip = (id, date, freightCents, expenses = [], createdAt = 0) => ({
  id, date, freightCents, createdAt,
  expenses: expenses.map(([category, cents], i) => ({ id: `${id}-${i}`, category, cents })),
});

test("parseMoney entende os formatos comuns / reads the common formats", () => {
  const cases = {
    "5000": 500000, "1.300,50": 130050, "1300.50": 130050, "1,300.50": 130050,
    "1.300": 130000, "1.234.567": 123456700, "12,5": 1250, ",50": 50, "12,": 1200,
    "R$ 30,00": 3000, "": 0, "abc": 0,
  };
  for (const [raw, cents] of Object.entries(cases)) {
    assert.equal(parseMoney(raw), cents, raw);
  }
  assert.equal(parseMoney(undefined), 0);
});

test("formatField e parseMoney são inversos / are inverses", () => {
  for (const cents of [1, 50, 1250, 130000, 123456789]) {
    assert.equal(parseMoney(formatField(cents)), cents);
  }
});

test("tripTotals soma por categoria / adds up by category", () => {
  const totals = tripTotals(trip("a", "2026-12-01", 500000, [
    ["fuel", 130000], ["food", 15000], ["tire", 20000], ["toll", 1250], ["toll", 3000],
  ]));
  assert.equal(totals.byCategory.toll, 4250);
  assert.equal(totals.expenses, 169250);
  assert.equal(totals.profit, 330750);
});

test("shiftMonth vira o ano / crosses the year", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
});

test("localDate usa a data do aparelho / uses the device date", () => {
  assert.equal(localDate(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});

test("monthBalance só conta o mês pedido / counts only the given month", () => {
  const trips = [
    trip("a", "2026-12-01", 500000, [["fuel", 100000]]),
    trip("b", "2026-12-31", 100000, [["fuel", 150000]]),
    trip("c", "2027-01-01", 900000),
  ];
  const balance = monthBalance(trips, "2026-12");
  assert.equal(balance.count, 2);
  assert.equal(balance.freight, 600000);
  assert.equal(balance.profit, 350000);
  assert.equal(balance.best.id, "a");
  assert.equal(balance.worst.id, "b");
  assert.equal(monthBalance(trips, "2020-01").best, null);
});

test("tripsOfMonth põe o mais novo primeiro / puts the newest first", () => {
  const trips = [
    trip("a", "2026-12-01", 0), trip("b", "2026-12-05", 0, [], 1), trip("c", "2026-12-05", 0, [], 2),
  ];
  assert.deepEqual(tripsOfMonth(trips, "2026-12").map((t) => t.id), ["c", "b", "a"]);
});
