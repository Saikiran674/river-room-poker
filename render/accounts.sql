-- Only the server's database role should use this schema.
CREATE SCHEMA IF NOT EXISTS chai;
REVOKE ALL ON SCHEMA chai FROM PUBLIC;
CREATE TABLE IF NOT EXISTS chai.members (
 uid uuid PRIMARY KEY,
 handle text NOT NULL UNIQUE CHECK(handle ~ '^[a-z0-9_]{3,16}$'),
 gender text NOT NULL CHECK(gender IN ('Male','Female')),
 avatar text NOT NULL, color text NOT NULL, bio text NOT NULL DEFAULT '',
 favorite text NOT NULL DEFAULT 'poker',
 seen bigint NOT NULL, joined bigint NOT NULL,
 suspended boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS chai.results (
 uid uuid REFERENCES chai.members ON DELETE CASCADE,
 match_key uuid, played bigint NOT NULL, game text NOT NULL, room text NOT NULL,
 label text NOT NULL, won boolean NOT NULL, PRIMARY KEY(uid,match_key)
);
CREATE INDEX IF NOT EXISTS results_member_date ON chai.results(uid,played DESC);
CREATE TABLE IF NOT EXISTS chai.friends (
 sender uuid REFERENCES chai.members ON DELETE CASCADE,
 recipient uuid REFERENCES chai.members ON DELETE CASCADE,
 accepted boolean NOT NULL DEFAULT false, CHECK(sender<>recipient), PRIMARY KEY(sender,recipient)
);
CREATE UNIQUE INDEX IF NOT EXISTS unique_pair ON chai.friends(least(sender,recipient),greatest(sender,recipient));
CREATE TABLE IF NOT EXISTS chai.invites (
 recipient uuid REFERENCES chai.members ON DELETE CASCADE,
 sender uuid REFERENCES chai.members ON DELETE CASCADE,
 room text NOT NULL, created bigint NOT NULL, PRIMARY KEY(recipient,room)
);
CREATE TABLE IF NOT EXISTS chai.clubs (
 id uuid PRIMARY KEY, owner uuid REFERENCES chai.members ON DELETE CASCADE,
 title text NOT NULL
);
CREATE TABLE IF NOT EXISTS chai.roster (
 club uuid REFERENCES chai.clubs ON DELETE CASCADE,
 uid uuid REFERENCES chai.members ON DELETE CASCADE,
 PRIMARY KEY(club,uid)
);
CREATE TABLE IF NOT EXISTS chai.posts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, club uuid REFERENCES chai.clubs ON DELETE CASCADE,
 uid uuid REFERENCES chai.members ON DELETE CASCADE, body text NOT NULL, created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS chai.news (id integer PRIMARY KEY, body text NOT NULL);
-- Capture a result in the same transaction as the authoritative room update.
CREATE OR REPLACE FUNCTION chai.save_result() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE final jsonb; player jsonb;
BEGIN
 final := (NEW.data::jsonb)->'accountResult';
 IF final IS NULL OR final->>'key' IS NOT DISTINCT FROM (OLD.data::jsonb)->'accountResult'->>'key' THEN RETURN NEW; END IF;
 FOR player IN SELECT * FROM jsonb_array_elements(final->'players') LOOP
 INSERT INTO chai.results(uid,match_key,played,game,room,label,won)
 SELECT uid,(final->>'key')::uuid,(final->>'at')::bigint,final->>'mode',NEW.code,final->>'title',(player->>'won')::boolean
 FROM chai.members WHERE uid=(player->>'uid')::uuid ON CONFLICT DO NOTHING;
 END LOOP;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER save_match AFTER UPDATE OF data ON rooms FOR EACH ROW EXECUTE FUNCTION chai.save_result();

ALTER TABLE chai.members ADD COLUMN IF NOT EXISTS cosmetics jsonb NOT NULL DEFAULT '{}';
