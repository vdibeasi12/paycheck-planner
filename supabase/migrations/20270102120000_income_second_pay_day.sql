-- Jan 2 2027 (product audit, Phase 2; Vince approved the database change).
--
-- "Twice a month" pay (frequency = 'semimonthly'): paid on two fixed days
-- every month, e.g. the 1st and 15th, or the 15th and the last day. The
-- first day is the row's existing next_pay_date; this column holds the
-- second. 1-31, where 31 means "the last day of the month" (the app clamps
-- it, so it lands on Feb 28/29). Null for every other frequency.
--
-- Additive and nullable: no existing row changes, and no existing query or
-- policy is affected (RLS on public.income covers the new column as-is).
-- The app reads it with select("*"), so it works before and after this runs.
alter table public.income
  add column if not exists second_pay_day smallint
  check (second_pay_day between 1 and 31);

-- Let the API see the new column right away instead of after its next
-- schema cache refresh.
notify pgrst, 'reload schema';
