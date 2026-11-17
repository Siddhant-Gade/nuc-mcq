// ponytail: dummy env so modules that validate config at import time can load under `npm test`.
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
process.env.SUPABASE_JWT_ISSUER ??= 'https://test.supabase.co/auth/v1';
