/**
 * What the statistics say about sold entries (1.19). Pure, so the rules are
 * covered by a test and not only by a look at the page.
 *
 * Money is added up in cents: summing decimal prices as floating point numbers
 * gives 1343.6100000000001, and that would be shown to the person as such.
 */

/** The status of an entry that counts as stock: counters and the total value use only these. */
export const HOLDING_STATUS = "OWNED";

export type SaleRow = {
  collectionStatus: string;
  purchasePrice: number | null;
  soldPrice: number | null;
};

export type SalesSummary = {
  /** Entries with status sold, with or without a price. */
  count: number;
  /** Sum of the sale prices that are known. */
  revenue: number;
  /** Sum of (sale price - purchase price) over the entries where both are known. */
  profit: number;
  /** How many sold entries have no sale price, so the figures above leave them out. */
  withoutPrice: number;
};

const toCents = (euros: number): number => Math.round(euros * 100);

export function summarizeSales(rows: readonly SaleRow[]): SalesSummary {
  let count = 0;
  let revenue = 0;
  let profit = 0;
  let withoutPrice = 0;
  for (const row of rows) {
    if (row.collectionStatus !== "SOLD") continue;
    count += 1;
    if (row.soldPrice === null) {
      withoutPrice += 1;
      continue;
    }
    revenue += toCents(row.soldPrice);
    // Without a purchase price there is no profit to speak of; the sale still counts as revenue.
    if (row.purchasePrice !== null) profit += toCents(row.soldPrice) - toCents(row.purchasePrice);
  }
  return { count, revenue: revenue / 100, profit: profit / 100, withoutPrice };
}

/** Profit of one entry, or null when either price is missing. */
export function profitOf(purchasePrice: number | null, soldPrice: number | null): number | null {
  if (purchasePrice === null || soldPrice === null) return null;
  return (toCents(soldPrice) - toCents(purchasePrice)) / 100;
}
