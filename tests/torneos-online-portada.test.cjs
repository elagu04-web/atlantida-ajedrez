const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{PGlite}=require('@electric-sql/pglite');
test('La portada pública muestra sólo convocatorias activas, sin datos privados y con ronda actualizada',async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
   create table public.online_torneos(id uuid primary key,nombre text,estado text,ritmo text,ronda_actual integer,max_rondas integer,dias_ronda integer,creada timestamptz,organizador_id uuid);
   create table public.online_torneo_jugadores(torneo_id uuid,usuario_id uuid,nombre text);
   alter table public.online_torneos enable row level security;alter table public.online_torneo_jugadores enable row level security;
   revoke all on public.online_torneos,public.online_torneo_jugadores from public,anon,authenticated;`);
  const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
  for(const [n,estado] of [[1,'abierto'],[2,'en_curso'],[3,'finalizado'],[4,'cancelado'],[5,'abierto'],[6,'abierto']])await db.query("insert into public.online_torneos values($1,$2,$3,'5+3',2,5,3,$4,$5)",[id(n),'Torneo '+n,estado,`2026-11-${20+n}T20:00Z`,id(99)]);
  await db.query('insert into public.online_torneo_jugadores values($1,$2,$3)',[id(2),id(98),'Dato privado']);
  const f=fs.readdirSync('supabase/migrations').find(f=>f.endsWith('_torneos_online_portada_publica.sql'));await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  const leer=async()=>(await db.query('select * from public.torneos_online_portada()')).rows;
  for(const rol of ['anon','authenticated']){
   await db.exec(`set role ${rol}`);const datos=await leer();assert.deepEqual(datos.map(t=>t.id),[id(2),id(6),id(5)]);
   assert.deepEqual(Object.keys(datos[0]).sort(),['dias_ronda','estado','id','inscriptos','max_rondas','nombre','ritmo','ronda_actual'].sort());
   assert.equal(Number(datos[0].inscriptos),1);assert.ok(!JSON.stringify(datos).includes('Dato privado'));
   await assert.rejects(()=>db.exec('select * from public.online_torneo_jugadores'),/permission denied/);
   await assert.rejects(()=>db.exec('select * from public.online_torneos'),/permission denied/);await db.exec('reset role');
  }
  await db.query('update public.online_torneos set ronda_actual=3 where id=$1',[id(2)]);assert.equal((await leer())[0].ronda_actual,3);
  await db.exec("update public.online_torneos set estado='finalizado'");assert.deepEqual(await leer(),[]);
 }finally{await db.close();}
});
