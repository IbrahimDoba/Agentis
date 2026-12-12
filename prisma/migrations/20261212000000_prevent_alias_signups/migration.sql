-- Do not rewrite or merge existing accounts. Serialize new claims for a given
-- mailbox so simultaneous signup requests cannot bypass the duplicate check.
CREATE FUNCTION dz_account_email(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT CASE WHEN split_part(lower(trim(value)), '@', 2) IN ('gmail.com', 'googlemail.com')
    THEN replace(split_part(split_part(lower(trim(value)), '@', 1), '+', 1), '.', '') || '@gmail.com'
    ELSE lower(trim(value)) END
$$;

CREATE FUNCTION dz_check_account_email() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.email IS NOT DISTINCT FROM OLD.email
      AND NEW."resellerId" IS NOT DISTINCT FROM OLD."resellerId" THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW."resellerId" || ':' || dz_account_email(NEW.email), 0));
  IF EXISTS (SELECT 1 FROM "User" WHERE "resellerId" = NEW."resellerId"
      AND dz_account_email(email) = dz_account_email(NEW.email) AND id <> NEW.id) THEN
    RAISE EXCEPTION 'An account with this email already exists' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER dz_check_account_email_trigger BEFORE INSERT OR UPDATE OF email, "resellerId"
ON "User" FOR EACH ROW EXECUTE FUNCTION dz_check_account_email();
