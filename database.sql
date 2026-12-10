-- ========================================================
-- SKEMA TABEL SUPABASE UNTUK APLIKASI WEB GARANSI VANCARE ADVAN
-- Jalankan query ini di Supabase SQL Editor (https://supabase.com)
-- ========================================================

CREATE TABLE IF NOT EXISTS vancare_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    customer_address TEXT,
    nama_md TEXT,
    product_category VARCHAR(100),
    product_name VARCHAR(150) NOT NULL,
    serial_number VARCHAR(100) NOT NULL,
    invoice_number VARCHAR(100),
    purchase_date DATE,
    issue_description TEXT NOT NULL,
    drive_file_id VARCHAR(255),
    drive_file_url TEXT,
    drive_file_name VARCHAR(255),
    photo_file_id VARCHAR(255),
    photo_url TEXT,
    photo_file_name VARCHAR(255),
    video_file_id VARCHAR(255),
    video_url TEXT,
    video_file_name VARCHAR(255),
    uploaded_files JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_google_drive BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    admin_notes TEXT,
    rejected_reason TEXT,
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS product_category VARCHAR(100);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS invoice_number VARCHAR(100);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS nama_md TEXT;
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS photo_file_id VARCHAR(255);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS photo_file_name VARCHAR(255);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS video_file_id VARCHAR(255);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS video_file_name VARCHAR(255);
ALTER TABLE vancare_claims ADD COLUMN IF NOT EXISTS uploaded_files JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Migrasi kolom MD dan tanggal pembelian untuk tabel klaim lama jika digunakan.
DO $$
BEGIN
    IF to_regclass('public.claims') IS NOT NULL THEN
        ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS nama_md TEXT;
        ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS purchase_date DATE;
        ALTER TABLE public.claims ADD COLUMN IF NOT EXISTS invoice_number VARCHAR(100);
    END IF;
END $$;

-- Kolom workflow internal admin. Backend dapat memakai salah satu tabel klaim ini.
DO $$
DECLARE
    target_table TEXT;
BEGIN
    FOREACH target_table IN ARRAY ARRAY['claims', 'vancare_claims']
    LOOP
        IF to_regclass('public.' || target_table) IS NOT NULL THEN
            EXECUTE format(
                'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS internal_status TEXT DEFAULT %L',
                target_table, 'Klaim Masuk'
            );
            EXECUTE format(
                'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS technician_note TEXT',
                target_table
            );
            EXECUTE format(
                'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS tracking_number TEXT',
                target_table
            );
            EXECUTE format(
                'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW()',
                target_table
            );
            EXECUTE format(
                'UPDATE public.%I SET internal_status = %L WHERE internal_status IS NULL',
                target_table, 'Klaim Masuk'
            );
            EXECUTE format(
                'UPDATE public.%I SET status_updated_at = NOW() WHERE status_updated_at IS NULL',
                target_table
            );
            EXECUTE format(
                'UPDATE public.%I SET internal_status = %L WHERE internal_status = %L',
                target_table, 'Dalam Pemeriksaan Teknisi', 'Dicek Teknisi'
            );
            EXECUTE format(
                'ALTER TABLE public.%I ALTER COLUMN internal_status SET DEFAULT %L, ALTER COLUMN internal_status SET NOT NULL',
                target_table, 'Klaim Masuk'
            );
            EXECUTE format(
                'ALTER TABLE public.%I ALTER COLUMN status_updated_at SET DEFAULT NOW(), ALTER COLUMN status_updated_at SET NOT NULL',
                target_table
            );
        END IF;
    END LOOP;
END $$;

-- Indeks untuk pencarian cepat
CREATE INDEX IF NOT EXISTS idx_vancare_ticket ON vancare_claims(ticket_number);
CREATE INDEX IF NOT EXISTS idx_vancare_status ON vancare_claims(status);
CREATE INDEX IF NOT EXISTS idx_vancare_email ON vancare_claims(customer_email);
CREATE INDEX IF NOT EXISTS idx_vancare_sn ON vancare_claims(serial_number);

-- Aktifkan Row Level Security (RLS) jika dibutuhkan
ALTER TABLE vancare_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

-- Policy insert publik (Service Account / Anon Key)
CREATE POLICY "Public insert claims" ON vancare_claims FOR INSERT WITH CHECK (true);

-- Master perangkat. Riwayat klaim tetap menyimpan product_category dan
-- product_name sebagai teks mandiri; tabel klaim sengaja tidak memiliki FK
-- ke device_models sehingga edit/hapus master tidak mengubah data klaim lama.
CREATE TABLE IF NOT EXISTS public.device_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(100) NOT NULL CHECK (char_length(btrim(category)) BETWEEN 1 AND 100),
    model_name VARCHAR(150) NOT NULL CHECK (char_length(btrim(model_name)) BETWEEN 1 AND 150),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_device_models_category_model_unique
    ON public.device_models (lower(category), lower(model_name));

CREATE OR REPLACE FUNCTION public.set_device_models_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS device_models_updated_at ON public.device_models;
CREATE TRIGGER device_models_updated_at
    BEFORE UPDATE ON public.device_models
    FOR EACH ROW
    EXECUTE FUNCTION public.set_device_models_updated_at();

ALTER TABLE public.device_models ENABLE ROW LEVEL SECURITY;

-- Data awal dipindahkan dari daftar statis public/index.html.
-- Opsi "Lainnya (Ketik Manual)" adalah UI saja, bukan sebuah perangkat.
INSERT INTO public.device_models (category, model_name) VALUES
    ('Laptop', 'Advan Workplus (Ryzen 5 / 7)'),
    ('Laptop', 'Advan Workpro (Intel Core i5)'),
    ('Laptop', 'Advan 360 Stylus (Convertible 2-in-1)'),
    ('Laptop', 'Advan Soulmate 14'),
    ('Laptop', 'Advan PixelWar (Gaming Laptop)'),
    ('Laptop', 'Advan AI-Gen (Intel Core Ultra / Ryzen AI)'),
    ('Laptop', 'Advan X-Play Gaming Handheld'),
    ('Smartphone', 'Advan X10'),
    ('Smartphone', 'Advan G9 Pro'),
    ('Smartphone', 'Advan G9 Plus'),
    ('Smartphone', 'Advan GX'),
    ('Smartphone', 'Advan Nasa Plus'),
    ('Smartphone', 'Advan S5E / S50 Prime'),
    ('Smartphone', 'Advan Hape Online'),
    ('Tablet', 'Advan Tab VX Neo'),
    ('Tablet', 'Advan Tab Sketsa 3'),
    ('Tablet', 'Advan Tab A8'),
    ('Tablet', 'Advan Tab Belajar Elite'),
    ('Tablet', 'Advan Tab Gallaway 10'),
    ('Tablet', 'Advan Tab V8'),
    ('PC AIO', 'Advan One PC (Intel Core i3 / i5 / i7)'),
    ('PC AIO', 'Advan One PC AIO 24 Inch'),
    ('PC AIO', 'Advan AIO Workstation')
ON CONFLICT DO NOTHING;
