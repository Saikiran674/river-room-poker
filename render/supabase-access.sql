CREATE ROLE chai_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA public,chai TO chai_app;
GRANT SELECT,INSERT,UPDATE ON public.rooms TO chai_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.voice_frames TO chai_app;
CREATE POLICY game_rooms ON public.rooms TO chai_app USING(true) WITH CHECK(true);
CREATE POLICY game_voice ON public.voice_frames TO chai_app USING(true) WITH CHECK(true);
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA chai TO chai_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA chai TO chai_app;
REVOKE ALL ON FUNCTION chai.save_result() FROM PUBLIC;
ALTER FUNCTION chai.save_result() SET search_path=pg_catalog,chai;
DO $body$
DECLARE item record;
BEGIN
 FOR item IN SELECT tablename FROM pg_tables WHERE schemaname='chai' LOOP
 EXECUTE format('ALTER TABLE chai.%I ENABLE ROW LEVEL SECURITY', item.tablename);
 EXECUTE format('CREATE POLICY app_only ON chai.%I TO chai_app USING(true) WITH CHECK(true)',item.tablename);
 END LOOP;
END $body$;
