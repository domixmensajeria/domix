-- ==============================================================================
-- MIGRACIÓN 0056: TRACKING AVANZADO (META PIXEL + CAPI + GTM + GA4 + SUPABASE)
-- Almacena conversiones e interacciones deduplicadas por `event_id` en Supabase
-- y expone la configuración pública de píxeles/contenedores sin exponer secretos.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.analytics_eventos (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id     TEXT NOT NULL,
    event_name   TEXT NOT NULL,
    source       TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'wompi_webhook', 'whatsapp_cloud', 'api_server')),
    app_host     TEXT,
    page_path    TEXT,
    value        NUMERIC,
    currency     TEXT DEFAULT 'COP',
    fbclid       TEXT,
    gclid        TEXT,
    fbp          TEXT,
    fbc          TEXT,
    utm_source   TEXT,
    utm_medium   TEXT,
    utm_campaign TEXT,
    utm_content  TEXT,
    utm_term     TEXT,
    metadata     JSONB NOT NULL DEFAULT '{}'::jsonb,
    capi_status  TEXT NOT NULL DEFAULT 'pendiente',
    ga4_status   TEXT NOT NULL DEFAULT 'pendiente',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS analytics_eventos_dedup_idx
    ON public.analytics_eventos (event_id, event_name, source);

CREATE INDEX IF NOT EXISTS analytics_eventos_created_idx
    ON public.analytics_eventos (created_at DESC);

ALTER TABLE public.analytics_eventos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS analytics_staff_read ON public.analytics_eventos;
CREATE POLICY analytics_staff_read ON public.analytics_eventos FOR SELECT
    USING (public.domix_rol() IN ('admin', 'coordinador'));

INSERT INTO public.app_config (key, value) VALUES
    ('meta_pixel_id', ''),
    ('gtm_id', ''),
    ('ga4_measurement_id', ''),
    ('tracking_activo', 'on')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.tracking_config_publica()
RETURNS JSONB
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'meta_pixel_id', COALESCE((SELECT value FROM public.app_config WHERE key = 'meta_pixel_id'), ''),
        'gtm_id', COALESCE((SELECT value FROM public.app_config WHERE key = 'gtm_id'), ''),
        'ga4_measurement_id', COALESCE((SELECT value FROM public.app_config WHERE key = 'ga4_measurement_id'), ''),
        'tracking_activo', COALESCE((SELECT value FROM public.app_config WHERE key = 'tracking_activo'), 'on') = 'on'
    );
$$;
GRANT EXECUTE ON FUNCTION public.tracking_config_publica() TO anon, authenticated;
