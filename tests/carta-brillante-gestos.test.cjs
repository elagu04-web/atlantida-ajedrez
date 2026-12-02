const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');

function preparar(t,{reducido=false,legacy=false}={}){
 const estilos=new Map(),capturas=[],frames=new Map();let siguiente=0,limpiar;
 const media=new EventTarget();media.matches=reducido;
 if(legacy){media.addListener=fn=>media.addEventListener('change',fn);media.removeListener=fn=>media.removeEventListener('change',fn);}
 const card=new EventTarget();card.dataset={};card.style={setProperty:(k,v)=>estilos.set(k,v),removeProperty:k=>estilos.delete(k)};
 card.getBoundingClientRect=()=>({left:100,top:100,width:200,height:300});
 card.removeAttribute=k=>{if(k==='data-foil-active')delete card.dataset.foilActive;};
 card.setPointerCapture=id=>capturas.push(id);card.querySelector=()=>({animate:()=>({cancel(){}})});
 const documento=new EventTarget();documento.hidden=false;
 const anteriores=Object.fromEntries(['window','document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,global[k]]));
 global.document=documento;
 global.window={matchMedia:consulta=>{assert.equal(consulta,'(prefers-reduced-motion: reduce)');return legacy?{get matches(){return media.matches;},addListener:media.addListener,removeListener:media.removeListener}:media;}};
 global.requestAnimationFrame=fn=>{frames.set(++siguiente,fn);return siguiente;};global.cancelAnimationFrame=id=>frames.delete(id);
 const codigo=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../components/CartaBrillante.tsx'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const modulo={exports:{}};
 new Function('require','module','exports',codigo)(id=>id==='react'?{useRef:()=>({current:card}),useEffect:fn=>{limpiar=fn();}}:id.endsWith('.css')?{__esModule:true,default:{sweep:'sweep'}}:require(id),modulo,modulo.exports);
 modulo.exports.CartaBrillante({tactil:true,inclinacion:14});
 t.after(()=>{limpiar();for(const [k,v]of Object.entries(anteriores)){if(v===undefined)delete global[k];else global[k]=v;}});
 const enviar=(tipo,datos={})=>{const e=new Event(tipo,{cancelable:true});Object.assign(e,{pointerType:'touch',pointerId:1,isPrimary:true,clientX:150,clientY:150,...datos});return card.dispatchEvent(e);};
 return {card,media,estilos,capturas,enviar,flush(){for(const [id,fn]of frames){frames.delete(id);fn();}}};
}
test('El mouse funciona en un equipo híbrido sin exigir que sea el puntero principal',t=>{
 const p=preparar(t);p.enviar('pointermove',{pointerType:'mouse',clientX:280,clientY:130});p.flush();
 assert.equal(p.card.dataset.foilActive,'true');assert.ok(parseFloat(p.estilos.get('--foil-ry'))>5);
 p.enviar('pointerleave',{pointerType:'mouse'});assert.equal(p.card.dataset.foilActive,undefined);assert.equal(p.estilos.size,0);
});
test('El dedo mantiene la carta capturada, no abre el detalle al arrastrar y se libera al soltar',t=>{
 const p=preparar(t);p.enviar('pointerdown');assert.deepEqual(p.capturas,[1]);p.flush();
 p.enviar('pointermove',{clientX:260,clientY:180});p.flush();assert.equal(p.card.dataset.foilActive,'true');
 p.enviar('pointerleave');assert.equal(p.card.dataset.foilActive,'true');
 p.enviar('pointerup');assert.equal(p.card.dataset.foilActive,undefined);
 assert.equal(p.enviar('click',{detail:1}),false);assert.equal(p.enviar('click',{detail:1}),true);
 p.enviar('pointerdown');p.enviar('pointermove',{clientX:250});p.enviar('pointercancel');p.flush();
 assert.equal(p.card.dataset.foilActive,undefined);assert.equal(p.enviar('click',{detail:1}),true);
});
test('Respeta movimiento reducido y el cambio de preferencia incluso con MediaQueryList antiguo',t=>{
 const p=preparar(t,{legacy:true});p.enviar('pointerdown');p.flush();assert.equal(p.card.dataset.foilActive,'true');
 p.media.matches=true;p.media.dispatchEvent(new Event('change'));assert.equal(p.card.dataset.foilActive,undefined);
 p.enviar('pointermove',{pointerType:'mouse'});p.flush();assert.equal(p.card.dataset.foilActive,undefined);
});
