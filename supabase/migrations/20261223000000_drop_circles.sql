-- Family Circle was cut from the product (see docs/adr/0005-scope-reflection-only.md).
-- The init migration stays in history because it is already applied; this removes its tables.
drop table if exists public.circle_reflections;
drop table if exists public.circle_members;
drop table if exists public.circles;
