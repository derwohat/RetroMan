-- Status "sold" with the price and the day of the sale (1.19). Additive only:
-- a new enum value and two new empty columns, no existing row changes.
ALTER TYPE "CollectionStatus" ADD VALUE 'SOLD';
ALTER TABLE "Item" ADD COLUMN "soldPrice" DECIMAL(10,2),
ADD COLUMN "soldDate" TIMESTAMP(3);
