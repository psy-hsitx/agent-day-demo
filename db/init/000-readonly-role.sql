CREATE ROLE app_readonly LOGIN PASSWORD 'app_readonly';
GRANT CONNECT ON DATABASE app TO app_readonly;
GRANT USAGE ON SCHEMA public TO app_readonly;
REVOKE TEMPORARY ON DATABASE app FROM PUBLIC;
ALTER ROLE app_readonly SET default_transaction_read_only = on;
ALTER ROLE app_readonly SET statement_timeout = '10s';
