// No HTTP entry point. Call issueSession only after password or email verification.
// db must be the private primary containing users, never the public catalog.
export async function digest(value) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
}
function randomSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export async function issueSession(
  db,
  userId,
  previous,
  now,
  policy,
  credential,
) {
  const raw = randomSecret();
  // Recheck credential and subscription after the expensive KDF, in the write transaction.
  const guard = credential
    ? " AND sub_token=? AND EXISTS (SELECT 1 FROM account_credentials c WHERE c.id=? AND c.user_id=users.id AND c.password_hash=?)"
    : "";
  const args = credential
    ? [credential.sub_token, credential.id, credential.password_hash]
    : [];
  const queries = [
    db
      .prepare(
        `INSERT INTO resource_identities(user_id,subject)
      SELECT id,? FROM users WHERE id=? AND enabled=1
      ON CONFLICT(user_id) DO NOTHING`,
      )
      .bind(crypto.randomUUID(), userId),
    db
      .prepare(
        `INSERT INTO resource_sessions(token_hash,user_id,expires_at)
      SELECT ?,id,? FROM users WHERE id=? AND enabled=1 AND NOT EXISTS(SELECT 1 FROM account_holds WHERE user_id=users.id)` +
          guard,
      )
      .bind(await digest(raw), now + policy.session_seconds, userId, ...args),
  ];
  if (previous)
    queries.push(
      db
        .prepare(
          `DELETE FROM resource_sessions WHERE token_hash=?
    AND EXISTS(SELECT 1 FROM resource_sessions WHERE token_hash=?)`,
        )
        .bind(await digest(previous), await digest(raw)),
    );
  const result = await db.batch(queries);
  return result[1].meta.changes === 1 ? raw : null;
}

export async function identity(db, raw, now) {
  return db
    .prepare(
      `SELECT i.subject AS id FROM resource_sessions s
    JOIN resource_identities i USING(user_id) JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.enabled=1`,
    )
    .bind(await digest(raw), now)
    .first();
}

export async function revoke(db, raw) {
  await db
    .prepare("DELETE FROM resource_sessions WHERE token_hash=?")
    .bind(await digest(raw))
    .run();
}

export async function authorize(db, session, client, challenge, now, policy) {
  if (
    !Object.hasOwn(policy.callbacks, client) ||
    !/^[A-Za-z0-9_-]{43}$/.test(challenge)
  )
    return null;
  const raw = randomSecret();
  const result = await db
    .prepare(
      `INSERT INTO resource_codes(code_hash,session_hash,client_id,challenge,expires_at)
    SELECT ?,s.token_hash,?,?,? FROM resource_sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.enabled=1
    AND (?!='issuer' OR NOT (u.username='demo' AND u.email='demo@lilyco.dev'))`,
    )
    .bind(
      await digest(raw),
      client,
      challenge,
      now + policy.code_seconds,
      await digest(session),
      now,
      client,
    )
    .run();
  return result.meta.changes === 1 ? raw : null;
}

export async function exchange(db, code, client, verifier, now, policy) {
  if (
    !Object.hasOwn(policy.callbacks, client) ||
    !/^[A-Za-z0-9_-]{43}$/.test(code) ||
    !/^[A-Za-z0-9_-]{43,128}$/.test(verifier)
  )
    return null;
  const challenge = btoa(
    String.fromCharCode(...new Uint8Array(await digest(verifier))),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const hash = await digest(code);
  // D1 batch serializes the read and consume. Invalid PKCE never burns a code.
  const valid = `FROM resource_codes c JOIN resource_sessions s ON s.token_hash=c.session_hash
    JOIN resource_identities i ON i.user_id=s.user_id JOIN users u ON u.id=s.user_id
    WHERE u.enabled=1 AND c.code_hash=? AND c.client_id=? AND c.challenge=? AND c.expires_at>? AND s.expires_at>?`;
  const args = [hash, client, challenge, now, now];
  const [found, consumed] = await db.batch([
    db
      .prepare("SELECT i.subject AS id,s.user_id AS owner_id " + valid)
      .bind(...args),
    db
      .prepare(
        "DELETE FROM resource_codes WHERE code_hash IN (SELECT c.code_hash " +
          valid +
          ")",
      )
      .bind(...args),
  ]);
  if (consumed.meta.changes !== 1 || found.results.length !== 1) return null;
  const identity = found.results[0];
  return client === "issuer" ? identity : { id: identity.id };
}
