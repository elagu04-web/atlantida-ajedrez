-- Configuración privada: compartir la cantidad de premios, nunca el inventario.
create table album_privado.sobres_acompanantes (
 destinatario_jugador_id uuid primary key references public.jugadores(id),
 origen_jugador_id uuid not null references public.jugadores(id),
 creado_en timestamptz not null default now(),
 check (destinatario_jugador_id <> origen_jugador_id)
);
alter table album_privado.sobres_acompanantes enable row level security;
revoke all on album_privado.sobres_acompanantes from public,anon,authenticated;
grant all on album_privado.sobres_acompanantes to service_role;

-- Conservar la función deportiva original y sus privilegios. No se encadenan
-- acompañantes: la fuente siempre son los logros personales comprobados.
do $$ begin
 execute replace(pg_get_functiondef('album_privado.eventos(uuid,uuid)'::regprocedure),
  'FUNCTION album_privado.eventos(', 'FUNCTION album_privado.eventos_personales(');
end $$;
revoke all on function album_privado.eventos_personales(uuid,uuid) from public,anon,authenticated;
create or replace function album_privado.eventos(p_usuario uuid,p_jugador uuid)
returns table(clave text,titulo text,fecha timestamptz,cantidad integer)
language sql stable security invoker set search_path='' as $$
 select * from album_privado.eventos_personales(p_usuario,p_jugador)
 union all
 select e.clave||':acompanante:'||v.origen_jugador_id::text,
  'Sobre de acompañante · '||coalesce(nullif(j.apodo,''),j.nombre),e.fecha,e.cantidad
 from album_privado.sobres_acompanantes v
 join public.jugadores j on j.id=v.origen_jugador_id
 cross join lateral (
  select min(u.id::text)::uuid id from auth.users u
  where club_online_privado.jugador(u.id)=v.origen_jugador_id
  having count(*)=1
 ) origen
 cross join lateral album_privado.eventos_personales(origen.id,v.origen_jugador_id) e
 where v.destinatario_jugador_id=p_jugador
 and club_online_privado.jugador(p_usuario)=p_jugador;
$$;
revoke all on function album_privado.eventos(uuid,uuid) from public,anon,authenticated;
-- El motor existente valida la clave, sortea las cartas y serializa cada apertura.
-- Se conserva el prefijo del premio para respetar los sobres de 6 o 3 figuritas.
