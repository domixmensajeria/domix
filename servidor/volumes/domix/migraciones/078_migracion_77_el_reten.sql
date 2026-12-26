-- Los carros a Cali salen desde El Retén, no desde el muelle.
CREATE OR REPLACE FUNCTION public.cali_punto_encuentro(p_origen text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
    SELECT CASE WHEN p_origen = 'Cali' THEN 'Terminal de Transportes, Cali' ELSE 'El Retén, Buenaventura' END;
$$;
NOTIFY pgrst, 'reload schema';
