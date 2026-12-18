-- 0010_realtime.sql: push queue and result changes to the client LEDs.
-- Realtime respects RLS, so each user only receives rows from their own studios.
alter publication supabase_realtime add table publishing_queue, publishing_results;
