-- Correr SOLO después de desplegar la app de cliente que usa mis_viajes().
-- Cierra el hueco de que cualquiera con un celular ajeno viera sus pedidos.
REVOKE EXECUTE ON FUNCTION public.mis_pedidos(text) FROM PUBLIC, anon, authenticated;
