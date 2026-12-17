-- Garde-fou au niveau base de données : deux réservations actives ne peuvent pas
-- se chevaucher sur le même véhicule, même sous requêtes concurrentes.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_period_valid" CHECK ("endAt" > "startAt");

ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_no_overlap"
  EXCLUDE USING gist (
    "vehicleId" WITH =,
    tsrange("startAt", "endAt", '[)') WITH &&
  ) WHERE (status IN ('PENDING', 'CONFIRMED', 'ACTIVE'));

ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_price_positive" CHECK ("dailyPrice" > 0);
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_range" CHECK ("rating" BETWEEN 1 AND 5);
