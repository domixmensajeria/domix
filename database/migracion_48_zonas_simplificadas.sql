-- ============================================================
-- Domix — Migración 48: Zonas de trabajo simplificadas
-- Reemplaza barrios individuales por 3 zonas operativas:
-- 'Isla', 'Continente', 'Todas las áreas'.
-- ============================================================

alter table public.courier_profiles
  alter column work_zone set default 'Todas las áreas';

alter table public.branches
  alter column zones set default array['Isla', 'Continente', 'Todas las áreas'];

update public.branches
   set zones = array['Isla', 'Continente', 'Todas las áreas'];

update public.courier_profiles
   set work_zone = 'Isla'
 where work_zone in ('Isla Cascajal');

update public.courier_profiles
   set work_zone = 'Todas las áreas'
 where work_zone is null
    or work_zone not in ('Isla', 'Continente', 'Todas las áreas');
