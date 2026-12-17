ALTER TABLE chai.members ADD COLUMN IF NOT EXISTS cosmetics jsonb NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS rooms_recent ON public.rooms(updated DESC);
CREATE TABLE IF NOT EXISTS public.feedback_reports (
 id text PRIMARY KEY, actor text NOT NULL, created bigint NOT NULL,
 room text NOT NULL, mode text NOT NULL, body text NOT NULL, details text NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_actor_date ON public.feedback_reports(actor,created DESC);
ALTER TABLE public.feedback_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.feedback_reports FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.feedback_reports TO chai_app;
DROP POLICY IF EXISTS app_only ON public.feedback_reports;
CREATE POLICY app_only ON public.feedback_reports TO chai_app USING(true) WITH CHECK(true);
