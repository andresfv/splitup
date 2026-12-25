-- SPEC 01 — Facturas en dólares (#25)
-- Agrega la moneda a cada factura. Las facturas existentes quedan en 'CRC'.
-- Aplicar manualmente y solo después de respaldar la base de datos.
ALTER TABLE bill ADD COLUMN currency TEXT NOT NULL DEFAULT 'CRC'
    CHECK (currency IN ('CRC', 'USD'));
