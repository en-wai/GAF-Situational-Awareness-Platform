-- Enable PostGIS spatial functions/types for this database.
-- Must run before any table uses the `geometry` type.
CREATE EXTENSION IF NOT EXISTS postgis;

-- Enable pgcrypto so demo user passwords can be hashed with crypt()/bcrypt
-- directly in seed SQL, instead of seeding plaintext or fake hash strings.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
