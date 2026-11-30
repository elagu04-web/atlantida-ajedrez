-- Sólo información de la convocatoria: sin cuentas, chats, mesas ni jugadores.
create schema portada_club_privado;
revoke all on schema portada_club_privado from public;
grant usage on schema portada_club_privado to anon,authenticated,service_role;
create function portada_club_privado.torneos_online()
returns table(id uuid,nombre text,estado text,ritmo text,ronda_actual integer,max_rondas integer,dias_ronda integer,inscriptos bigint)
language sql stable security definer set search_path='' as $$
 select t.id,t.nombre,t.estado,t.ritmo,t.ronda_actual,t.max_rondas,t.dias_ronda,
  (select count(*) from public.online_torneo_jugadores j where j.torneo_id=t.id)
 from public.online_torneos t where t.estado in ('en_curso','abierto')
 order by case when t.estado='en_curso' then 0 else 1 end,t.creada desc,t.id
 limit 3
$$;
revoke all on function portada_club_privado.torneos_online() from public,anon,authenticated;
grant execute on function portada_club_privado.torneos_online() to anon,authenticated,service_role;
create function public.torneos_online_portada()
returns table(id uuid,nombre text,estado text,ritmo text,ronda_actual integer,max_rondas integer,dias_ronda integer,inscriptos bigint)
language sql stable security invoker set search_path='' as $$select * from portada_club_privado.torneos_online()$$;
revoke all on function public.torneos_online_portada() from public,anon,authenticated;
grant execute on function public.torneos_online_portada() to anon,authenticated,service_role;
notify pgrst,'reload schema';
