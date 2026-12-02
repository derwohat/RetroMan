import test from "node:test";
import assert from "node:assert/strict";
import { parseItemFields } from "./itemFields.ts";

const ok = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const bad = (r) => { assert.equal(r.ok, false, JSON.stringify(r)); return r; };

test("marking an entry as sold takes the price and the day", () => {
  const d = ok(parseItemFields({ collectionStatus: "SOLD", soldPrice: "999,00", soldDate: "2023-01-10" }));
  assert.equal(d.collectionStatus, "SOLD");
  assert.equal(d.soldPrice, 999);
  assert.equal(d.soldDate.toISOString(), "2023-01-10T00:00:00.000Z");
});

test("a sale without price or day is allowed", () => {
  const d = ok(parseItemFields({ collectionStatus: "SOLD" }));
  assert.equal(d.collectionStatus, "SOLD");
  assert.equal("soldPrice" in d, false);
});

test("taking an entry back clears the sale", () => {
  const d = ok(parseItemFields({ collectionStatus: "OWNED" }, "SOLD"));
  assert.equal(d.soldPrice, null);
  assert.equal(d.soldDate, null);
});

test("sale data on an entry that is not sold is refused", () => {
  bad(parseItemFields({ soldPrice: 10 }));                       // a new entry is owned
  bad(parseItemFields({ soldDate: "2023-01-10" }, "OWNED"));
  bad(parseItemFields({ collectionStatus: "WISHLIST", soldPrice: 10 }));
  bad(parseItemFields({ collectionStatus: "OWNED", soldDate: "2023-01-10" }, "SOLD"));
});

test("an entry that is already sold may have its sale edited", () => {
  const d = ok(parseItemFields({ soldPrice: 1200 }, "SOLD"));
  assert.equal(d.soldPrice, 1200);
  assert.equal("collectionStatus" in d, false);
});

test("clearing the sale data of a sold entry is fine", () => {
  const d = ok(parseItemFields({ soldPrice: null, soldDate: "" }, "SOLD"));
  assert.equal(d.soldPrice, null);
  assert.equal(d.soldDate, null);
});

test("bad sale values name their field", () => {
  assert.equal(bad(parseItemFields({ collectionStatus: "SOLD", soldPrice: "viel" })).field, "soldPrice");
  assert.equal(bad(parseItemFields({ collectionStatus: "SOLD", soldPrice: -5 })).field, "soldPrice");
  assert.equal(bad(parseItemFields({ collectionStatus: "SOLD", soldDate: "31.02.2026" })).field, "soldDate");
  assert.equal(bad(parseItemFields({ collectionStatus: "VERKAUFT" })).field, "collectionStatus");
});

test("the existing rules still hold", () => {
  assert.equal(bad(parseItemFields({ purchasePrice: -1 })).field, "purchasePrice");
  assert.equal(ok(parseItemFields({ collectionStatus: "WISHLIST" })).collectionStatus, "WISHLIST");
});
