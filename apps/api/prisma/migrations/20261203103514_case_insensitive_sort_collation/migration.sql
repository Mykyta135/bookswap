-- Alphabetical order that ignores case ("alpha" before "Charlie"), independent of the server's
-- libc locale: Alpine/musl images sort byte-wise. ICU's root collation is deterministic, so
-- equality, unique indexes and ILIKE behave as before. Prisma doesn't model column collations,
-- so this lives in SQL only.
ALTER TABLE "books" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
ALTER TABLE "books" ALTER COLUMN "author" TYPE TEXT COLLATE "und-x-icu";
ALTER TABLE "users" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
