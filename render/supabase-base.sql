CREATE TABLE public.rooms(code text PRIMARY KEY,data text NOT NULL,rev integer DEFAULT 0,updated bigint);
CREATE TABLE public.voice_frames(room text,sender text,slot integer,seq integer,at bigint,body text,PRIMARY KEY(room,sender,slot));
REVOKE ALL PRIVILEGES ON public.rooms,public.voice_frames FROM PUBLIC, anon, authenticated;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_frames ENABLE ROW LEVEL SECURITY;
