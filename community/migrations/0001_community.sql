CREATE TABLE posts (
 id TEXT PRIMARY KEY, project TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
 body TEXT NOT NULL, url TEXT NOT NULL, author TEXT NOT NULL, official INTEGER NOT NULL,
 pinned INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'open', created INTEGER NOT NULL,
 request_id TEXT NOT NULL, UNIQUE(author,request_id)
);
CREATE INDEX feed ON posts(hidden,pinned DESC,created DESC);
CREATE INDEX project_feed ON posts(project,hidden,created DESC);
CREATE INDEX post_author ON posts(author,created);
CREATE TABLE replies (
 id TEXT PRIMARY KEY, post TEXT NOT NULL REFERENCES posts, parent TEXT REFERENCES replies,
 author TEXT NOT NULL, official INTEGER NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL,
 hidden INTEGER NOT NULL DEFAULT 0, request_id TEXT NOT NULL, UNIQUE(author,request_id)
);
CREATE INDEX thread ON replies(post,hidden,created);
CREATE INDEX reply_author ON replies(author,created);
CREATE TABLE reactions (actor TEXT NOT NULL, post TEXT NOT NULL REFERENCES posts, action TEXT NOT NULL,
 PRIMARY KEY(actor,post,action));
CREATE INDEX counts ON reactions(post,action);
CREATE TABLE follows(actor TEXT NOT NULL,project TEXT NOT NULL,since INTEGER NOT NULL,PRIMARY KEY(actor,project));
CREATE INDEX by_project ON follows(project);
CREATE TABLE inbox(seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, post TEXT NOT NULL REFERENCES posts,
 reply TEXT, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX user_inbox ON inbox(actor,seen,seq);
CREATE TRIGGER updates AFTER INSERT ON posts WHEN new.official=1 BEGIN
 INSERT INTO inbox(actor,post,created) SELECT actor,new.id,new.created FROM follows WHERE project=new.project AND actor<>new.author;
END;
CREATE TRIGGER mentions AFTER INSERT ON replies BEGIN
 INSERT INTO inbox(actor,post,reply,created)
 SELECT recipient,new.post,new.id,new.created FROM (
 SELECT author recipient FROM posts WHERE id=new.post UNION SELECT author FROM replies WHERE id=new.parent
 ) WHERE recipient<>new.author;
END;
CREATE TABLE outbox(post TEXT NOT NULL REFERENCES posts,channel TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'pending',
 attempts INTEGER NOT NULL DEFAULT 0,next_at INTEGER NOT NULL DEFAULT 0,updated INTEGER NOT NULL,
 PRIMARY KEY(post,channel));
CREATE INDEX pending ON outbox(state,next_at);
CREATE TABLE tokens(digest TEXT PRIMARY KEY,actor TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE INDEX token_owner ON tokens(actor);
CREATE TABLE reports(post TEXT REFERENCES posts,actor TEXT,reason TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(post,actor));
