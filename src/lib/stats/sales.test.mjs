import test from "node:test";
import assert from "node:assert/strict";
import { profitOf, summarizeSales } from "./sales.ts";

// The five sold rows of the collector's own sheet (purchase price, sale price).
const SHEET = [
  { collectionStatus: "SOLD", purchasePrice: 272, soldPrice: 999 },
  { collectionStatus: "SOLD", purchasePrice: 259, soldPrice: 320 },
  { collectionStatus: "SOLD", purchasePrice: 150, soldPrice: 285 },
  { collectionStatus: "SOLD", purchasePrice: 339.39, soldPrice: 530 },
  { collectionStatus: "SOLD", purchasePrice: 325, soldPrice: 555 },
];

test("the five sales of the sheet add up to the sheet's own figures", () => {
  const s = summarizeSales(SHEET);
  assert.equal(s.count, 5);
  assert.equal(s.revenue, 2689);
  assert.equal(s.profit, 1343.61); // exactly, not 1343.6100000000001
  assert.equal(s.withoutPrice, 0);
});

test("only sold entries count", () => {
  const s = summarizeSales([...SHEET, { collectionStatus: "OWNED", purchasePrice: 50, soldPrice: null }, { collectionStatus: "WISHLIST", purchasePrice: null, soldPrice: null }]);
  assert.equal(s.count, 5);
  assert.equal(s.revenue, 2689);
});

test("a sale without a price is counted but adds no money", () => {
  const s = summarizeSales([{ collectionStatus: "SOLD", purchasePrice: 20, soldPrice: null }, { collectionStatus: "SOLD", purchasePrice: 10, soldPrice: 15.5 }]);
  assert.deepEqual(s, { count: 2, revenue: 15.5, profit: 5.5, withoutPrice: 1 });
});

test("a sale without a purchase price is revenue, not profit", () => {
  const s = summarizeSales([{ collectionStatus: "SOLD", purchasePrice: null, soldPrice: 40 }]);
  assert.deepEqual(s, { count: 1, revenue: 40, profit: 0, withoutPrice: 0 });
});

test("a loss is negative", () => {
  assert.equal(profitOf(100, 60), -40);
  assert.equal(summarizeSales([{ collectionStatus: "SOLD", purchasePrice: 100, soldPrice: 60 }]).profit, -40);
});

test("profit of one entry needs both prices", () => {
  assert.equal(profitOf(272, 999), 727);
  assert.equal(profitOf(null, 999), null);
  assert.equal(profitOf(272, null), null);
  assert.equal(profitOf(0.1, 0.3), 0.2); // no floating point residue
});

test("nothing sold gives zeros", () => {
  assert.deepEqual(summarizeSales([]), { count: 0, revenue: 0, profit: 0, withoutPrice: 0 });
});
