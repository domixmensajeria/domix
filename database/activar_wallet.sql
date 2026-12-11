-- Activación del wallet: comisión 12% en taxi y 10% en placa blanca (90% conductor),
-- $30.000 de saldo inicial a cada conductor de esos servicios, y encendido.
-- Idempotente: el abono solo se registra una vez por conductor.

insert into public.comisiones_servicio (service_type, courier_pct, updated_at) values
    ('taxi', 88, now()), ('placa_blanca', 90, now())
on conflict (service_type) do update set courier_pct = excluded.courier_pct, updated_at = now();

insert into public.wallet_movimientos (courier_id, tipo, monto, referencia)
select c.id, 'ajuste', 30000, 'Saldo inicial de bienvenida'
from public.courier_profiles c
join public.vehicles v on v.courier_id = c.id and v.is_active
where c.is_active and v.vehicle_type in ('taxi', 'placa_blanca')
  and not exists (select 1 from public.wallet_movimientos m where m.courier_id = c.id and m.referencia = 'Saldo inicial de bienvenida');

update public.app_config set value = 'on' where key = 'wallet_modo';

select (select count(*) from public.wallet_movimientos) as movimientos,
       (select value from public.app_config where key = 'wallet_modo') as modo,
       (select string_agg(service_type || '=' || courier_pct, ', ') from public.comisiones_servicio) as pct;
