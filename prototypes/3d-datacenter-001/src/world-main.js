import './world.css';
import './game.css';
import './visual-polish.css';
import './submission-ux.css';
import {crewPortrait} from './crew-portrait.js';
import {createScene} from './scene.js';
import {createWorldStore,LOCATIONS,COUNTRIES,FACILITIES,breadcrumbs} from './world-store.js';
import {readings,STATES} from './model.js';
import {COOLING,coolingView,powerView,upsView,networkView,hallView} from './facility-ops.js';
import {OPENING,OPENING_SECONDS} from './opening.js';
import {createEngineClient} from './api.js';
import {focusRequest,requestById,isOpen,STAGE_LABEL,MODE_NAMES,COUNTRY_NAMES,serverOfRack,termsLine,allowedLine,engineTotals,storyGoal,freeGoal,planRacks,placeName,isGlobal,globalGoal,inboxRows,inboxCounts,INBOX_FILTERS,INBOX_SORTS,planKey,plansFresh} from './game-view.js';
import {focusPath,activePaths,litSites,pathName,SITE_PATHS} from './network-data.js';
import {clusters as siteClusters,LEGACY,CATALOG} from './catalog.js';
import {createCoach} from './coach.js';
import {createScreens} from './screens.js';
import {chapterGoal,talkFor,isLaterChapter} from './campaign-view.js';
import {createChapterPanes} from './chapter-panes.js';
import {createIncidentPane,isIncident,incidentGoal,facilityRows,focusIncident} from './incident-pane.js';
import {createLinuxPane} from './linux-pane.js';
import {assessmentCard} from './career-view.js';
import {reviewCard} from './review-card.js';
import {createRackPreview} from './rack-preview.js';
import {recoveryCard,requestRecovery} from './recovery-view.js';
import {createRouteModal} from './route-modal.js';
import {createAutoTime} from './auto-time.js';

document.querySelector('#app').innerHTML=`
<header class="topbar"><a class="brand" href="#noc"><span class="brand-icon">▤</span><span>SERVER ROOM<span class="brand-sub">SURVIVAL / ULSAN AIDC</span></span></a>
<div class="mode-badge" id="mode-badge">게임 선택 전</div>
<div id="clock" aria-label="가상 시각과 시간 진행"><span class="clock-label">가상 시각</span><strong id="clock-time">—</strong><span class="time-btns"><button data-advance="10" title="가상 시간 10분 진행">+10분</button><button id="auto-toggle" data-auto aria-pressed="false" title="작업이 진행되는 동안 엔진에 10분씩 자동으로 진행을 요청합니다">▶ 자동 진행</button><button id="auto-speed" data-auto-speed title="자동 진행 속도 (10분당 3초 / 1.5초)">1×</button><button id="time-more" aria-expanded="false" title="더 긴 시간 한 번에 진행">⋯</button><span id="time-more-box" hidden><button data-advance="30">+30분</button><button data-advance="60">+60분</button></span></span><span id="auto-state" aria-live="polite"></span></div>
<div class="top-right"><button id="menu-open">메뉴 · 모드</button><button id="opening-replay" hidden>오프닝 다시 보기</button><button id="help-open">플레이 안내</button></div></header>
<div class="routebar"><button id="back" aria-label="상위 공간으로 복귀">← 상위 공간</button><nav id="breadcrumbs" aria-label="현재 위치"></nav><span class="route-note">이동·카메라·조회는 시간·자원·점수를 바꾸지 않습니다</span></div>
<main>
<section id="viewport" aria-label="3D 세계 탐색"><div class="scene-heading"><div id="scene-eyebrow" class="eyebrow"></div><h1 id="scene-title"></h1><p id="scene-description"></p></div>
<nav id="places" aria-label="공간 이동"><button data-route="world">세계지도</button><button data-route="campus">울산 캠퍼스</button><button data-route="noc">관제동 · 내 자리</button><button data-route="hall">서버동 01</button></nav>
<div id="map-legend"><span><i></i>울산 AIDC (남구 황성동·용연 권역)</span><span><i class="sg"></i>도착한 요청의 경로만 점등</span><span><i class="dim"></i>기타 국제망 · 어둡게</span><span class="legend-note">현실 기반 가상 경로입니다. 실제 케이블 좌표·소유가 아닙니다.</span><button id="motion-toggle" aria-pressed="false">움직임 줄이기</button></div>
<div id="route-chain" hidden></div>
<div id="noc-tools" hidden><button data-noc-view="desk">내 자리</button><button data-noc-view="overview">관제실 전체</button></div>
<div id="hall-tools" hidden><button data-camera="overview">서버동 전체</button><button data-camera="hall">랙 보기</button><button data-camera="aisle">통로</button><button id="focus-rack">선택 랙 보기</button><button id="ceiling-toggle" aria-pressed="false">천장 설비 보기</button><div class="layer-tools"><button data-layer="network" aria-pressed="true">네트워크</button><button data-layer="cooling" aria-pressed="true">냉각</button><button data-layer="power" aria-pressed="true">전력</button></div></div>
<section id="workstation" aria-label="내 모니터" hidden></section>
<div id="transit" hidden aria-live="polite"></div><div id="toast" hidden role="status" aria-live="polite"></div>
<div id="hover-label" hidden></div><div id="coach-ring" hidden aria-hidden="true"></div><div id="loading">3D 세계 준비 중…</div><div id="fatal" role="alert" hidden></div>
<div class="scene-caption"><b id="scene-code"></b><span id="scene-footnote"></span><span class="caption-line"></span><span>DESKTOP HIGH</span></div>
<div class="camera-help"><kbd>드래그</kbd> 회전 <kbd>우클릭</kbd> 이동 <kbd>휠</kbd> 확대 <kbd>W A S D</kbd> 이동 <kbd>F</kbd> 초점</div>
<section id="talk" hidden aria-live="polite" aria-label="선배와의 대화"></section></section>
<aside id="panel" aria-label="현재 목표와 작업">
  <section class="goal-head"><div class="goal-top"><span id="goal-step"></span><span id="goal-pips" aria-hidden="true"></span></div><p id="goal-role" class="goal-role"></p><h2 id="goal-title"></h2><p id="goal-hint"></p><p id="goal-progress" hidden></p><p id="goal-why"></p><p id="goal-where"></p></section>
  <section id="coach" hidden aria-label="선배의 튜토리얼 안내" aria-live="polite"></section>
  <section id="panel-body">
    <div class="req-summary" id="req-summary"></div>
    <div id="context-card"></div>
    <details id="detail"><summary>자세히 보기 · 원래 조건 · 서버 원장 · 기록</summary><div id="detail-body"></div></details>
  </section>
  <section class="panel-action"><div id="action-feedback" role="status" aria-live="polite"></div></section>
</aside>
<section class="mission-strip"><div class="mission-title"><span class="eyebrow" id="strip-eyebrow">MY SHIFT</span><strong id="objective"></strong></div><ol id="stepper"></ol><div class="mission-id"><strong id="strip-id"></strong><span id="strip-sub"></span></div></section>
</main><footer><span><b>WORLD / PHASE 4</b> · <span id="engine-status">Python 엔진 확인 중…</span></span><span id="performance">성능 측정 중…</span><button id="perf-toggle" aria-expanded="false">성능 상세</button><a href="./lab.html">기존 3D 실험실</a></footer><div id="perf-panel" hidden></div>
<div id="coach-tag" hidden aria-hidden="true"></div>
<div id="menu" hidden role="dialog" aria-label="모드 선택"></div>
<div id="opening" hidden><div id="opening-fade"></div><div class="opening-top"><span class="mode-badge">가상 세계 · 실제 회선 아님</span><button id="opening-skip">건너뛰기 · Esc</button></div><div class="opening-caption"><span id="opening-step"></span><h2 id="opening-title"></h2><p id="opening-sub"></p><div class="opening-progress"><i id="opening-bar"></i></div></div></div>
<dialog id="screen-dialog"><div id="screen-slot"></div></dialog>
<dialog id="help"><button id="help-close" aria-label="안내 닫기">닫기</button><span class="eyebrow">플레이 안내</span><h2>모든 진행은 화면 속 실제 조작으로 합니다.</h2><ol><li>요청은 <b>내 모니터</b>(관제동 · 내 자리)의 요청함에 도착합니다. 세계지도에는 실제로 도착한 요청의 경로만 빛납니다.</li><li>[배정 계획]에서 고객 조건에 맞는 배정안을 고르고, <b>서버동 01</b>에서 그 배정안의 서버 랙(A-01~D-01)을 골라 시작합니다.</li><li>위쪽 시계 옆 [+10분 · ▶ 자동 진행] 버튼이 가상 시간을 진행합니다. 장애가 나면 [장비 진단]으로 근거를 보고 대응합니다.</li><li>캠퍼스 건물: 한 번 클릭 = 정보, 두 번 클릭(또는 Enter) = 내부. [← 상위 공간]으로 돌아옵니다.</li></ol><p>규칙(시간·GPU/전력·고객 동의·기한·점수·장애)은 기존 Python 게임 엔진이 계산합니다. 3D 화면은 그 결과를 보여 줍니다. 고객·회선·수치는 교육용 가상 데이터입니다.</p><p>3D 화면: 드래그 회전 · 우클릭 이동 · 휠 확대 · W/A/S/D 이동 · F 초점.</p></dialog>`;

const $=id=>document.getElementById(id),store=createWorldStore(),api=createEngineClient();
const GAME_KEY='srs3d.game.v1';
let scene,lastViewKey=null,frame=0,lastTime=performance.now(),lastPerf=0,perfOpen=false,reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let openingActive=false,openingStart=0,openingResult=null,openingLocation=null,openingReturn=null,openingReason='',transitTimer=0,toastTimer=0;
let gameId=null,engine={online:null,message:''},pending=0;
let autoTime=null;   // created after send() (Issue #11 P2)
const ui={shownProgress:{},tab:'inbox',plans:{},planLoading:{},diagnosis:{},conversation:{},talkPage:0,talkKey:'',talkClosed:'',filter:'open',sort:'arrival'};
const actionLog=[];
const frameTimes=[],gpuTimes=[];let stats={fps:0,p95FrameMs:0,gpuMs:null};
const descriptions={world:'한국을 중심으로 본 가상 국제망. 실제로 도착한 요청의 경로만 빛납니다.',campus:'건물을 한 번 누르면 정보, 두 번 누르면 내부로 들어갑니다.',noc:'요청을 받고, 배정을 계획하고, 장애를 진단하고, 결과를 확인하는 내 자리.',hall:'배정한 엔진 서버(1번 열 A-01~D-01)를 직접 찾아 작업을 시작하는 현장.',room:'시설의 기능을 보는 작은 작업 공간 (교육용 모식).'};
const notes={world:'Natural Earth 육지 + 직접 만든 가상 망 / 실제 케이블 데이터 아님',noc:'기존 관제실 재사용 / 내 모니터 = Python 엔진 상태',campus:'자체 제작 캠퍼스·산단 재구성 / 실제 부지·조감도 아님',hall:'엔진 서버 A~D = 랙 A-01~D-01 · 나머지 20개는 장식',room:'교육용 시설 내부 모식 / 게임 규칙 미연결 시연'};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function button(text,handler,cls='',attrs={}){const b=el('button',cls,text);b.addEventListener('click',handler);for(const [k,v]of Object.entries(attrs))b.setAttribute(k,v);return b;}
// Issue #11: request route modal (read-only; opening it never sends an engine action).
const routeModal=createRouteModal({el,button});
const game=()=>store.state.game;
function routeTitle(route){return route==='room'?`${FACILITIES[store.state.navigation.room].name} 내부`:LOCATIONS[route].title;}

// ---------- talking to the engine ----------
function logAction(action,res){actionLog.push({t:Math.round(performance.now()),clock:res?.game?.clock?.label??null,action,ok:!!res?.ok,message:res?.message||'',hint:res?.hint||'',step:res?.game?.journey?.current?.id??null});if(actionLog.length>400)actionLog.shift();}
async function send(action,{quiet=false}={}){
  if(!gameId)return null;
  pending++;renderBusy();
  const sentTo=gameId,before=game(),res=await api.act(sentTo,action);pending--;
  logAction(action,res);
  if(res.offline){setEngine(false,res.message);renderBusy();return res;}
  // A late reply for a save that is no longer open (e.g. after a retry opened a new slot) never repaints the screen.
  if(sentTo!==gameId){renderBusy();return {...res,stale:true};}
  if(res.game){store.setGame(res.game);}
  if(!res.ok){toast(res.message+(res.hint?` · ${res.hint}`:''),'hint');store.setNotice(res.message);}
  else{if(res.hint)toast(res.hint,'hint');else if(res.message&&!quiet)toast(res.message);if(res.message||res.hint)store.setNotice(res.hint||res.message);}
  screens.afterAction(before,game(),action,res);coach.afterAction(action,res);autoTime?.afterAction(before,game(),action,res);renderBusy();
  return res;
}
function setEngine(online,message=''){engine={online,message};$('engine-status').textContent=online?'Python 엔진 연결됨 (session.GameSession)':`엔진 미연결 · ${message||'npm run play 로 실행'}`;$('engine-status').dataset.online=String(!!online);}
function renderBusy(){document.body.classList.toggle('engine-busy',pending>0);}
async function openGame(snapshotOrId){
  const res=typeof snapshotOrId==='string'?await api.load(snapshotOrId):{ok:true,game:snapshotOrId};
  if(!res.ok){toast(res.message||'게임을 열 수 없습니다.','hint');try{sessionStorage.removeItem(GAME_KEY);}catch{}return false;}
  // Switching modes saves and releases the previous engine file (it stays on disk for 이어하기).
  if(gameId&&gameId!==res.game.id)api.close(gameId);
  gameId=res.game.id;try{sessionStorage.setItem(GAME_KEY,gameId);}catch{/* reload resume is a convenience only */}
  ui.plans={};ui.planLoading={};ui.diagnosis={};ui.conversation={};ui.tab='inbox';ui.talkPage=0;ui.talkClosed='';ui.forecast={};ui.handoffOpen=false;ui.rackPreview=null;
  autoTime?.reset();screens.reset(res.game);store.setGame(res.game);
  // Restore the place the engine journey last recorded; restoring is not a new navigation.
  const route=res.game.journey?.route||'noc';store.state.navigation.nocView='desk';store.navigate(route);history.replaceState(null,'',`#${route}`);
  menu.hide();return true;
}
// A newly created session (any mode's [새로 시작]) plays the opening before its briefing. 이어하기, reload, retry and
// chapter checkpoints reopen an existing journey and never replay it. A failed create plays nothing and keeps the old save.
async function newGame(mode,chapter,options){const res=await api.create(mode,chapter,options);if(!res.ok){toast(res.message||'새 게임을 시작할 수 없습니다.','hint');if(res.offline)setEngine(false,res.message);return false;}
  const ok=await openGame(res.game);if(ok&&!openingSkippedForQA())startOpening('new-game');return ok;}
// [현재 장 재도전] / chapter select: the engine copies the chapter-start checkpoint into a NEW slot; the current save stays.
async function retryChapter(){if(!gameId)return false;const res=await api.retry(gameId);logAction({type:'retry'},res);if(!res.ok){toast((res.message||'재도전을 준비할 수 없습니다.')+(res.hint?` · ${res.hint}`:''),'hint');return false;}toast(`새 슬롯에서 재도전 · ${res.game.story?.chapter?.heading??(res.game.global?`교대 ${res.game.global.shift}`:'')} (이전 저장은 그대로)`);return openGame(res.game);}
async function startCheckpoint(id,chapter){const res=await api.checkpoint(id,chapter);logAction({type:'checkpoint',id,chapter},res);if(!res.ok){toast(res.message||'장 시작 기록을 열 수 없습니다.','hint');return false;}return openGame(res.game);}

// ---------- navigation (view-only locally, reported to the journey) ----------
function navigate(route,via='tab',building){
  const from=store.state.navigation.route;
  if(!store.navigate(route))return;
  if(location.hash!==`#${route}`)history.replaceState(null,'',`#${route}`);
  if((from==='noc'&&route==='hall')||(from==='hall'&&route==='noc'))showTransit(from,route);
  return send({type:'navigate',route,via,...(building?{building}:{})},{quiet:true});
}
// Navigation preserves the engine's exact selection and performs no allocation.
async function goToPlan(rid){
  const r=requestById(game(),rid),rack=r?.selection?.slices?.[0]?.rack;if(!rack)return;
  const res=await navigate('hall','button');if(!res?.ok||res.stale)return;
  selectRack(rack);scene?.focus();
}
function enterFacility(id,via){if(!store.enterFacility(id))return;const r=store.state.navigation.route;if(location.hash!==`#${r}`)history.replaceState(null,'',`#${r}`);send({type:'navigate',route:r,via,building:id},{quiet:true});}
function selectFacility(id,via){if(store.selectFacility(id))send({type:'select_facility',id,via},{quiet:true});}
// Phase 6: map picks carry the catalog city id. Outside a global game the three legacy cities keep their old
// country codes (SG/JP/US), which chapters 1-5 and the tutorial use.
const LEGACY_OF=Object.fromEntries(Object.entries(LEGACY).map(([code,l])=>[l.site,code]));
// Outside a global game the other catalog cities have no requests at all: a click on them is ignored (not a misclick).
function pickCode(id){if(isGlobal(game())||id==='KR'||!game())return LEGACY_OF[id]&&!isGlobal(game())?LEGACY_OF[id]:id;return LEGACY_OF[id]??(Object.hasOwn(LEGACY,id)?id:null);}
function selectCountry(id){if(!store.selectCountry(id))return;send({type:'select_country',id}).then(res=>{if(res?.ok&&res.result?.rid){ui.tab='inbox';render();}});}
function selectRack(id){if(store.selectRack(id)&&gameId)send({type:'inspect_rack',rack:id},{quiet:true});}
function showTransit(from,to){
  const t=$('transit');t.replaceChildren();const path=el('div','transit-path');
  for(const [k,label]of [[from,from==='noc'?'관제동':'서버동 01'],['link','연결 통로'],[to,to==='noc'?'관제동 · 내 자리':'서버동 01']])path.append(el('span',k==='link'?'link':'',label));
  t.append(el('span','eyebrow','이동 · 별도 건물'),path,el('p','',to==='hall'?'현장: 배정한 서버 랙을 직접 찾아 작업합니다.':'운영: 내 모니터에서 요청과 시설을 관리합니다.'));
  t.hidden=false;clearTimeout(transitTimer);transitTimer=setTimeout(()=>{t.hidden=true;},1400);
}
function toast(text,tone='ok'){if(!text)return;const t=$('toast');t.textContent=text;t.dataset.tone=tone;t.hidden=false;t.classList.remove('pop');void t.offsetWidth;t.classList.add('pop');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},tone==='hint'?4200:2800);}

document.querySelectorAll('#places [data-route]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.route==='noc')store.setNocView('desk');navigate(b.dataset.route,'tab');}));
document.querySelectorAll('[data-noc-view]').forEach(b=>b.addEventListener('click',()=>store.setNocView(b.dataset.nocView)));
$('back').addEventListener('click',()=>{const p=LOCATIONS[store.state.navigation.route].parent;if(p)navigate(p,'back');});
window.addEventListener('hashchange',()=>{const route=location.hash.slice(1);if(Object.hasOwn(LOCATIONS,route)&&route!==store.state.navigation.route)navigate(route,'history');else history.replaceState(null,'',`#${store.state.navigation.route}`);});
$('help-open').addEventListener('click',()=>$('help').showModal());$('help-close').addEventListener('click',()=>$('help').close());
$('menu-open').addEventListener('click',()=>menu.show());
$('perf-toggle').addEventListener('click',()=>{perfOpen=!perfOpen;$('perf-panel').hidden=!perfOpen;$('perf-toggle').setAttribute('aria-expanded',String(perfOpen));});
document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>scene.view(b.dataset.camera)));
$('focus-rack').addEventListener('click',()=>scene.focus());
$('ceiling-toggle').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'천장 설비 숨기기':'천장 설비 보기';scene.setCeiling?.(on);});
$('motion-toggle').addEventListener('click',e=>{reducedMotion=!reducedMotion;e.currentTarget.setAttribute('aria-pressed',String(reducedMotion));});
document.querySelectorAll('[data-layer]').forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));scene.setLayer(b.dataset.layer,on);}));
document.querySelectorAll('[data-advance]').forEach(b=>b.addEventListener('click',()=>send({type:'advance_time',minutes:Number(b.dataset.advance)})));
// Automatic time: created here (send / game exist); holds while the player reads, stops on anything to look at.
autoTime=createAutoTime({game:()=>game(),send:(a,o)=>send(a,o),toast:(t,tone)=>toast(t,tone),onChange:()=>renderAuto(),
  blocked:()=>document.hidden?'탭이 숨겨져 있음':!menu.hidden()?'메뉴를 보는 중':$('screen-dialog').open?'결과 화면':routeModal.isOpen()?'경로 지도':$('help').open?'플레이 안내':!$('talk').hidden?'선배 대화':openingActive?'오프닝':pending>0?'엔진 응답 대기':document.activeElement?.matches?.('#workstation input,#workstation textarea,#workstation select,#panel input,#panel select')?'입력 중':''});
$('auto-toggle').addEventListener('click',()=>autoTime.toggle());$('auto-speed').addEventListener('click',()=>autoTime.speed());
$('time-more').addEventListener('click',()=>{const box=$('time-more-box'),open=box.hidden;box.hidden=!open;$('time-more').setAttribute('aria-expanded',String(open));});
$('opening-skip').addEventListener('click',()=>finishOpening('skipped'));$('opening-replay').addEventListener('click',()=>startOpening('replay'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&openingActive){e.preventDefault();finishOpening('skipped');return;}
  // Esc returns an expanded Linux terminal to its normal size (no other Esc meaning on the monitor). Draft/history are kept.
  if(e.key==='Escape'&&ui.linuxExpanded&&ui.tab==='linux'&&!$('workstation').hidden&&!document.querySelector('#menu:not([hidden])')){e.preventDefault();ui.linuxExpanded=false;render();return;}
  // Keyboard alternative to double-click: Enter on the 3D view enters the selected building.
  if(e.key==='Enter'&&!openingActive&&store.state.navigation.route==='campus'&&document.activeElement===scene?.renderer.domElement){e.preventDefault();enterFacility(store.state.navigation.facility,'key');}
});

// ---------- shared widgets ----------
function coolingBadge(v,compact=false){
  const b=el('div',`cool-badge${compact?' compact':''}`);b.dataset.mode=v.mode;b.setAttribute('role','status');
  const leds=el('span','cool-leds');for(let i=0;i<3;i++)leds.append(el('i'));
  const text=el('span','cool-text');text.append(el('strong','cool-label',`보조 냉각 ${v.label}`));if(!compact)text.append(el('small','',v.summary));
  b.append(el('span','cool-icon',v.icon),leds,text);return b;
}
function sparkline(values){
  const min=Math.min(...values)-.2,max=Math.max(...values)+.2,w=280,h=48;
  const pts=values.map((y,i)=>`${(i/(values.length-1)*w).toFixed(1)},${(h-(y-min)/(max-min)*h).toFixed(1)}`).join(' ');
  const wrap=el('div','spark');wrap.innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  wrap.append(el('span','',`서버동 유입 온도 ${values[0].toFixed(1)} → ${values.at(-1).toFixed(1)} °C · 조작 기준`));return wrap;
}
function readingsGrid(rows,cls='ops-readings'){const g=el('dl',cls);for(const [k,v]of rows)g.append(el('dt','',k),el('dd','',v));return g;}
function checkResult(c){if(!c)return null;const box=el('div','ops-result');box.append(el('strong','',c.title),el('p','',c.detail),el('small','',`조회 시점: ${STAGE_LABEL[c.phase]||'요청 없음'} · 기록 #${c.seq}`));return box;}
function opsButton(action,label,primary=false){const b=button(label,()=>{const r=store.ops(action);if(r.ok)toast(OPS_FEEDBACK[action]);else toast(r.reason,'hint');},primary?'primary':'');b.dataset.ops=action;return b;}
const COOLING_LABELS={'cooling-off':'보조 냉각 끄기','cooling-on':'보조 냉각 켜기','cooling-warn':'경고 시나리오 · 유량 저하','cooling-reset':'유량 점검 완료 · 재가동'};
const OPS_FEEDBACK={'cooling-off':'보조 냉각 꺼짐 · 팬 정지, 냉각수 흐름 중단','cooling-on':'보조 냉각 켜짐 · 팬 회전, 냉각수 순환','cooling-warn':'경고 · 냉각수 유량이 12 L/min으로 떨어졌습니다','cooling-reset':'점검 완료 · 보조 냉각이 정상 재가동됐습니다','power-check':'전력 계통 점검 완료','ups-test':'UPS 자가진단 정상','network-lookup':'경로 상태 조회 완료'};
const FACILITY_ROLE={NOC:'운영 건물 · 내 자리와 업무 모니터','HALL-01':'현장 건물 · 엔진 서버 A~D',POWER:'A/B 이중 수전과 배전',UPS:'정전 순간을 버티는 예비 전원',COOLING:'교육용 보조 냉각 계통 AUX-C1',NETWORK:'국제 가상 회선과 서버동 업링크'};
const chip=(text,tone)=>{const c=el('span','chip',text);if(tone)c.dataset.tone=tone;return c;};
const STAGE_TONE={incoming:'new',running:'ok',hw_fault:'fault',hw_repair:'recover',migration:'recover',net_fault:'fault',recovering:'recover',done:'done',failed:'fault',rejected:'muted',incident:'fault'};
const ROOM_IDS=['COOLING','POWER','UPS','NETWORK'];
// Phase 7: where the player stands (on-site evidence is recorded only there) and how to go to a probe's place.
function here(){const n=store.state.navigation;return n.route==='room'?n.room:n.route;}
function goTo(loc){if(loc==='noc'){store.setNocView('desk');navigate('noc','incident');}else if(loc==='hall')navigate('hall','incident');else if(ROOM_IDS.includes(loc))enterFacility(loc,'incident');}

// Facility card: what it is / current status / what you can do here. full=true inside the building.
function facilityCard(id,state,full=false){
  const root=el('div','facility-card');root.dataset.panel=id;const f=FACILITIES[id];
  const head=el('div','fc-head');head.append(el('strong','',f.name),el('span','',FACILITY_ROLE[id]));root.append(head);
  if(isIncident(state.game)&&[...ROOM_IDS,'HALL-01'].includes(id)){
    // Phase 7: the engine's physical state of this building (what its instruments show) + the evidence recordable here.
    const rows=facilityRows(state.game,id);if(rows)root.append(readingsGrid(rows,'ops-readings inc-facility'));
    root.append(el('p','ops-note',id==='POWER'?'전력동: A/B 수전과 UPS 계통 요약. 설비 조작은 전원·시설팀이 합니다(운영자는 요청·승인·보고).':'교육용 가상 계기 값입니다. 운영자는 설비를 직접 조작하지 않고 담당팀에 요청합니다.'));
    if(full&&ROOM_IDS.includes(id)){const site=incident.siteEvidence(state.game,id);if(site)root.append(site);}
    return root;
  }
  const actions=el('div','ops-actions');
  if(id==='COOLING'){
    const v=coolingView(state);root.append(coolingBadge(v,!full));
    for(const a of v.actions)actions.append(opsButton(a,COOLING_LABELS[a],a==='cooling-on'||a==='cooling-reset'));root.append(actions);
    root.append(readingsGrid(full?[['냉각수 유량',`${v.flow} L/min`],['공급 / 환수',`${v.supply??'—'} / ${v.ret??'—'} °C`],['팬 속도',`${v.fan}%`],['서버동 평균 유입',`${v.hallInlet} °C`],['보조 냉각 전력',`${v.loadKW} kW`]]:[['냉각수 유량',`${v.flow} L/min`],['서버동 평균 유입',`${v.hallInlet} °C`]]));
    if(full)root.append(sparkline(v.trend));
    root.append(el('p','ops-note','보조 냉각 조작은 3D 시설 시연이며 게임 규칙(시간·자원·점수)과 연결되지 않습니다.'));
  }else if(id==='POWER'){
    const p=powerView(state);root.append(readingsGrid([['수전',p.feeds],['부하 합계',`${p.totalKW} / ${p.capacityKW} kW`],...(full?[['IT 부하',`${p.itLoadKW} kW`],['보조 냉각',`${p.coolingLoadKW} kW`]]:[])]));
    const t=engineTotals(state.game);if(t)root.append(el('p','card-line',`엔진 전력 원장: 사용 ${t.power} 단위 (게임 규칙의 전력은 이 값입니다)`));
    actions.append(opsButton('power-check','전력 계통 점검'));root.append(actions);const r=checkResult(state.ops.checks.power);if(r)root.append(r);
  }else if(id==='UPS'){
    const u=upsView(state);root.append(readingsGrid([['배터리',`${u.battery}%`],['상태',u.mode],...(full?[['예비 시간',u.runtime]]:[])]));
    actions.append(opsButton('ups-test','UPS 자가진단'));root.append(actions);const r=checkResult(state.ops.checks.ups);if(r)root.append(r);
  }else if(id==='NETWORK'){
    const n=networkView(state);root.append(readingsGrid([['서버동 01 업링크 (AIDC 내부)',n.uplink],['고객 전송 경로',n.transit],['도착한 요청 경로',`${activePaths(state).length}개`]]));
    if(full){const table=el('div','link-table');for(const l of n.links){const row=el('div',`link-row${l.cause&&!['ok','rerouted','recovering'].includes(l.cause)?' bad':''}`);row.dataset.link=l.id;row.append(el('span','',`${l.name}${l.active?' · 요청 중':''}`),el('span','',`${l.latencyMs} ms (가상)`),el('span','',l.status));table.append(row);}root.append(table);}
    actions.append(opsButton('network-lookup','경로 상태 조회'));root.append(actions);
    const c=state.ops.checks.network,r=checkResult(c);if(r){root.append(r);if(c.target){const go=button(c.target==='hall'?'서버동 01로 이동':'내 자리로 이동',()=>{if(c.target==='noc')store.setNocView('desk');navigate(c.target,'button');},'',{id:'network-go'});root.append(go);}}
  }else if(id==='HALL-01'){
    const h=hallView(state);root.append(readingsGrid([['엔진 서버',`A~D · GPU ${h.gpuUsed}/${h.gpuTotal} 사용`],['장애·복구 중 서버',`${h.faults}대`],['랙',`엔진 4 (A-01~D-01) · 장식 20`]]));
  }else if(id==='NOC'){
    const open=(state.game?.requests??[]).filter(isOpen).length;root.append(readingsGrid([['운영석','6석 · 근무 5명 (가상)'],['내 요청함',state.game?`열린 요청 ${open}건`:'게임 시작 전']]));
  }
  return root;
}

// ---------- right panel ----------
// Phase 10: who I am in this save (education role, not a real job title). Engine-given roles win (Linux / senior).
const ROLE_BY_KIND={tutorial:'신입 운영 엔지니어 · 실습',story:'신입 운영 엔지니어',free:'운영 담당 · 자유 운영',practice:'운영 담당 · 장 연습',
  global:'운영 담당 · 글로벌 교대',global_free:'운영 담당 · 자유 교대',incident:'장애 대응 담당',incident_practice:'장애 대응 담당 · 사건 연습',linux:'Linux 연수 엔지니어',linux_practice:'Linux 연수 · 사건 연습',senior:'담당 엔지니어 · 선임 평가'};
function roleLine(g){if(!g)return '';const role=g.senior?.role||g.linux?.role||ROLE_BY_KIND[g.kind]||'';return role?`내 직무 · ${role}${g.story?.chapter?.label&&g.kind==='story'?` · ${g.story.chapter.label}`:''}`:'';}
function goalHead(){
  const g=game(),j=g?.journey,cur=j?.current;let step='',title='',hint='',why='',where='',pips=[];
  if(!g){step='게임 선택 전';title=engine.online===false?'Python 엔진이 꺼져 있습니다':'모드를 고르세요';hint=engine.online===false?'npm run play 로 엔진을 실행한 뒤 새로고침하세요. 3D 공간은 둘러볼 수 있습니다.':'위쪽 [메뉴 · 모드]에서 튜토리얼 / 스토리 도전 / 자유·연습을 시작합니다.';}
  else if(j?.kind==='tutorial'&&!j.skipped&&!j.completed&&cur){step=`튜토리얼 ${cur.goalIndex}/${j.total} · ${cur.goalTitle}`;title=cur.title;hint=cur.what;why=`왜: ${cur.why}`;where=`어디서: ${cur.where}`;pips=j.goals.map(x=>x.done?'done':x.current?'now':'');}
  else if(j?.kind==='tutorial'){step=j.completed?'튜토리얼 · 실습 완료':'튜토리얼 · 안내 끔';title=j.completed?'실습을 모두 마쳤습니다':'안내 없이 자유롭게 진행 중';hint=j.completed?'[메뉴 · 모드]에서 스토리 도전을 시작하세요.':'엔진 상태는 그대로입니다. 완료하려면 실제 업무를 끝내세요.';}
  else if(isIncident(g)){const ig=incidentGoal(g);step=ig.label;title=ig.title;hint=ig.what;}
  else if(isGlobal(g)){const gg=globalGoal(g);step=gg.label;title=gg.title;hint=gg.what;where=gg.goal||'';}
  else if(isLaterChapter(g)){const cg=chapterGoal(g);step=cg.label;title=cg.title;hint=cg.what;where=cg.where?`어디서: ${cg.where}`:'';}
  else{const sg=storyGoal(g)||freeGoal(g);if(sg){step=sg.label;title=sg.title;hint=sg.what;why=sg.mentor?`선배: ${sg.mentor}`:'';}}
  $('goal-step').textContent=step;$('goal-title').textContent=title;$('goal-hint').textContent=hint;$('goal-why').textContent=why;$('goal-where').textContent=where;
  $('goal-why').hidden=!why;$('goal-where').hidden=!where;
  // Tutorial: a customer job that is already over is not the same as the tutorial being over. Say both, plainly.
  {const p=$('goal-progress'),req=j?.kind==='tutorial'&&!j.skipped&&!j.completed?j.request:null;p.hidden=!req?.closed;p.replaceChildren();
    if(req?.closed){const rest=j.remaining||[];p.append(el('span','gp-done',`✓ 고객 업무 · 요청 #${req.rid} ${req.finished?'정상 완료':req.status} (점수·자원 반영됨)`),
      el('span','gp-left',`남은 튜토리얼 실습 ${rest.length}개${rest.length?`: ${rest.join(' · ')}`:''}`));}}
  {const role=roleLine(g);$('goal-role').textContent=role;$('goal-role').hidden=!role;}
  $('goal-pips').replaceChildren(...pips.map(c=>{const p=el('i');p.className=c;return p;}));
  if(g?.global?.kind==='free'&&g.incident&&g.global.briefed&&!g.global.done&&!g.global.closing)$('goal-pips').append(button('교대 마무리·결과 보기',()=>send({type:'end_free_shift'}),'link',{'data-free-end':''}));
  // Phase 10: an explicit handoff is reachable from the goal card (it opens the review list, never ends the shift by itself).
  if(g?.incident?.handoff?.available&&g.global?.briefed&&!g.global.done)$('goal-pips').append(button('미해결 인계 검토',()=>{ui.handoffOpen=true;if(store.state.navigation.route!=='noc')store.navigate('noc');store.state.navigation.nocView='desk';openTab('incident');},'link',{'data-handoff-shortcut':''}));
}
function requestSummary(){
  const root=$('req-summary'),g=game(),r=focusRequest(g);root.replaceChildren();
  if(!g){root.append(el('p','card-line','게임을 시작하면 Python 엔진의 실제 요청·자원·시각이 여기에 표시됩니다.'));return;}
  if(!r){root.append(el('p','card-line','아직 도착한 요청이 없습니다.'));return;}
  const row=el('div','req-row');row.append(el('span','flag',r.code),el('strong','',`요청 #${r.id} · ${r.company}`),chip(STAGE_LABEL[r.stage],STAGE_TONE[r.stage]));root.append(row);
  if(r.site)root.append(el('div','req-terms',`${placeName(r)} · ${r.client.industry} · ${r.job.label}`));
  root.append(el('div','req-terms',`원래 요청 · ${termsLine(r)}`));
  if(r.planLabel&&r.allocation.length)root.append(el('div','req-terms',`실행 중 · ${r.planLabel} · GPU ${r.gpu} / 전력 ${r.power}${r.plan!==r.conditions?.requestedMode?' (원래 요청과 다른 모드: 고객 허용·동의 범위)':''}`));
  // The bar glides from the last engine value to the new one (never past what the engine reported).
  const track=el('div','progress-track'),bar=el('i'),was=ui.shownProgress[r.id];bar.style.width=`${was??r.progress}%`;track.append(bar);root.append(track);
  if(was!=null&&was!==r.progress)requestAnimationFrame(()=>{bar.style.width=`${r.progress}%`;});ui.shownProgress[r.id]=r.progress;
  track.dataset.progress=String(r.progress);
  const t=engineTotals(g),fault=(g.servers||[]).find(s=>s.state!=='HEALTHY');
  const chips=el('div','status-chips');
  chips.append(el('span','',`진행 ${Math.round(r.progress)}%`),el('span','',`GPU ${t.gpu} · 전력 ${t.power}`),el('span',fault?'bad':'',fault?`Server ${fault.key} ${fault.state}`:'서버 정상'));root.append(chips);
}
function contextCard(){
  const state=store.state,nav=state.navigation,route=nav.route,root=$('context-card'),g=game();root.replaceChildren();
  if(route==='world'&&isGlobal(g)){root.append(siteList(state,g));return;}
  if(route==='world'){
    const chips=el('div','chip-row');for(const [id,c]of Object.entries(COUNTRIES)){const b=button(id,()=>selectCountry(id),id===nav.country?'active':'',{'data-country':id,'aria-label':`${c.name} 선택`});chips.append(b);}root.append(chips);
    // Tutorial request finished before its origin was looked up: say where it came from (its path stays dark).
    const fp=focusPath(state),tr=g?.journey?.kind==='tutorial'&&g.journey.request?.closed?g.journey.request:null;
    root.append(el('p','card-line',fp?fp.message:tr?`진행 중인 요청은 없습니다. 요청 #${tr.rid} ${tr.company}은 ${tr.finished?'정상 완료되어':'끝나'} 경로가 소등됐고, 출발 국가는 ${tr.country}(${tr.code})입니다.`:g?'지금 열린 요청이 없습니다. 모든 고객 경로가 어둡습니다.':'게임을 시작하면 도착한 요청의 경로만 빛납니다.'));
    if(nav.country&&nav.country!=='KR'){const live=activePaths(state).find(p=>p.code===nav.country);root.append(el('p','card-sub',live?`${COUNTRY_NAMES[nav.country]} · 요청 #${live.rid} 경로 점등 중`:tr?.code===nav.country?`${COUNTRY_NAMES[nav.country]} · 요청 #${tr.rid}의 출발 국가 · ${tr.finished?'정상 완료':tr.status} (경로 소등)`:`${COUNTRY_NAMES[nav.country]} · 지금 도착한 요청 없음`));}
  }else if(route==='campus'){
    const chips=el('div','chip-row facilities');for(const [id,f]of Object.entries(FACILITIES)){const b=button(f.name,()=>selectFacility(id,'chip'),id===nav.facility?'active':'',{'data-facility':id});chips.append(b);}root.append(chips);
    root.append(facilityCard(nav.facility,state));
    const enter=button(nav.facility==='NOC'?'내 자리로 들어가기':nav.facility==='HALL-01'?'서버동 01로 들어가기':'내부로 들어가기',()=>enterFacility(nav.facility,'button'),'',{id:'enter-building',title:'건물을 두 번 클릭하거나 3D 화면에서 Enter'});root.append(enter,el('p','card-tip','팁: 건물을 두 번 클릭(또는 Enter)하면 내부로 들어갑니다.'));
  }else if(route==='noc'){
    root.append(el('p','card-line','내 모니터: 요청함 · 배정 계획 · 장비 진단 · 결과. 시간은 위쪽 시계 옆 [+10분 · ▶ 자동 진행]로 진행합니다.'));
    const t=el('div','chip-row');t.append(button('내 자리',()=>store.setNocView('desk'),nav.nocView==='desk'?'active':'',{'data-noc-view':'desk'}),button('관제실 전체',()=>store.setNocView('overview'),nav.nocView==='overview'?'active':'',{'data-noc-view':'overview'}));root.append(t);
  }else if(route==='hall'){
    root.append(rackCard());
  }else if(route==='room'){
    root.append(facilityCard(nav.room,state,true));
  }
}
// Phase 6 world panel: lit cities first (click = select that city's request in the engine), then the simple source
// list of every virtual customer city grouped by map cluster.
function siteList(state,g){
  const box=el('div','site-list'),lit=litSites(state),fp=focusPath(state);
  box.append(el('p','card-line',fp?fp.message:'지금 열린 요청이 없습니다. 모든 고객 도시가 어둡습니다.'));
  const live=el('div','site-live');live.dataset.siteLive='';
  for(const s of lit){const b=button('',()=>selectCountry(s.code),s.focus?'site-chip active':'site-chip',{'data-site':s.code,'aria-label':`${pathName(s.code)} 요청 선택`});
    b.append(el('strong','',s.code),el('span','',`${SITE_PATHS[s.code]?.name??pathName(s.code)} · 요청 #${s.rid}${s.count>1?` 외 ${s.count-1}건`:''}`));live.append(b);}
  if(!lit.length)live.append(el('small','card-sub','점등된 도시 없음'));
  box.append(el('strong','site-head',`도착한 요청의 도시 ${lit.length}곳`),live);
  const det=el('details','site-sources');det.append(el('summary','',`가상 고객 도시 ${Object.keys(SITE_PATHS).length}곳 · 출처`));
  for(const c of siteClusters()){const row=el('div','site-cluster');row.append(el('b','',c.name));for(const x of c.sites){const on=lit.some(s=>s.code===x.id);const b=button(`${x.city}${on?' ●':''}`,()=>selectCountry(x.id),on?'link on':'link',{'data-site-source':x.id,title:`${x.id} · ${x.lat}, ${x.lon} (지도 표시용 근사)`});row.append(b);}det.append(row);}
  det.append(el('small','ops-note',CATALOG.notice));for(const src of CATALOG.sources)det.append(el('small','ops-note',`${src.topic}: ${src.note}${src.url?` (${src.url})`:''}`));
  box.append(det);return box;
}
// Rack card: engine server data for A-01..D-01; decoration racks say so. Start / re-check are real actions.
function rackCard(){
  const state=store.state,g=game(),a=state.facility.assets.find(x=>x.id===state.facility.selectedId),root=el('div','rack-card'),server=serverOfRack(a.id),r=focusRequest(g);
  const head=el('div','fc-head');head.append(el('strong','',server?`Server ${server} · 랙 ${a.id}`:`랙 ${a.id}`),el('span',`asset-chip`,server?'엔진 서버':'장식 랙'));root.append(head);
  if(!server){root.append(el('p','card-line','교육 범위 밖의 장식 랙입니다. 게임 자원은 1번 열의 엔진 서버 A~D(A-01~D-01)만 사용합니다.'));}
  else if(!g){root.append(el('p','card-line','게임을 시작하면 이 서버의 GPU 슬롯·전력·건강 상태가 표시됩니다.'));}
  else{
    const s=g.servers.find(x=>x.key===server);
    const planned=r?.stage==='incoming'?r.selection?.slices?.find(p=>p.server===server)?.gpuSlots??[]:[];
    const slots=el('div','gpu-slots');s.slots.forEach((owner,i)=>{const d=el('span',owner?'used':planned.includes(i)?'planned':'',owner?`#${owner}`:planned.includes(i)?'예정':'빈');d.title=`GPU 슬롯 ${i+1}`;slots.append(d);});
    root.append(readingsGrid([['상태',s.state==='HEALTHY'?'정상 (HEALTHY)':s.state==='FAULT'?`장애 (FAULT) · ${s.reason||''}`:`복구 중 · ${s.repairLeft}분 남음`],['GPU',`${s.usedGpu}/${s.gpu} 사용`],['전력',`${s.usedPower}/${s.power} 단위`]]),slots);
    if(r){
      const inSel=r.selection?.slices?.find(p=>p.server===server),inAlloc=r.allocation?.find(p=>p.server===server);
      if(isOpen(r)&&r.stage==='incoming'&&r.selection){
        if(inSel){root.append(el('p','card-line ok',`배정안 포함 · 요청 #${r.id} · GPU ${inSel.gpu} / 전력 ${inSel.power} 예정`));root.append(button('이 배정으로 작업 시작',()=>send({type:'start_job',rid:r.id,rack:a.id}),'primary big',{'data-start-job':a.id}));}
        else root.append(el('p','card-line',`요청 #${r.id}의 배정안에는 이 서버가 없습니다. 배정안: ${r.selection.slices.map(p=>`${p.server}(${p.rack})`).join(' · ')}`));
      }else if(isOpen(r)&&r.stage==='incoming')root.append(el('p','card-line','아직 고른 배정안이 없습니다. 내 모니터 [배정 계획]에서 먼저 고르세요.'));
      const check=g.journey?.verifyRacks?.includes(a.id)?g.journey.fault.rid:inAlloc?r.id:null;
      if(inAlloc)root.append(el('p','card-line',`요청 #${r.id} 실행 위치 · GPU 슬롯 ${inAlloc.gpuSlots.join(',')} · 전력 ${inAlloc.power}`));
      // Re-check stays available after the job ends, so the tutorial's post-recovery check can never be locked out.
      if(check!==null)root.append(button('상태 재확인',()=>send({type:'verify',rid:check,rack:a.id}),'',{'data-verify':a.id}));
    }
  }
  if(isIncident(g)){const rows=facilityRows(g,'HALL-01');if(rows)root.append(readingsGrid(rows,'ops-readings inc-facility'));const site=incident.siteEvidence(g,'hall');if(site)root.append(site);}
  const label=el('label','select-line','랙 선택 (키보드)'),select=el('select');select.id='equipment-select';select.setAttribute('aria-label','랙 선택');
  for(const x of state.facility.assets.filter(x=>x.kind==='rack')){const sv=serverOfRack(x.id);const o=el('option','',sv?`${x.id} · Server ${sv}`:`${x.id} · 장식`);o.value=x.id;select.append(o);}
  select.value=a.kind==='rack'?a.id:'A-01';select.addEventListener('change',()=>{selectRack(select.value);scene.focus();});label.append(select);root.append(label);
  return root;
}
function detailBody(){
  const g=game(),r=focusRequest(g),root=$('detail-body');root.replaceChildren();
  if(!g||!r){root.append(el('p','ops-note','게임을 시작하면 엔진 기록이 표시됩니다.'));return;}
  const plans=r.conditions?.plans||{};
  root.append(readingsGrid([['요청 / 고객',`#${r.id} / ${r.company} (${placeName(r)})`],['작업',r.title],...(r.job?[['업무 유형',`${r.job.label} — ${r.job.what}`],['실무 메모',r.job.practice]]:[]),
    ...Object.entries(plans).map(([k,p])=>[MODE_NAMES[k],`GPU ${p.gpu} · 전력 ${p.power} · 네트워크 ${p.network}`]),
    ['허용 모드',allowedLine(r)],['기한',`접수 ${r.terms.received} · 완료 기한 ${r.terms.due} · 최종 접수 ${r.terms.expires}`],
    ['실행',r.planLabel?`${r.planLabel} · GPU ${r.gpu} / 전력 ${r.power}`:'미배정'],['위치',r.allocation.length?r.allocation.map(p=>`${p.server}(${p.rack}) GPU${p.gpu}/전력${p.power}`).join(' · '):'—']]));
  const list=el('ol','result-timeline');for(const line of r.log.slice(-6))list.append(el('li','',line));root.append(list);
  root.append(el('p','ops-note','모든 값은 Python 엔진(session.GameSession)의 실제 상태입니다. 고객·수치는 교육용 가상 데이터입니다.'));
}

// ---------- my monitor ----------
// The diagnosis tab carries the name the engine's sentences use in that chapter: 장비 진단 (tutorial, 제1장, 제4장,
// free), 네트워크 진단 (제3장), 진단 (제5장 — independent diagnosis, evidence comes from the Lab).
const diagLabel=g=>g?.story?.chapterKey===3?'네트워크 진단':g?.story?.training?'진단':'장비 진단';
const tabsFor=g=>{if(g?.linux)return [['inbox','요청함'],['incident','사건'],['linux','Linux'],['plan','배정 계획'],['result','결과']];
  if(isIncident(g))return [['inbox','요청함'],['incident','사건'],['plan','배정 계획'],['diagnosis','장비 진단'],['result','결과']];
  const base=[['inbox','요청함'],['plan','배정 계획'],['diagnosis',diagLabel(g)]];return g?.story?.training?[...base,['lab','연수 · Lab'],['result','결과']]:[...base,['result','결과']];};
function openTab(tab){
  ui.tab=tab;const r=focusRequest(game());
  if(tab==='plan'&&r&&r.stage==='incoming')refreshPlans(r.id);
  else if(tab==='diagnosis'&&r&&r.allocation.length)send({type:'diagnose',rid:r.id},{quiet:true}).then(res=>{if(res?.ok){ui.diagnosis[r.id]={...res.result.diagnosis,clock:res.game.clock.label,stage:requestById(res.game,r.id)?.stage};render();}});
  render();
}
// Read the engine's allocation options for one request. The cache remembers the engine state it was read in
// (planKey) so a consent answer, a clock step or another job never leaves stale options on screen (Issue #11 P0).
function refreshPlans(rid){
  const want=planKey(game(),requestById(game(),rid));if(ui.planLoading[rid]===want)return;ui.planLoading[rid]=want;
  send({type:'view_plans',rid},{quiet:true}).then(res=>{if(ui.planLoading[rid]===want)delete ui.planLoading[rid];
    if(res?.ok&&!res.stale){ui.plans[rid]={...res.result.plans,briefing:res.result.briefing,clock:res.game.clock.label,key:planKey(res.game,requestById(res.game,rid))};render();}});
}
function renderWorkstation(){
  const state=store.state,ws=$('workstation'),g=game();
  ws.hidden=!(state.navigation.route==='noc'&&state.navigation.nocView==='desk')||openingActive||!g;
  document.body.classList.toggle('desk-view',!ws.hidden);if(ws.hidden)return;
  const active=document.activeElement,focusKey=active?.dataset?.focusKey;ws.replaceChildren();
  const bar=el('div','ws-titlebar');bar.append(el('span','','ULSAN AIDC · 운영석 03'),el('span','ws-shift',`${g.modeLabel} · ${g.clock.label}`),button('모니터 닫기',()=>store.setNocView('overview'),'',{'data-leave-desk':'','aria-label':'모니터 닫고 관제실 전체 보기'}));
  const tabs=el('div','ws-tabs');tabs.setAttribute('role','tablist');
  const r=focusRequest(g);
  if(ui.tab==='lab'&&!g.story?.training)ui.tab='inbox';
  if(ui.tab==='incident'&&!isIncident(g))ui.tab='inbox';
  if(ui.tab==='linux'&&!g.linux)ui.tab='inbox';
  for(const [id,label]of tabsFor(g)){
    const badge=id==='inbox'?(g.requests.filter(x=>x.unread).length||''):id==='diagnosis'&&r&&['hw_fault','net_fault'].includes(r.stage)?'!':id==='result'&&((r&&!isOpen(r)&&!r.reported)||(isGlobal(g)&&g.global.done))?'●':id==='lab'&&g.story.training.status.headline?.tone==='warn'?'!':id==='incident'&&isIncident(g)&&g.incident.alerts.length?`⚠${g.incident.alerts.length}`:id==='incident'&&isIncident(g)&&g.incident.open?String(g.incident.open):'';
    const b=button(badge?`${label} ${badge}`:label,()=>openTab(id),ui.tab===id?'active':'',{'data-ws-tab':id,role:'tab','aria-selected':String(ui.tab===id)});b.dataset.focusKey=`tab-${id}`;tabs.append(b);
  }
  const body=el('div','ws-pane');body.dataset.pane=ui.tab;
  ({inbox:paneInbox,plan:panePlan,diagnosis:paneDiagnosis,result:paneResult,lab:(b,gg)=>panes.paneLab(b,gg),incident:(b,gg)=>incident.paneIncident(b,gg),linux:(b,gg)=>linuxPane.pane(b,gg)})[ui.tab](body,g,r);
  ws.append(bar,tabs,body);
  // Linux terminal expanded: only while the Linux tab is shown; other tabs keep the normal monitor size.
  ws.classList.toggle('ws-expanded',ui.tab==='linux'&&!!ui.linuxExpanded&&body.classList.contains('linux-expanded'));
  if(focusKey){const again=ws.querySelector(`[data-focus-key="${focusKey}"]`);again?.focus({preventScroll:true});}
  // Lab: bring the question the player must answer now into view once (inside the monitor pane, no page scroll).
  const target=ws.querySelector('[data-lab-target]'),tkey=target?`${ui.tab}:${target.dataset.labQuestion||''}`:'';
  if(target&&ui.labShown!==tkey){ui.labShown=tkey;target.scrollIntoView({block:'nearest'});}
}
function inboxTools(body,g){
  const counts=inboxCounts(g),bar=el('div','inbox-tools');
  for(const [k,label]of Object.entries(INBOX_FILTERS)){const b=button(`${label} ${counts[k]}`,()=>{ui.filter=k;render();},ui.filter===k?'active':'',{'data-filter':k,'aria-pressed':String(ui.filter===k)});bar.append(b);}
  const sel=el('select');sel.dataset.sort='';sel.setAttribute('aria-label','정렬');for(const [k,label]of Object.entries(INBOX_SORTS)){const o=el('option','',label);o.value=k;sel.append(o);}sel.value=ui.sort;sel.addEventListener('change',()=>{ui.sort=sel.value;render();});bar.append(sel);
  if(counts.unread)bar.append(el('span','chip',`안 읽음 ${counts.unread}`));
  body.append(bar);
}
function paneInbox(body,g,r){
  const compare=panes.compareCard(g);if(compare)body.append(compare);
  // Release polish: request list on the left, the selected request's conditions on the right (one screen).
  const outer=body,cols=el('div','inbox-cols'),left=el('div','inbox-left'),right=el('div','inbox-right');cols.append(left,right);outer.append(cols);body=left;
  const global=isGlobal(g);if(global)inboxTools(body,g);
  const list=el('div','ws-list');
  const rows=global?inboxRows(g,ui.filter,ui.sort):[...g.requests].reverse();
  if(global&&r&&!rows.some(x=>x.id===r.id))rows.unshift(r);   // the selected request stays visible whatever the filter
  for(const x of rows){const row=button('',()=>{if(x.id!==g.focus)send({type:'select_request',rid:x.id},{quiet:true});},x.id===r?.id?'ws-row active':'ws-row',{'data-request-row':String(x.id)});row.append(el('span','flag',x.code),el('strong','',`#${x.id} ${x.company}`),el('span','',x.job?`${x.site.city} · ${x.job.short} · 기한 ${x.terms.due}`:x.title),chip(STAGE_LABEL[x.stage],STAGE_TONE[x.stage]));if(x.unread)row.append(el('i','dot'));list.append(row);}
  if(!rows.length)list.append(el('p','ws-note',`${INBOX_FILTERS[ui.filter]} 없음`));
  body.append(list);
  if(!r){right.append(el('p','ws-note','왼쪽 목록에서 요청을 고르세요.'));return;}
  body=right;
  const card=el('div','ws-card req-detail');
  const lab=el('div','ws-label req-route-line');lab.append(el('span','',`요청 #${r.id} · ${placeName(r)} · ${r.terms.priority||''}`),button('경로 보기 · 세계 지도',()=>routeModal.open(g,r),'link route-open',{'data-route-map':String(r.id)}));card.append(lab);
  const tl=deadlineBar(g,r);if(tl)card.append(tl);
  if(r.job){const who=el('p','ws-note job-line');who.dataset.job=r.job.type;who.textContent=`${r.client.industry} · ${r.job.label}: ${r.job.what}`;card.append(who);}
  if(r.hint){const h=el('p','ws-tip mentor-hint',`선배: ${r.hint}`);h.dataset.hint=String(r.id);card.append(h);}
  const plans=r.conditions?.plans||{},table=el('table','terms-table');table.innerHTML='<thead><tr><th>모드</th><th>GPU</th><th>전력</th><th>네트워크</th><th>고객 허용</th></tr></thead>';
  const tb=el('tbody');for(const [k,p]of Object.entries(plans)){const tr=el('tr');const allowed=r.conditions.allowedModes.includes(k);tr.append(el('td','',`${MODE_NAMES[k]}${k===r.conditions.requestedMode?' (원래 요청)':''}`),el('td','',p.gpu),el('td','',p.power),el('td','',p.network),el('td',allowed?'ok':'warn',allowed?'허용':'동의 필요'));tb.append(tr);}table.append(tb);
  card.append(table,el('p','ws-note',`접수 ${r.terms.received} · 완료 기한 ${r.terms.due} · 미배정 시 최종 접수 종료 ${r.terms.expires}`));
  const conv=ui.conversation[r.id];
  if(conv){const box=el('div','ws-message');for(const [who,text]of conv)box.append(el('strong','',who),el('p','',text.replace(/^\[[^\]]+\]\s*/,'')));card.append(box);}
  const read=button(conv?'요청서 다시 읽기':'요청서 열기 · 고객 메시지 읽기',async()=>{const res=await send({type:'read_request',rid:r.id},{quiet:true});if(res?.ok){ui.conversation[r.id]=res.result.conversation;render();}},conv?'link':'primary',{'data-read-request':String(r.id)});read.dataset.focusKey='read';
  card.append(read);
  if(conv&&r.stage==='incoming')card.insertBefore(button('배정안 비교하기',()=>openTab('plan'),'primary',{'data-open-plan':String(r.id)}),table);
  const decide=panes.decisionRow(g,r);if(decide)card.append(decide);
  if(r.stage==='incoming'&&!isLaterChapter(g)&&!(isGlobal(g)&&g.global.coaching==='none'))card.append(el('p','ws-tip','다음: [배정 계획] 탭에서 모드와 배정안을 비교하세요. 조회는 자원을 쓰지 않습니다.'));
  body.append(card);
}
// Received -> final assignment -> completion deadline on one bar with the current virtual time (engine minutes).
function deadlineBar(g,r){
  const t=r.terms,a=t.receivedMinute,e=t.expiresMinute,d=t.dueMinute,now=g.clock?.minute;if(a==null||d==null||now==null)return null;
  const end=Math.max(d,e??d,now)+10,span=Math.max(10,end-a),pos=m=>`${Math.max(0,Math.min(100,(m-a)/span*100))}%`;
  const box=el('div','deadline-bar');box.dataset.deadlineBar=String(r.id);const track=el('div','dl-track');
  const fill=el('i','dl-now-fill');fill.style.width=pos(now);track.append(fill);
  for(const [m,label,cls]of [[a,`접수 ${t.received}`,'recv'],[e,`최종 접수 ${t.expires}`,'exp'],[d,`완료 기한 ${t.due}`,'due']]){if(m==null)continue;const k=el('span',`dl-mark ${cls}`);k.style.left=pos(m);k.append(el('b'),el('small','',label));track.append(k);}
  const n=el('span','dl-mark now');n.style.left=pos(now);n.append(el('b'),el('small','',`지금 ${g.clock.label}`));track.append(n);
  box.append(track);return box;
}
function modeRow(r,row,res,pv,g){
  const box=el('div',`mode-card${row.agreed?'':' blocked'}`);box.dataset.mode=row.key;
  const head=el('div','mode-head');head.append(el('strong','',row.label),chip(row.status,row.agreed?'ok':'warn'));box.append(head);
  box.append(el('p','ws-note',`GPU ${row.gpu} · 전력 ${row.power} · 지금 시작하면 ${row.minutes}분 → ${row.finish_label} 완료 (기한 ${row.due_label} ${row.on_time?'준수':'초과'})`));
  if(!row.agreed){box.append(el('p','ws-warn',row.reason||res?.reason||'지금 시작할 수 없습니다.'));
    if(r.proposal?.status==='pending')box.append(button('고객 답변 확인',()=>send({type:'check_reply',rid:r.id}),'',{'data-check-reply':String(r.id)}));
    else if(!r.proposal&&r.conditions?.type==='fixed')box.append(button('대안 제시 · 고객 동의 요청',()=>send({type:'propose_alternative',rid:r.id}),'',{'data-propose':String(r.id)}));
  }
  const options=res?.options||[];
  if(row.agreed&&res){
    if(!options.length)box.append(el('p','ws-warn',res.reason));
    const list=el('div','plan-options');
    options.forEach((parts,i)=>{const sel=r.selection&&r.selection.mode===row.key&&r.selection.index===i;
      const b=button('',()=>send({type:'select_plan',rid:r.id,mode:row.key,index:i,slices:parts},{quiet:true}),`plan-option${sel?' selected':''}`,{'data-plan-option':`${row.key}:${i}`,'aria-pressed':String(!!sel)});
      // Hover / keyboard focus previews this engine option on the rack schematic (read-only, nothing is sent).
      if(pv){const show=()=>pv.draw(g,r,parts,`${row.label} · 배정안 ${i+1} 미리보기`);b.addEventListener('pointerenter',show);b.addEventListener('focus',show);
        b.addEventListener('pointerleave',()=>pv.draw(g,r,r.selection?.slices??null,r.selection?`선택한 배정안 · ${r.selection.label} ${r.selection.index+1}`:null));}
      b.append(el('strong','',`배정안 ${i+1}${sel?' · 선택됨':''}`));for(const p of parts)b.append(el('span','',`Server ${p.server} (${p.rack}) · GPU ${p.gpu} / 전력 ${p.power}`));b.append(...panes.impactLines(ui.plans[r.id],row.key,i));list.append(b);});
    box.append(list);
  }else if(!row.agreed&&res){box.append(el('small','ws-note',`엔진 판정: ${res.reason}`));}
  return box;
}
function panePlan(outer,g,r){
  if(!r){outer.append(el('p','ws-note','요청이 없습니다.'));return;}
  // Release polish: conditions and engine options on the left, the engine's server ledger with the chosen /
  // hovered option on the right. Both halves read the same snapshot; nothing here reserves anything.
  const split=el('div','plan-split'),body=el('div','plan-left'),right=el('div','plan-right'),pv=ui.rackPreview??=createRackPreview(el,(canvas,gg,rr,parts,rack)=>scene?.renderRackPreview(canvas,gg,rr,parts,rack));split.append(body,right);outer.append(split);right.append(pv.root);
  if(r.stage!=='incoming'){body.append(el('p','ws-note',r.allocation.length?`요청 #${r.id}은 이미 배정되었습니다: ${r.planLabel} · ${r.allocation.map(p=>`${p.server}(${p.rack})`).join(' · ')}`:`요청 #${r.id}: ${STAGE_LABEL[r.stage]}`));
    pv.draw(g,r,null,r.allocation.length?`현재 배정 · 요청 #${r.id} (서버동 01의 같은 랙·슬롯)`:null);return;}
  pv.draw(g,r,r.selection?.slices??null,r.selection?`선택한 배정안 · ${r.selection.label} ${r.selection.index+1}`:null);
  if(r.selection){const next=el('div','plan-next');next.append(el('strong','',`${r.selection.label} · 배정안 ${r.selection.index+1}`),
    el('small','',`${r.selection.slices.map(p=>p.rack).join(' · ')} · 현장 이동 후 작업 시작`),
    button('선택한 서버 랙으로 이동',()=>goToPlan(r.id),'primary',{'data-go-plan':String(r.id)}));right.append(next);}
  let res=ui.plans[r.id];
  if(!plansFresh(res,g,r)){refreshPlans(r.id);res=null;}
  const head=el('div','ws-label',`요청 #${r.id} 배정 계획 · ${allowedLine(r)}${res?` · 조회 ${res.clock}`:''}`);body.append(head);
  if(!res){body.append(el('p','ws-note',ui.plans[r.id]?'고객 답변·시간·자원 상태가 바뀌어 엔진에 배정안을 다시 조회하는 중…':'엔진에 배정안을 조회하는 중…'));return;}
  const brief=panes.planBriefing(res);if(brief)body.append(brief);
  const list=el('div','mode-list');list.dataset.planList='';
  for(const row of r.modes)list.append(modeRow(r,row,res[row.key],pv,g));
  body.append(list);
  const foot=el('div','ws-foot');foot.append(button('다시 조회',()=>openTab('plan'),'link'));
  foot.append(el('span','ws-tip','선택은 자원을 쓰지 않습니다. 현장 시작 때 점유됩니다.'));
  body.append(foot);
}
function paneDiagnosis(body,g,r){
  if(!r||!r.allocation.length){body.append(el('p','ws-note','실행 중인 작업이 없습니다. 작업을 시작한 뒤 진단할 수 있습니다.'));return;}
  const d=ui.diagnosis[r.id];
  body.append(el('div','ws-label',`요청 #${r.id} ${diagLabel(g)}${d?` · 조회 ${d.clock}`:''} · 증상: ${STAGE_LABEL[r.stage]} · 진행률 ${Math.round(r.progress)}%`));
  const rv=recoveryCard(requestRecovery(g,r,d&&d.stage===r.stage?d:null),el);if(rv)body.append(rv);
  if(!d){body.append(el('p','ws-note','엔진에 진단을 요청하는 중…'));return;}
  if(d.clock!==g.clock.label||d.stage!==r.stage)body.append(el('p','ws-warn',`진단 후 상태가 바뀌었습니다 (진단 ${d.clock} · 지금 ${g.clock.label} ${STAGE_LABEL[r.stage]}). 아래 [다시 진단]으로 최신 증거를 보세요.`));
  if(d.networkDiagnosis)body.append(panes.networkEvidence(d.networkDiagnosis));
  if(d.hardwareDiagnosis)body.append(panes.hardwareEvidence(d.hardwareDiagnosis));
  if(d.training)body.append(panes.trainingSymptom(d));
  const grid=el('div','diag-grid');
  const ev=el('div','ws-card');ev.append(el('strong','',d.training?'관제 정보':'증거'));
  ev.append(readingsGrid([['서버',d.hardware],['네트워크',d.networkDiagnosis?`${d.networkDiagnosis.summary} (위 진단)`:d.network],['작업 이전',d.migration.allowed?'가능':`불가 · ${d.migration.reason}`],['정상 서버 여유',`GPU ${d.free.gpu} · 전력 ${d.free.power}`]]));
  const servers=el('div','diag-servers');for(const s of d.servers)servers.append(chip(`${s.key}(${s.rack}) ${s.state}${s.repairLeft?` ${s.repairLeft}분`:''}`,s.state==='HEALTHY'?'ok':s.state==='FAULT'?'fault':'recover'));ev.append(servers);
  const acts=el('div','ws-card responses');acts.dataset.responses='';acts.append(el('strong','','대응 (엔진이 조건을 검사합니다)'));
  for(const s of d.servers)acts.append(button(`Server ${s.key} 장비 복구 시작 (20분)`,()=>send({type:'begin_repair',rid:r.id,server:s.key}),'',{'data-repair':s.key}));
  acts.append(button('작업 이전 (정상 서버로, 준비 10분)',()=>send({type:'migrate',rid:r.id,index:0}),'',{'data-migrate':String(r.id)}));
  for(const [k,label]of Object.entries(g.responses))acts.append(button(`네트워크 대응 · ${label}`,()=>send({type:'respond',rid:r.id,key:k}),'',{'data-respond':k}));
  if(r.canNotifyDelay)acts.append(button('고객에게 지연 안내',()=>send({type:'notify_delay',rid:r.id}),'',{'data-notify-delay':String(r.id)}));
  grid.append(ev,acts);body.append(grid);
  body.append(button('다시 진단',()=>openTab('diagnosis'),'link'));
}
function shiftActions(body,g){
  const gl=g.global;if(!gl)return;
  if(gl.kind==='free'&&g.incident){const box=el('div','ws-card shift-actions');
    box.append(el('strong','',`글로벌 자유 교대 · ${gl.difficultyLabel} · seed ${gl.seed}`));
    if(gl.done)box.append(button('자유 교대 결과 보기',()=>screens.showShift(),'primary',{'data-free-result':''}));
    else if(gl.closing)box.append(el('p','',`새 접수 중지 · 남은 요청 ${gl.remaining}건 / 사건 ${gl.openIncidents}건을 처리하세요.`));
    else box.append(button('교대 마무리·결과 보기',()=>send({type:'end_free_shift'}),'primary',{'data-end-free':'',...(!gl.briefed?{disabled:''}:{})}));
    body.append(box);return;}
  if(gl.kind!=='shift'||!gl.done)return;
  const box=el('div','ws-card shift-actions');box.dataset.shiftActions=String(gl.shift);
  box.append(el('strong','',isIncident(g)?`${gl.title} ${gl.result.cleared?'목표 달성':'목표 미달성'} · 사건 해결 ${gl.result.resolved}/${gl.result.incidents.length} · 정상 완료 ${gl.result.success}/${gl.result.total}`:`교대 ${gl.shift} ${gl.result.cleared?'클리어':'목표 미달성'} · 정상 완료 ${gl.result.success}/${gl.result.total} · 평균 ${gl.result.average}점`));
  const row=el('div','decision-row');
  if(gl.result.cleared&&gl.next)row.append(button(`교대 ${gl.next} 시작`,()=>send({type:'start_next_shift',shift:String(gl.next)}),'primary',{'data-start-shift':String(gl.next)}));
  if(!gl.result.cleared)row.append(button(`교대 ${gl.shift} 재도전 (새 슬롯)`,()=>retryChapter(),'',{'data-retry-shift':String(gl.shift)}));
  row.append(button('교대 결과 다시 보기',()=>screens.showShift(),'link',{'data-shift-result':String(gl.shift)}));
  box.append(row);body.append(box);
}
function paneResult(body,g,r){
  if(isGlobal(g))shiftActions(body,g);
  if(g.assessment)body.append(assessmentCard(g.assessment,el));
  const done=g.requests.filter(x=>!isOpen(x));
  if(!done.length){body.append(el('p','ws-note','아직 끝난 업무가 없습니다. 작업이 100%가 되면 엔진이 자원을 반환하고 결과를 기록합니다.'));return;}
  const target=r&&!isOpen(r)?r:done.at(-1),s=target.summary||{};
  const card=el('div','ws-card result-card');card.append(el('strong','',`요청 #${target.id} · ${target.company} · ${s.label||STAGE_LABEL[target.stage]}`));
  const orig=target.conditions?.plans?.[target.conditions.requestedMode];
  card.append(readingsGrid([['원래 조건',orig?`${MODE_NAMES[target.conditions.requestedMode]} · GPU ${orig.gpu} / 전력 ${orig.power} / 네트워크 ${orig.network}`:'—'],['실행 조건',s.mode?`${s.mode} · GPU ${s.gpu} / 전력 ${s.power}`:'미실행'],
    ['기한',s.due?`완료 ${s.completed} / 기한 ${s.due} · ${s.deadline}`:'—'],['자원',target.stage==='done'?`GPU ${target.gpu} · 전력 ${target.power} 반환됨`:'—'],['운영 점수',target.score!=null?`${target.score}점`:'—']]));
  const conv=ui.conversation[target.id];
  if(conv){const box=el('div','ws-message');for(const [who,text]of conv)box.append(el('strong','',who),el('p','',text.replace(/^\[[^\]]+\]\s*/,'')));card.append(box);}
  if(target.review)card.append(reviewCard(target.review,el,{open:false}));
  card.append(button(target.reported?'고객 회신 다시 읽기':'결과 확인 · 고객 회신 읽기',async()=>{const res=await send({type:'report',rid:target.id},{quiet:true});if(res?.ok){ui.conversation[target.id]=res.result.conversation;render();}},'primary',{'data-report':String(target.id)}));
  body.append(card);
}

// ---------- header / strip ----------
function renderHeader(){
  const g=game();$('mode-badge').textContent=g?`${g.mode==='tutorial'?g.story.chapter.heading:g.story?`${g.modeLabel} · ${g.story.chapter.heading}`:isIncident(g)?`${g.modeLabel} · ${g.incident.practice?'개별 연습':`근무 ${g.incident.code}`}`:isGlobal(g)&&g.global.kind==='shift'?`${g.modeLabel} · 교대 ${g.global.shift}`:g.modeLabel} · 엔진 연결`:engine.online===false?'엔진 미연결':'게임 선택 전';$('mode-badge').dataset.mode=g?.mode||'';
  $('clock-time').textContent=g?.clock.label??'—';
  if(g?.senior)$('mode-badge').textContent=`${g.senior.role} · 선임 평가 ${g.global.shift}/2`;
  $('mode-badge').title=$('mode-badge').textContent;
  for(const b of document.querySelectorAll('[data-advance]')){b.disabled=!g||!g.canAdvance;b.title=!g?'게임을 시작하세요':!g.canAdvance?'진행 중인 작업이 없습니다 · 먼저 작업을 시작하세요':`가상 시간 ${b.dataset.advance}분 진행`;}
  renderAuto();
}
// Automatic time controls: label, pressed state and why it is holding / stopped (engine decides everything else).
function renderAuto(){
  const g=game(),v=autoTime?.view(),t=$('auto-toggle'),sp=$('auto-speed'),s=$('auto-state');if(!t||!v)return;
  t.disabled=!g||(!g.canAdvance&&!v.on);t.textContent=v.on?'❚❚ 일시정지':'▶ 자동 진행';t.setAttribute('aria-pressed',String(v.on));t.classList.toggle('on',v.on);
  sp.textContent=`${v.speed}×`;sp.disabled=!g;document.body.classList.toggle('auto-on',v.on);
  s.textContent=v.on?(v.hold?`자동 대기 · ${v.hold}`:`자동 진행 · 10분/${v.stepMs/1000}초`):v.reason&&g?.canAdvance?`정지 · ${v.reason}`:'';
  s.dataset.state=v.on?(v.hold?'hold':'run'):'off';
  document.documentElement.style.setProperty('--auto-step',`${v.on?v.stepMs:400}ms`);
}
function renderStrip(){
  const g=game(),j=g?.journey;
  if(j?.kind==='tutorial'&&j.goals){$('strip-eyebrow').textContent='TUTORIAL · 실습';$('objective').textContent=j.completed?'실습 완료':j.current?`${j.current.goalIndex}/${j.total} ${j.current.goalTitle}`:'안내 끔';
    $('stepper').replaceChildren(...j.goals.map(x=>el('li',x.done?'done':x.current?'now':'',x.title)));}
  else if(isLaterChapter(g)){const st=g.story;$('strip-eyebrow').textContent=`STORY · ${st.chapter.heading}`;$('objective').textContent=st.done?`${st.chapter.label} ${st.chapter.stateLabel}`:chapterGoal(g).title;
    $('stepper').replaceChildren(...(st.campaign.length?st.campaign.map(c=>{const li=el('li',c.state==='cleared'?'done':c.key===st.chapterKey?'now':'',c.key===st.chapterKey?c.label:`${c.number}장`);li.dataset.chapter=String(c.key);li.title=`${c.heading} · ${c.stateLabel}`;return li;}):[el('li','now',`${st.chapter.label} 연습`)]));}
  else if(isIncident(g)){const gl=g.global,inc=g.incident;$('strip-eyebrow').textContent=g.senior?`담당 엔지니어 · 선임 평가 ${gl.shift}/2`:gl.kind==='free'?`GLOBAL FREE · ${gl.difficultyLabel} · seed ${gl.seed}`:inc.practice?'INCIDENT PRACTICE · 사건 연습':`INCIDENT SHIFT ${inc.code} · ${gl.shift}/${inc.shiftCount}`;$('objective').textContent=incidentGoal(g).title;
    $('stepper').replaceChildren(...(inc.practice?inc.records:inc.records.filter(r=>r.state!=='armed')).map(r=>{const li=el('li',['closed'].includes(r.state)?'done':r.state==='armed'?'':'now',`${r.id} ${r.cause?r.causeLabel:r.symptom??'대기'}`);li.dataset.incident=r.id;return li;}));}
  else if(isGlobal(g)&&g.global.kind==='shift'){const gl=g.global;$('strip-eyebrow').textContent=`GLOBAL SHIFT ${gl.shift}/${gl.shiftCount}`;$('objective').textContent=globalGoal(g).title;
    $('stepper').replaceChildren(...gl.shifts.map(x=>{const done=gl.history.some(h=>h.shift===x.number&&h.cleared)||(x.number===gl.shift&&gl.done&&gl.result.cleared);const li=el('li',done?'done':x.number===gl.shift?'now':'',`교대 ${x.number} ${x.title}`);li.dataset.shift=String(x.number);return li;}));}
  else if(g?.story){const st=g.story;$('strip-eyebrow').textContent=`STORY · ${st.chapter.heading}`;$('objective').textContent=st.done?`${st.chapter.label} 클리어`:storyGoal(g)?.what??'';
    $('stepper').replaceChildren(...Array.from({length:st.jobsTotal},(_,i)=>el('li',i<st.jobsDone?'done':i===st.jobsDone&&!st.done?'now':'',`업무 ${i+1}`)));}
  else if(isGlobal(g)){$('strip-eyebrow').textContent='GLOBAL FREE · 글로벌 자유 운영';$('objective').textContent=globalGoal(g).what;$('stepper').replaceChildren();}
  else if(g){$('strip-eyebrow').textContent='FREE · 자유 운영';$('objective').textContent=freeGoal(g)?.what??'';$('stepper').replaceChildren();}
  else{$('strip-eyebrow').textContent='MY SHIFT';$('objective').textContent='모드를 고르면 근무가 시작됩니다';$('stepper').replaceChildren();}
  const r=focusRequest(g);$('strip-id').textContent=r?`요청 #${r.id} · ${r.code}${r.site?` ${r.site.city}`:''}`:'—';$('strip-sub').textContent=g?`Python 엔진 · ${g.id}`:'엔진 저장 없음';
}
function renderRouteChain(state){
  const box=$('route-chain');box.hidden=state.navigation.route!=='world';if(box.hidden)return;
  const fp=focusPath(state);box.replaceChildren(el('span','eyebrow',fp?`요청 #${fp.rid} 경로 · ${pathName(fp.code)} → 울산 · 가상`:'도착한 요청 없음 · 모든 경로 소등'));
  const chain=el('div','chain');
  const hasAccess=!!SITE_PATHS[fp?.code]?.legs?.some(l=>l.kind==='land');
  const hops=fp?.domestic?[['backbone','국내 지상망 (국내 고객)'],['aidc','울산 AIDC · 서버동']]
    :[...(hasAccess?[['access','도시 접속·지상 구간']]:[]),['sea','해저 구간'],['landing','부산 권역 육양국'],['backbone','국내 지상망'],['aidc','울산 AIDC · 서버동']];
  for(const [k,label]of hops){const st=(k==='access'?fp?.segments.sea:fp?.segments[k])||'off',bad=st!=='ok'&&st!=='off';const s=el('span',`hop${bad?' bad':''}${fp?' on':''}`,`${bad?'⚠ ':''}${label}`);s.dataset.hop=k;s.dataset.state=st;chain.append(s);}
  box.append(chain,el('small','',fp?fp.message:'해저 케이블은 해안 육양국에서 국내망으로 이어집니다. 건물에 직접 닿지 않습니다.'));
}

// ---------- senior dialogue (briefing). [다음] only turns the page; [근무 시작] is the real action. ----------
const TUTORIAL_BRIEFING=[['mentor','첫 출근을 환영해요!\n저는 오늘 교육을 맡은 선배 엔지니어예요.'],['player','잘 부탁드립니다.\n어디서부터 보면 될까요?'],['mentor','오늘은 실제 화면을 직접 눌러 보며 고객 요청 하나를 끝까지 처리해요.\n저는 어디를 보면 되는지만 알려 줄게요.'],['mentor','오른쪽 위 목표가 지금 할 일 하나예요.\n준비되면 [근무 시작]을 눌러요.']];
const SPEAKER={mentor:'교육 담당자 · 선배 엔지니어',player:'나 · 신입 엔지니어',customer:'고객',system:'시스템 · AIDC 운영 알림'};
const PORTRAIT={mentor:'선배',player:'나',customer:'고객',system:'알림'};
function talkPages(){
  const g=game();if(!g)return null;
  if(g.journey?.kind==='tutorial'&&!g.journey.skipped&&g.journey.current?.id==='briefing')return {key:`${g.id}:tutorial`,pages:TUTORIAL_BRIEFING};
  if(g.mode==='story'&&g.story?.step==='arrival'&&g.story.pages.length)return {key:`${g.id}:story`,pages:g.story.pages};
  if(isGlobal(g)&&(g.global.kind==='shift'||g.incident)&&!g.global.briefed)return {key:`${g.id}:shift${g.global.shift}`,pages:g.global.briefing.map(([role,speaker,text])=>[role,text,speaker])};
  const t=talkFor(g);if(t)return {key:t.key,pages:t.pages,event:t.event,briefing:t.briefing,speakers:true};
  return null;
}
function renderTalk(){
  // A result screen (modal) is on top: the senior waits until it is closed, then speaks.
  const box=$('talk'),t=talkPages();box.hidden=!t||openingActive||!menu.hidden()||$('screen-dialog').open;if(box.hidden)return;
  if(ui.talkKey!==t.key){ui.talkKey=t.key;ui.talkPage=0;}
  const i=Math.min(ui.talkPage,t.pages.length-1),[role,text,speaker]=t.pages[i],last=i===t.pages.length-1;
  box.replaceChildren();box.dataset.role=role;box.dataset.event=t.event||'';
  const who=el('div','talk-who'),portrait=el('span',`portrait ${role}`,PORTRAIT[role]||role),art=crewPortrait(role);if(art)portrait.innerHTML=art;
  who.append(portrait,el('strong','',speaker||SPEAKER[role]||role));
  const p=el('p','talk-text');p.textContent=text;
  const row=el('div','talk-row');row.append(el('span','talk-count',`${i+1} / ${t.pages.length}`));
  if(i>0)row.append(button('이전',()=>{ui.talkPage=i-1;renderTalk();},'link'));
  if(!last)row.append(button('다음',()=>{ui.talkPage=i+1;renderTalk();},'primary',{id:'talk-next'}));
  else if(t.event){
    // Chapters 2-5: [다음] only turns pages. The last page of a briefing is the engine's briefing confirmation;
    // any other last page only records that the pages were read (engine dialogue_seen).
    row.append(button(t.briefing?'브리핑 확인 · 업무 시작':'확인',()=>t.briefing?send({type:'confirm_briefing'}):send({type:'mark_dialogue',event:t.event},{quiet:true}),'primary',{id:'talk-done','data-talk-done':t.event}));
  }
  else row.append(button('근무 시작',()=>send({type:'confirm_briefing'}),'primary',{id:'coach-start'}));
  box.append(who,p,row);
}

function render(){
  const state=store.state,nav=state.navigation,route=nav.route,viewKey=`${route}:${nav.nocView}:${nav.room}`;
  document.body.dataset.route=route;document.body.dataset.mode=game()?.mode||'';$('opening-replay').hidden=!openingPlayed();
  if(scene&&!openingActive&&lastViewKey!==viewKey){scene.setLocation(route,lastViewKey===null,nav.nocView,nav.room);lastViewKey=viewKey;}
  $('scene-eyebrow').textContent=LOCATIONS[route].subtitle;$('scene-title').textContent=routeTitle(route);$('scene-description').textContent=descriptions[route];
  $('scene-code').textContent=({world:'GLOBAL / KR-CENTRED',noc:'NOC / 01',campus:'ULSAN / 01',hall:'HALL / 01',room:`ROOM / ${nav.room}`})[route];$('scene-footnote').textContent=route==='room'&&isIncident(game())?'시설 내부 모식 / 계기 = Python 엔진 사건 상태 (교육용 가상 값)':notes[route];
  $('hall-tools').hidden=route!=='hall';$('noc-tools').hidden=route!=='noc';$('map-legend').hidden=route!=='world';$('back').disabled=route==='world';
  document.querySelectorAll('#noc-tools [data-noc-view]').forEach(b=>b.classList.toggle('active',b.dataset.nocView===nav.nocView));
  $('breadcrumbs').replaceChildren(...breadcrumbs(route).map(x=>{const b=button(x.id==='room'?routeTitle('room'):x.title,()=>navigate(x.id,'crumb'));b.dataset.crumb=x.id;if(x.id===route)b.setAttribute('aria-current','location');return b;}));
  document.querySelectorAll('#places [data-route]').forEach(b=>b.classList.toggle('active',b.dataset.route===route||(route==='room'&&b.dataset.route==='campus')));
  $('action-feedback').textContent=state.notice;
  renderHeader();goalHead();requestSummary();contextCard();detailBody();renderStrip();renderRouteChain(state);renderWorkstation();renderTalk();coach.render();
}

// ---------- mode menu (title) ----------
let lastUnlocks=null,menuPick=null;
const menu=(()=>{
  const box=$('menu');let shown=false;
  async function show(){
    shown=true;box.hidden=false;box.replaceChildren(el('div','menu-card',''));renderTalk();coach.render();
    const health=await api.health();setEngine(!!health.ok,health.message);
    const savesRes=health.ok?await api.saves():null,saves=savesRes?.saves||[];lastUnlocks=savesRes?.unlocks||null;
    // Release polish (Issue #11): a game-like mode select without page scroll. Three base modes on top, the three
    // growth tracks below; every card keeps its real start / resume / option controls (same data-* hooks), the
    // long explanation moves to the detail bar of the selected card. Icons are inline line SVG (no emoji).
    const card=el('div','menu-card menu-v2');
    const head=el('div','menu-head');head.append(el('span','eyebrow','SERVER ROOM SURVIVAL · ULSAN AIDC'),el('h2','','서버실 생존기'),el('p','menu-sub','울산 AIDC 첫 출근. 오늘의 근무를 선택하세요.'));card.append(head);
    const career=lastUnlocks?.career;
    if(career){const map=el('div','career-map');map.dataset.career='';
      const who=el('div','career-who');who.append(el('strong','',`내 직무: ${career.role}`),el('small','',`교육: ${career.education}`));map.append(who);
      const track=el('ol','career-track');for(const stage of career.stages){const li=el('li',stage.done?'career-done':'');li.append(el('i'),el('span','',`${stage.title} ${stage.completed}/${stage.total}`));track.append(li);}map.append(track);
      const side=el('div','career-side');
      side.append(button(career.ending?'선임 평가 다시 도전 (새 슬롯)':'최종 선임 평가 시작',async()=>{if(await newGame('senior'))hide();},'primary',{'data-new':'senior',...(health.ok&&career.seniorAvailable?{}:{disabled:''})}));
      if(!career.seniorAvailable)side.append(el('small','',career.reason));
      for(const s of saves.filter(x=>x.kind==='senior').slice(-2).reverse())side.append(button(`이어하기 · ${s.describe} · ${s.clock}`,async()=>{if(await openGame(s.id))hide();},'link',{'data-resume':s.id}));
      map.append(side);card.append(map);}
    if(!health.ok)card.append(el('p','menu-warn','Python 엔진에 연결할 수 없습니다. 저장소 폴더의 run_game.py를 실행(VS Code에서 F5)한 뒤 이 창을 다시 여세요.'));
    const MODES=[
      ['tutorial','튜토리얼','첫 근무 실습 · 약 10분','선배가 실제 화면의 위치와 이유를 알려 줍니다. 요청 확인 → 배정 → 서버동에서 시작 → 장애 진단·복구 → 결과 보고까지 직접 조작합니다.','base'],
      ['story','스토리 도전','제1~5장 · 안내가 점점 줄어듭니다','첫 근무 → 한정된 자원 → 끊어진 연결 → 서버실의 경보 → 홀로 선 엔지니어. 장을 클리어하면 같은 저장에서 다음 장이 열립니다.','base'],
      ['free','자유·연습','끝없는 근무 · 장 연습','시간에 따라 요청이 계속 도착하고 네트워크 장애도 납니다. 장 연습은 진급 기록이 남지 않는 별도 저장입니다.','base'],
      ['global','글로벌 운영','21개 도시 · 32개 가상 고객','제5장 수료 후: 세계 각지의 서로 다른 AI 업무를 교대 근무 3개로 처리합니다. 글로벌 자유 운영은 seed와 장애 빈도를 정해 언제든 연습할 수 있습니다.','track'],
      ['incident','장애 대응','사건 10종 · 근무 A→B→C','글로벌 교대 3 클리어 후: 네트워크·GPU·스토리지·냉각·전원·플랫폼 사건을 선배와 함께 → 팀 조정 → 독립으로 진단·대응합니다.','track'],
      ['linux','Linux 실무 연수','명령 선택 → 조립 → 직접 입력','제5장 수료 후 5개 근무: 도구 선택 → 명령 조립 → 직접 입력 → 독립 진단·복구·검증·보고. 사건별 연습은 언제든 가능합니다.','track']];
    const ICON={tutorial:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',story:'<path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9"/>',free:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
      global:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',incident:'<path d="M12 4 21 19H3z"/><path d="M12 10v4M12 16.5v.5"/>',linux:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 10 3 2-3 2M12 15h5"/>'};
    const svg=k=>{const s=el('span','mode-glyph');s.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;return s;};
    const last=[...saves].sort((a,b)=>(a.updated??0)-(b.updated??0)).at(-1)?.kind;
    const pickDefault={tutorial:'tutorial',story:'story',practice:'free',free:'free',global:'global',global_free:'global',incident:'incident',incident_practice:'incident',linux:'linux',linux_practice:'linux'}[last]||'tutorial';
    const detail=el('div','menu-detail');detail.setAttribute('aria-live','polite');
    const select=k=>{menuPick=k;for(const t of card.querySelectorAll('[data-mode-card]'))t.classList.toggle('selected',t.dataset.modeCard===k);const m=MODES.find(x=>x[0]===k);
      detail.replaceChildren(svg(k),el('strong','',m[1]),el('p','',m[3]));};
    const zones={base:el('div','mode-zone base'),track:el('div','mode-zone track')};
    zones.base.append(el('span','zone-label','기본 모드'));zones.track.append(el('span','zone-label','성장 과정 · 수료하면 열립니다'));
    const rows={base:el('div','mode-grid base'),track:el('div','mode-grid track')};zones.base.append(rows.base);zones.track.append(rows.track);
    for(const [mode,title,tagline,about,zone]of MODES){
      const c=el('section','mode-card-big');c.dataset.modeCard=mode;c.tabIndex=-1;
      c.addEventListener('pointerenter',()=>select(mode));c.addEventListener('focusin',()=>select(mode));
      const top=el('div','mode-top');top.append(svg(mode));const tt=el('div','mode-titles');tt.append(el('h3','',title),el('p','mode-tagline',tagline));top.append(tt);c.append(top);
      if(zone==='base')c.append(el('p','mode-about',about));
      c.append(button('새로 시작',async()=>{if(await newGame(mode))hide();},'primary',{'data-new':mode,...(health.ok?{}:{disabled:''})}));
      const savesBox=el('div','mode-saves');
      // Phase 7: the incident card lists its shift saves and its practice saves separately (practice never hides a shift save).
      const mine=mode==='linux'?[...saves.filter(s=>s.kind==='linux').slice(-2),...saves.filter(s=>s.kind==='linux_practice').slice(-2)].reverse():mode==='incident'?[...saves.filter(s=>s.kind==='incident').slice(-2),...saves.filter(s=>s.kind==='incident_practice').slice(-2)].reverse()
        :saves.filter(s=>s.kind===mode||(mode==='free'&&s.kind==='practice')||(mode==='global'&&s.kind==='global_free')).slice(-3).reverse();
      for(const s of mine){savesBox.append(button(`이어하기 · ${s.kind==='practice'?'장 연습 · ':''}${s.chapter?.heading&&s.kind!=='tutorial'?`${s.chapter.heading} · `:''}${s.describe||s.id}${s.clock?` · ${s.clock}`:''}`,async()=>{if(await openGame(s.id))hide();},'link',{'data-resume':s.id}));}
      // Chapter select (like the Python chapter menu): pick a story record, then a chapter-start point. It always
      // opens as a NEW slot; the chosen record is never changed.
      const withCp=mode==='story'?saves.filter(s=>s.kind==='story'&&s.checkpoints?.length).reverse():[];
      if(withCp.length){
        const box=el('div','chapter-select'),sel=el('select'),row=el('div','chapter-picks');sel.dataset.chapterSave='';sel.setAttribute('aria-label','장 선택에 쓸 스토리 기록');
        for(const s of withCp){const o=el('option','',`${s.id.replace('aidc_story_slot_','기록 ')} · ${s.chapter?.heading??''}${s.clock?` · ${s.clock}`:''}`);o.value=s.id;sel.append(o);}
        const fill=()=>{const s=withCp.find(x=>x.id===sel.value);row.replaceChildren(el('small','','장 시작 지점부터 (새 슬롯):'));
          for(const k of s.checkpoints)row.append(button(`제${{1:1,2:2,3:3,'3b':4,lab:5}[k]}장`,async()=>{if(await startCheckpoint(s.id,k))hide();},'link',{'data-checkpoint':`${s.id}:${k}`}));};
        sel.addEventListener('change',fill);fill();box.append(el('small','','장 선택 · 재연습'),sel,row);savesBox.append(box);
      }
      const opts=el('div','mode-options');
      const lockLine=(lock)=>{if(lock&&!lock.available){const s=el('small','menu-lock',lock.reason);c.classList.add('locked');return s;}return null;};
      if(mode==='linux'){
        c.querySelector('[data-new]')?.remove();
        const lock=lastUnlocks?.linux;
        const start=button('Linux 연수 시작 (근무 1부터)',async()=>{if(await newGame('linux'))hide();},'primary',{'data-new':'linux',...(health.ok&&lock?.available?{}:{disabled:''})});
        top.after(start);const l=lockLine(lock);if(l)start.after(l);
        const pick=el('div','chapter-picks inline'),sel=el('select');sel.dataset.linuxPractice='';sel.setAttribute('aria-label','Linux 연습 사건');
        for(const [k,label]of [['dns','작업 정지 ①'],['tor_uplink','작업 정지 ②'],['crashloop','작업 정지 ③'],['gpu_health','작업 정지 ④'],['gpu_oom','반복 종료'],['storage_full','기록 실패'],['congestion','속도 저하 ①'],['storage_latency','속도 저하 ②'],['cooling','속도 저하 ③'],['ups','전원 이벤트']]){const o=el('option','',label);o.value=k;sel.append(o);}
        pick.append(el('small','','사건 연습 · 승급 없음'),sel,button('Linux 연습 시작',async()=>{if(await newGame('linux_practice',sel.value))hide();},'link',{'data-new':'linux_practice',...(health.ok?{}:{disabled:''})}));opts.append(pick);
      }
      if(mode==='global'){
        c.querySelector('[data-new]')?.remove();
        const lock=lastUnlocks?.global;const start=button('교대 근무 시작 (교대 1부터)',async()=>{if(await newGame('global'))hide();},'primary',{'data-new':'global',...(health.ok&&lock?.available?{}:{disabled:''})});
        top.after(start);const l=lockLine(lock);if(l)start.after(l);
        const settings=el('div','free-settings'),seed=el('input'),difficulty=el('select');seed.type='number';seed.min='0';seed.max='2147483647';seed.placeholder='seed (자동)';seed.setAttribute('aria-label','자유 교대 seed');seed.dataset.freeSeed='';
        difficulty.setAttribute('aria-label','장애 빈도');difficulty.dataset.freeDifficulty='';
        for(const [v,t]of [['none','무사건 연습'],['relaxed','편안한 · 동시 1건'],['standard','표준 · 동시 2건'],['challenge','도전 · 잦은 사건']]){const o=el('option','',t);o.value=v;o.selected=v==='standard';difficulty.append(o);}
        const free=button('글로벌 자유 운영 (연습 · 진급 기록 없음)',async()=>{const options={difficulty:difficulty.value,...(seed.value===''?{}:{seed:Number(seed.value)})};if(await newGame('global_free',undefined,options))hide();},'',{'data-new':'global_free',...(health.ok?{}:{disabled:''})});settings.append(seed,difficulty,free);opts.append(settings);
      }
      if(mode==='incident'){
        c.querySelector('[data-new]')?.remove();
        const lock=lastUnlocks?.incident;const start=button('장애 대응 근무 시작 (근무 A부터)',async()=>{if(await newGame('incident'))hide();},'primary',{'data-new':'incident',...(health.ok&&lock?.available?{}:{disabled:''})});
        top.after(start);const l=lockLine(lock);if(l)start.after(l);
        const pick=el('div','chapter-picks inline');pick.append(el('small','','개별 사건 연습 · 원인은 직접 판단'));
        const sel=el('select');sel.dataset.incidentPractice='';sel.setAttribute('aria-label','연습할 사건');
        for(const [k,label]of [['dns','작업 정지 ①'],['tor_uplink','작업 정지 ②'],['crashloop','작업 정지 ③'],['gpu_health','작업 정지 ④'],['gpu_oom','반복 종료'],['storage_full','기록 실패'],['congestion','속도 저하 ①'],['storage_latency','속도 저하 ②'],['cooling','속도 저하 ③'],['ups','전원 이벤트']]){const o=el('option','',label);o.value=k;sel.append(o);}
        pick.append(sel,button('연습 시작',async()=>{if(await newGame('incident_practice',sel.value))hide();},'link',{'data-new':'incident_practice',...(health.ok?{}:{disabled:''})}));opts.append(pick);
      }
      if(mode==='free'){const row=el('div','chapter-picks');row.append(el('small','','장 연습 · 진급 기록 없음'));for(const [k,label]of [['2','제2장'],['3','제3장'],['3b','제4장'],['lab','제5장 Lab']])row.append(button(label,async()=>{if(await newGame('practice',k))hide();},'link',{'data-practice':k,...(health.ok?{}:{disabled:''})}));opts.append(row);}
      if(opts.childNodes.length)c.append(opts);
      if(savesBox.childNodes.length)c.append(savesBox);
      rows[zone].append(c);
    }
    const body=el('div','menu-body');body.append(zones.base,zones.track);card.append(body);
    const foot=el('div','menu-foot');foot.append(detail);
    const tail=el('div','menu-tail');if(gameId)tail.append(button('현재 게임으로 돌아가기',hide,'',{id:'menu-close'}));tail.append(el('small','','저장: prototypes/3d-datacenter-001/saves/ · 모든 고객·장비·회선은 교육용 가상 데이터입니다.'));foot.append(tail);card.append(foot);
    select(menuPick&&MODES.some(m=>m[0]===menuPick)?menuPick:pickDefault);
    if(shown)box.replaceChildren(card);
  }
  function hide(){shown=false;box.hidden=true;render();}
  return {show,hide,hidden:()=>!shown};
})();

// ---------- opening: plays when a new game starts, before its briefing; replayable once seen. No game state is touched. ----------
// played.v2 is written only when the cinematic actually starts, so [오프닝 다시 보기] never appears before a first viewing.
// The old seen.v1 flag is left as it is and no longer suppresses the opening. The QA key is for existing automated
// regressions only; the dedicated opening QA never sets it.
const OPENING_PLAYED_KEY='srs3d.opening.played.v2',QA_SKIP_OPENING_KEY='srs3d.qa.skip-opening';
function stored(key){try{return localStorage.getItem(key);}catch{return null;}}
function openingPlayed(){return openingResult!==null||openingActive||stored(OPENING_PLAYED_KEY)==='1';}
function openingSkippedForQA(){return stored(QA_SKIP_OPENING_KEY)==='1';}
function startOpening(reason='replay'){
  if(openingActive||!scene)return false;
  const nav=store.state.navigation;openingReturn={route:nav.route,nocView:nav.nocView,room:nav.room,facility:nav.facility};openingReason=reason;
  try{localStorage.setItem(OPENING_PLAYED_KEY,'1');}catch{/* private mode: replay stays available for this page */}
  openingActive=true;openingStart=performance.now();openingLocation=null;document.body.classList.add('cinematic');$('opening').hidden=false;$('workstation').hidden=true;$('talk').hidden=true;coach.render();
  scene.playCinematic(OPENING,{onSegment:(i,k)=>{
    $('opening-step').textContent=`${String(i+1).padStart(2,'0')} / ${String(OPENING.length).padStart(2,'0')}`;$('opening-title').textContent=k.title;$('opening-sub').textContent=k.sub;
    if(openingLocation!==null&&openingLocation!==k.location){const f=$('opening-fade');f.classList.remove('cut');void f.offsetWidth;f.classList.add('cut');}openingLocation=k.location;
  },onDone:()=>finishOpening('completed')});
  render();return true;
}
function finishOpening(how){
  if(!openingActive)return;scene.stopCinematic();openingActive=false;openingResult={how,seconds:+((performance.now()-openingStart)/1000).toFixed(2)};
  openingResult.reason=openingReason;
  // Return to exactly where the player was (new game: the journey's recorded place at the desk). Local view only.
  document.body.classList.remove('cinematic');$('opening').hidden=true;lastViewKey=null;
  const back=openingReturn||{route:'noc',nocView:'desk'};openingReturn=null;const nav=store.state.navigation;
  nav.nocView=back.nocView||'desk';if(back.room)nav.room=back.room;if(back.facility)nav.facility=back.facility;
  store.navigate(game()?back.route:'noc');render();
  if(!gameId)menu.show();
}
function openingProgress(){const c=scene.cinematicState();if(!c)return 0;return (OPENING.slice(0,c.index).reduce((s,k)=>s+k.duration,0)+c.t)/OPENING_SECONDS;}

const coach=createCoach({$,el,button,store,game,getScene:()=>scene,isBlocked:()=>openingActive||!menu.hidden(),send,toast});
const screens=createScreens({$,el,button,store,game,send,newGame,openGame,retryChapter,showMenu:()=>menu.show(),toast,ui,render});
const panes=createChapterPanes({el,button,chip,readingsGrid,send,ui,render});
const incident=createIncidentPane({el,button,chip,readingsGrid,send,ui,render,here,goTo});
const linuxPane=createLinuxPane({el,button,send,ui,render,toast});
store.subscribe(render);
$('screen-dialog').addEventListener('close',()=>render());
try{
  scene=createScene($('viewport'),store.state.facility,id=>selectRack(id),{worldMode:true,getState:()=>openingActive?{...store.state,game:null}:store.state,reducedMotion:()=>reducedMotion,
    onPick:id=>{const [type,key]=id.split(':');if(type==='country'){const code=pickCode(key);if(code)selectCountry(code);}if(type==='facility')selectFacility(key,'pick');},
    onEnter:id=>{const [type,key]=id.split(':');if(type==='facility')enterFacility(key,'dblclick');}});
  const hash=location.hash.slice(1);if(hash&&!store.navigate(hash))history.replaceState(null,'','#noc');render();$('loading').hidden=true;
  (async()=>{
    const health=await api.health();setEngine(!!health.ok,health.message);
    let saved=null;try{saved=sessionStorage.getItem(GAME_KEY);}catch{}
    if(health.ok&&saved)await openGame(saved);
    if(!gameId)menu.show();
    render();
  })();
  window.worldQA=Object.freeze({snapshot:()=>({state:store.snapshot(),game:store.snapshot().game,gameId,engine:{...engine},pending,ui:{tab:ui.tab,talkPage:ui.talkPage,menu:!menu.hidden()},renderer:scene.snapshot(),stats:{...stats},heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null,visuals:scene.visuals(),worldMarkers:{SG:scene.worldMarker('SG'),JP:scene.worldMarker('JP'),US:scene.worldMarker('US'),KR:scene.worldMarker('KR')},ui2:{filter:ui.filter,sort:ui.sort},cooling:scene.coolingVisual(),deskScreen:scene.deskScreenKey(),network:scene.networkVisual?.()??null,interior:scene.interiorVisual?.()??null,rack:scene.rackVisual?.()??null,slots:scene?.slotVisual?.()??null,opening:{active:openingActive,reason:openingActive?openingReason:null,played:openingPlayed(),replayVisible:!$('opening-replay').hidden,state:scene.cinematicState(),result:openingResult,seconds:OPENING_SECONDS},coach:coach.state(),screens:screens.state()}),
    actions:()=>actionLog.map(x=>({...x})),idle:()=>api.idle().then(()=>pending),projectAsset:id=>scene.projectAsset(id),projectWorld:id=>scene.projectWorld(id),projectPoint:p=>scene.projectPoint?.(p)??null,cameraState:()=>scene.cameraState()});
  function animate(now){const dt=Math.min((now-lastTime)/1000,.1),raw=now-lastTime;lastTime=now;
    if(!document.hidden){scene.pollGpuTimer();const timed=frame%30===0;if(timed)scene.beginGpuTimer();scene.animate(dt);if(timed)scene.endGpuTimer();const gpu=scene.pollGpuTimer();if(timed&&gpu!==null){gpuTimes.push(gpu);if(gpuTimes.length>60)gpuTimes.shift();}frameTimes.push(raw);if(frameTimes.length>300)frameTimes.shift();frame++;
      if(openingActive)$('opening-bar').style.width=`${(openingProgress()*100).toFixed(1)}%`;
      if(frame%6===0)coach.position();
      if(now-lastPerf>1000){const sorted=[...frameTimes].sort((a,b)=>a-b);stats={fps:1000/(frameTimes.reduce((s,x)=>s+x,0)/frameTimes.length),p95FrameMs:sorted[Math.floor(sorted.length*.95)],maxFrameMs:sorted.at(-1),gpuMs:gpuTimes.length?gpuTimes.reduce((s,x)=>s+x,0)/gpuTimes.length:null};const s=scene.snapshot(),heap=performance.memory?performance.memory.usedJSHeapSize/1048576:null;$('performance').textContent=`${stats.fps.toFixed(0)} FPS / ${s.width}×${s.height} / HIGH`;$('perf-panel').textContent=`${s.quality}\n${s.renderer}\nFPS ${stats.fps.toFixed(1)} / p95 ${stats.p95FrameMs.toFixed(2)} ms / GPU ${stats.gpuMs?.toFixed(2)??'미측정'} ms\nJS heap ${heap?.toFixed(1)??'미측정'} MiB / calls ${s.calls} / triangles ${s.triangles}\nGeometries ${s.geometries} / textures ${s.textures}\nGPU 전체 점유·VRAM은 외부 NVIDIA-SMI 별도 계측\n게임 상태는 Python 엔진이 계산합니다.`;lastPerf=now;}
    }requestAnimationFrame(animate);
  }document.addEventListener('visibilitychange',()=>{lastTime=performance.now();});requestAnimationFrame(animate);
}catch(e){$('loading').hidden=true;$('fatal').hidden=false;$('fatal').textContent=`3D 초기화 실패: ${e.message}`;console.error(e);}
