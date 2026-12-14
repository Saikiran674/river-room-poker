CREATE TABLE IF NOT EXISTS voice_frames (room TEXT, sender TEXT, slot INTEGER, seq INTEGER, at INTEGER, body TEXT, PRIMARY KEY(room,sender,slot));
