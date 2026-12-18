-- A budget is now a range. Existing groups keep their amount as both ends,
-- so nothing changes for them until the organizer edits it.
ALTER TABLE "Group" RENAME COLUMN "budget" TO "budgetMax";
ALTER TABLE "Group" ADD COLUMN "budgetMin" INTEGER;
UPDATE "Group" SET "budgetMin" = "budgetMax";
ALTER TABLE "Group" ALTER COLUMN "budgetMin" SET NOT NULL;
