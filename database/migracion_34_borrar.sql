-- Borra el historial de ejemplo de migracion_34_historial_ejemplo.sql
DELETE FROM public.cali_salidas WHERE placa = 'WDX101' AND estado = 'completada';
DELETE FROM public.service_requests WHERE tracking_code LIKE 'ej%' AND contact_phone = '3000000099';
