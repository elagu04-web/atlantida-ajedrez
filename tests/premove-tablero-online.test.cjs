const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {Chess}=require('chess.js');
// Ejecutar el componente real y sus efectos con un canal de envío controlable.
// No basta probar sólo la legalidad: la cola debe sobrevivir hasta ser aceptada.
function montar(chess=new Chess(),color='b'){
 let cursor=0,dirty=false,tree,efectos=[],acepta=true;const hooks=[],enviadas=[],intentos=[];
 const eventos=new Map(),doc={visibilityState:'visible',addEventListener:(n,f)=>eventos.set(n,f),removeEventListener:n=>eventos.delete(n)};
 const jsx=(type,props)=>({type,props});function Board(){}
 let props={mesa:'mesa',ply:0,chess,visible:chess,color,habilitado:false,puedePremover:true,mover:(...uci)=>{intentos.push(uci);if(acepta)enviadas.push(uci);return acepta;}};
 const react={memo:f=>f,useState(v){const i=cursor++;if(!(i in hooks))hooks[i]=typeof v==='function'?v():v;return[hooks[i],n=>{const next=typeof n==='function'?n(hooks[i]):n;if(!Object.is(next,hooks[i])){hooks[i]=next;dirty=true;}}];},useRef(v){const i=cursor++;return hooks[i]??(hooks[i]={current:v});},useMemo:f=>f(),useEffect(f,deps){const i=cursor++,prev=hooks[i];if(!prev||deps.some((d,n)=>!Object.is(d,prev.deps[n]))){prev?.cleanup?.();hooks[i]={deps};efectos.push(()=>{hooks[i].cleanup=f();});}}};
 const modulo={exports:{}};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(require.resolve('../components/TableroOnline.tsx'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{
  exports:modulo.exports,module:modulo,document:doc,navigator:{onLine:true},window:{addEventListener:(n,f)=>eventos.set(n,f),removeEventListener:n=>eventos.delete(n)},
  require(n){if(n==='react')return react;if(n==='react/jsx-runtime')return{jsx,jsxs:jsx};if(n==='react-chessboard')return{Chessboard:Board};if(n==='chess.js')return{Chess};if(n.startsWith('@/lib/'))return require('../lib/'+n.slice(6)+'.ts');return{default:{tablero:'tablero'}};},
 });
 function buscar(n,p){if(!n||typeof n!=='object')return null;if(p(n))return n;for(const c of[n.props?.children].flat(Infinity)){const r=buscar(c,p);if(r)return r;}return null;}
 function texto(n){if(n==null||typeof n==='boolean')return'';return typeof n==='object'?[n.props?.children].flat(Infinity).map(texto).join(' '):String(n);}
 async function render(){for(let n=0;n<12;n++){cursor=0;dirty=false;efectos=[];tree=modulo.exports.TableroOnline(props);for(const e of efectos)e();await Promise.resolve();if(!dirty)return;}throw Error('Render no converge');}
 const board=()=>buscar(tree,n=>n.type===Board).props.options;
 return{render,enviadas,intentos,texto:()=>texto(tree),acepta(v){acepta=v;},async actualizar(n){props={...props,...n};await render();},async preparar(from,to){board().onSquareClick({square:from});await render();board().onSquareClick({square:to});await render();},async arrastrar(from,to){board().onPieceDrop({sourceSquare:from,targetSquare:to});await render();},async evento(n){eventos.get(n)?.();await render();}};
}
test('Premove marcado se envía una sola vez cuando llega la jugada rival, por toque y por arrastre',async()=>{
 for(const gesto of ['preparar','arrastrar']){
  const c=new Chess(),v=montar(c);await v.render();await v[gesto]('g8','f6');assert.match(v.texto(),/Premove:/);assert.equal(v.enviadas.length,0);
  c.move('e4');await v.actualizar({chess:c,visible:c,ply:1,habilitado:true,puedePremover:false});
  assert.deepEqual(v.enviadas,[['g8','f6',undefined]]);assert.doesNotMatch(v.texto(),/Premove:/);
  await v.actualizar({chess:new Chess(c.fen())});assert.equal(v.enviadas.length,1);
 }
});
test('No pierde el premove si el canal todavía no acepta el envío; espera la confirmación y reintenta una vez',async()=>{
 const c=new Chess(),v=montar(c);await v.render();await v.preparar('e7','e5');v.acepta(false);c.move('e4');
 await v.actualizar({chess:c,visible:c,ply:1,habilitado:true,puedePremover:false});assert.match(v.texto(),/Premove:/);assert.equal(v.enviadas.length,0);
 await v.actualizar({habilitado:false,esperandoConfirmacion:true});assert.match(v.texto(),/Premove:/);
 v.acepta(true);await v.actualizar({habilitado:true,esperandoConfirmacion:false});assert.equal(v.enviadas.length,1);assert.equal(v.intentos.length,2);assert.doesNotMatch(v.texto(),/Premove:/);
});
test('Una petición de la mesa en curso conserva el premove hasta que se libera, incluso si el rival ya movió',async()=>{
 const c=new Chess(),v=montar(c);await v.render();await v.preparar('g8','f6');
 await v.actualizar({puedePremover:false,esperandoConfirmacion:true});assert.match(v.texto(),/Premove:/);
 c.move('d4');await v.actualizar({chess:c,visible:c,ply:1});assert.equal(v.enviadas.length,0);assert.match(v.texto(),/Premove:/);
 await v.actualizar({habilitado:true,esperandoConfirmacion:false});assert.equal(v.enviadas.length,1);
});
test('La recaptura sobre una pieza propia se prepara y ejecuta después de que el rival la captura',async()=>{
 const c=new Chess('4k3/8/8/4b3/3P4/2P5/8/4K3 b - - 0 1'),v=montar(c,'w');await v.render();await v.preparar('c3','d4');assert.match(v.texto(),/Premove:/);
 c.move('Bxd4');await v.actualizar({chess:c,visible:c,ply:1,habilitado:true,puedePremover:false});assert.deepEqual(v.enviadas,[['c3','d4',undefined]]);
});
test('Desconexión, falta de sincronización o jugada inválida cancelan sin enviar una jugada vieja',async()=>{
 for(const caso of ['offline','sincronizacion','invalida']){
  const c=new Chess('4k3/8/8/4b3/3P4/2P5/8/4K3 b - - 0 1'),v=montar(c,'w');await v.render();await v.preparar('c3','d4');
  if(caso==='offline')await v.evento('offline');if(caso==='sincronizacion')await v.actualizar({puedePremover:false,esperandoConfirmacion:false});
  c.move('Kf7');await v.actualizar({chess:c,visible:c,ply:1,habilitado:true,puedePremover:false});assert.equal(v.enviadas.length,0);assert.doesNotMatch(v.texto(),/Premove:/);
 }
});
