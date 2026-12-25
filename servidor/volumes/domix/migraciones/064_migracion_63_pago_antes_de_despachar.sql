BEGIN;
ALTER TABLE public.service_requests DROP CONSTRAINT service_requests_status_check;
ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_status_check
  CHECK (status IN ('pending_payment','pending_verification','requested','assigned','picked_up','in_progress','delivered','cancelled'));
DO $mig$
DECLARE f record; d text; n text;
BEGIN
  FOR f IN SELECT oid, proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace
    AND proname IN ('crear_solicitud','trg_avisos_pedido','cliente_wompi_crear_pago_servicio',
                    'wompi_acreditar_servicio','wompi_acreditar_cliente','wompi_acreditar_cali','wompi_acreditar')
  LOOP
    d := pg_get_functiondef(f.oid); n := d;
    IF f.proname = 'crear_solicitud' THEN
      n := regexp_replace(n, 'INSERT INTO public\.service_requests\s*\(',
        $x$IF p->>'pago_online' = 'true' AND v_pay = 'transfer' THEN v_status := 'pending_payment'; END IF;
    UPDATE public.service_requests SET status = 'cancelled' WHERE status = 'pending_payment' AND created_at < now() - interval '24 hours';
    INSERT INTO public.service_requests ($x$);
    ELSIF f.proname = 'trg_avisos_pedido' THEN
      n := regexp_replace(n, 'OLD\.status\s*=\s*''pending_verification''', $x$OLD.status IN ('pending_verification','pending_payment')$x$);
    ELSIF f.proname = 'cliente_wompi_crear_pago_servicio' THEN
      n := replace(n, 'coalesce(p_monto, v_req.price)', 'greatest(v_req.price, coalesce(p_monto, v_req.price))');
    ELSE
      n := regexp_replace(n, '(\w)\.estado\s*<>\s*''pendiente''', $x$(\1.estado = 'aprobada' OR (\1.estado <> 'pendiente' AND NOT p_aprobada))$x$);
      IF f.proname = 'wompi_acreditar_servicio' THEN
        n := regexp_replace(n, 'SET payment_method = ''transfer''\s+WHERE',
          $x$SET payment_method = 'transfer', status = CASE WHEN status = 'pending_payment' THEN 'requested' ELSE status END WHERE$x$);
      END IF;
    END IF;
    IF n = d THEN RAISE NOTICE 'sin cambios: %', f.proname; ELSE EXECUTE n; RAISE NOTICE 'ok: %', f.proname; END IF;
  END LOOP;
END
$mig$;
COMMIT;
