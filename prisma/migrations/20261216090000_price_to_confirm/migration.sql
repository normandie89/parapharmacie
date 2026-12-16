-- Articles ordered without a price ("prix à confirmer")
ALTER TABLE "OrderItem" ADD COLUMN "priceToConfirm" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "OrderItem" ADD COLUMN "stockTracked" BOOLEAN NOT NULL DEFAULT true;
