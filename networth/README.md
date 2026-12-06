# Catatan Hartaku (pribadi)

Next.js + Tailwind + Supabase. Data tersimpan di Postgres Supabase, hanya bisa diakses akunmu (RLS).

## Setup
1. Buat project di supabase.com, lalu SQL Editor -> jalankan isi `supabase/schema.sql`.
2. Authentication -> Users -> Add user (email + password milikmu).
3. Authentication -> Sign In / Providers -> matikan "Allow new users to sign up" (supaya hanya kamu yang bisa masuk).
4. Salin `.env.example` jadi `.env.local`, isi URL dan anon key (Project Settings -> API).
5. `npm install` lalu `npm run dev`.

## Deploy (Vercel)
Push ke GitHub, import di vercel.com, isi 2 environment variable yang sama, Deploy.
