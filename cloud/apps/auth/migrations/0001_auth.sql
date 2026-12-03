CREATE TABLE auth_users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT
) STRICT;
CREATE TABLE memberships (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT,
  PRIMARY KEY (user_id, org_id)
) STRICT;
CREATE TABLE profiles (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id),
  local_id TEXT,
  name TEXT,
  org_id TEXT,
  linked_at INTEGER NOT NULL,
  UNIQUE (user_id, local_id)
) STRICT;
CREATE TABLE auth_codes (
  digest TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id),
  client_id TEXT NOT NULL,
  challenge TEXT NOT NULL,
  state TEXT NOT NULL,
  nonce TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  local_id TEXT NOT NULL,
  authenticated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX auth_codes_expiry ON auth_codes(expires_at);
CREATE TABLE browser_grants (
  digest TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX browser_grants_expiry ON browser_grants(expires_at);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profiles(id),
  refresh_hash TEXT UNIQUE NOT NULL,
  access_hash TEXT UNIQUE NOT NULL,
  access_until INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  authenticated_at INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE spent_refresh (
  digest TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  previous_access_hash TEXT NOT NULL,
  used_at INTEGER NOT NULL
) STRICT;
CREATE INDEX spent_refresh_family ON spent_refresh(family_id);
CREATE TABLE server_requests (
  id TEXT PRIMARY KEY NOT NULL,
  claim_hash TEXT NOT NULL,
  user_code_hash TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','denied','claimed','closed')),
  user_id TEXT REFERENCES auth_users(id),
  authenticated_at INTEGER,
  binding TEXT NOT NULL,
  display TEXT NOT NULL,
  next_poll INTEGER NOT NULL,
  interval_ms INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX server_requests_expiry ON server_requests(expires_at);
CREATE TABLE connector_keys (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  machine_id TEXT NOT NULL,
  public_key TEXT NOT NULL,
  PRIMARY KEY (user_id, machine_id)
) STRICT;
CREATE TABLE connector_proof_nonces (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  machine_id TEXT NOT NULL,
  nonce TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (user_id,machine_id,nonce)
) STRICT;
CREATE INDEX connector_nonce_expiry ON connector_proof_nonces(expires_at);
