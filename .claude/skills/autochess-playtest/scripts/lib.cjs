// open(save) starts the game in a browser with a made-up save; the page then has u (store), E (EventBus), D (data), __g (Phaser), walk(x, y).
const { chromium } = require('playwright');
exports.open=async(save,vp={width:390,height:693},ctx={})=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const {day,...cx}=ctx;const p=await(await b.newContext({viewport:vp,...cx})).newPage();if(day)await p.clock.install({time:new Date(day)});const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message+(process.env.STK?e.stack:'')));p.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&!/GL Driver|GPU stall|WebGL/.test(m.text())))errs.push(m.type()+' '+m.text())});
 await p.addInitScript(s=>{if(!localStorage.getItem('autochess_explorer_save_v1'))localStorage.setItem('autochess_explorer_save_v1',s)},JSON.stringify(save));
 await p.goto('http://localhost:'+(process.env.PORT||5199)+'/');
 await p.evaluate(async()=>{const {useGameStore:u}=await import('/src/ui/store/useGameStore.ts');const {EventBus:E}=await import('/src/game/EventBus.ts');const D=await import('/src/data/index.ts');const G=await import('/src/core/stageGen.ts');const R=await import('/src/core/rng.ts');
  const w=window;w.u=u;w.E=E;w.D=D;w.layout=null;E.on('game:ready',({stageId,seed})=>{w.layout=G.generateRunStage(D.STAGE_MAP[stageId],D.WORLD_EVENTS,D.RUN_VARIATION_CONFIG,R.createSeededRng(seed))});
  const held={};const key=(c,on)=>{if(!!held[c]===on)return;held[c]=on;const kc=c.charCodeAt(0);window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{keyCode:kc,which:kc,key:c.toLowerCase(),code:'Key'+c,bubbles:true}))};
  w.go=(dx,dy)=>{key('D',dx>10);key('A',dx<-10);key('S',dy>10);key('W',dy<-10)};
  w.walk=(x,y,stop=()=>false,ms=40000)=>new Promise(res=>{const t0=Date.now();const f=()=>{const t=u.getState().telemetry,dx=x-t.commanderX,dy=y-t.commanderY;if(stop()||Math.hypot(dx,dy)<22||Date.now()-t0>ms){w.go(0,0);return res([t.commanderX,t.commanderY])}w.go(dx,dy);setTimeout(f,30)};f()})});
 await p.waitForFunction(()=>u.getState().runState);await p.waitForTimeout(300);await p.evaluate(()=>{u.getState().startStage(u.getState().runState.stageId);u.getState().skipRoute?.()});await p.waitForFunction(()=>layout);
 return {b,p,errs}};
exports.save=(o={},c={})=>({schemaVersion:2,lastActiveTimestamp:Date.now(),highestStageCleared:0,highestTierCleared:0,totalRunsCompleted:0,commander:{level:1,exp:0,gold:0,skillLevels:{},talentRanks:{},talentPoints:0,...c},inventory:[],storySeen:[1,2,3,4,5,6,7,8].flatMap(i=>['stage_'+i+'_start','stage_'+i+'_end']),...o});
