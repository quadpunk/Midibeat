/* SPDX-License-Identifier: MIT — Everybody who plays on this device: each player keeps the own nickname, achievements, records and favourites.
 * Songs, notes, sounds and settings are shared. The list lies in bb_profilesV1; who plays right now is still bb_profile, as in older versions. */
(function(root){
'use strict';
const KEY='profilesV1',MAX=40,DIFFS=['veryeasy','easy','medium','adv','hard'],obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),time=v=>Number.isFinite(v)&&v>0?v:0;
function clean(v){const seen=new Set();return (Array.isArray(v)?v:[]).filter(e=>obj(e)&&typeof e.nick==='string'&&e.nick&&[...e.nick].length<=16&&!seen.has(e.nick)&&seen.add(e.nick)).slice(0,MAX)
  .map(e=>({nick:e.nick,created:time(e.created),used:time(e.used),favs:[...new Set((Array.isArray(e.favs)?e.favs:[]).filter(x=>typeof x==='string'&&x&&x.length<=160))].slice(0,3000),diff:DIFFS.includes(e.diff)?e.diff:'',lanes:[4,8].includes(e.lanes)?e.lanes:0}))}
/** For a restored backup: nobody and no favourite is lost, and what is chosen on this device stays. */
function merge(a,b){const out=clean(a);for(const e of clean(b)){const o=out.find(x=>x.nick===e.nick);if(!o)out.push(e);else{o.favs=[...new Set([...o.favs,...e.favs])];o.created=Math.min(o.created||Infinity,e.created||Infinity);if(!Number.isFinite(o.created))o.created=0;o.used=Math.max(o.used,e.used);o.diff||=e.diff;o.lanes||=e.lanes}}return clean(out)}
const same=(a,b)=>a.toLocaleLowerCase()===b.toLocaleLowerCase();

function create(h){
  const $=id=>document.getElementById(id),tr=(a,b)=>h.lang()==='en'?b:a;let from='menu',sure='',memory=null;
  const save=l=>{memory=clean(l);h.store.set(KEY,memory)};
  /** All players: from the list, and those with achievements from before there was a list. The one who plays now comes first. */
  function all(){
    const me=h.nick(),l=clean(memory||h.store.get(KEY,[])),add=nick=>{if(nick&&!l.some(e=>e.nick===nick))l.push({nick,created:0,used:0,favs:[],diff:'',lanes:0})};if(me)add(me);for(const s of h.slots())if(s.any)add(s.nick);
    return l.sort((a,b)=>(b.nick===me)-(a.nick===me)||b.used-a.used||a.nick.localeCompare(b.nick))}
  const mine=l=>l.find(e=>e.nick===h.nick());
  /** Another player takes over. The level and the number of pads follow the player. */
  function enter(nick){let l=all();if(l.length===1)h.seed();const old=mine(l);if(old){old.diff=h.diff();old.lanes=h.lanes()}let e=l.find(x=>x.nick===nick)||l.find(x=>same(x.nick,nick));if(!e)l.push(e={nick,created:Date.now(),used:0,favs:[],diff:'',lanes:0});e.used=Date.now();save(l);h.become(e);return e}
  function renamed(old,nick){const l=all(),e=l.find(x=>x.nick===old),other=l.find(x=>x.nick===nick&&x!==e);if(other&&e){other.favs=[...new Set([...e.favs,...other.favs])];l.splice(l.indexOf(e),1)}else if(e)e.nick=nick;save(l)}
  const taken=(nick,except)=>all().some(e=>e.nick!==except&&same(e.nick,nick));
  function remove(nick){if(nick===h.nick())return;save(all().filter(e=>e.nick!==nick));h.forget(nick)}
  const favs=()=>new Set(mine(all())?.favs||[]);
  function favourite(id){const l=all(),e=mine(l);if(!e)return false;const on=!e.favs.includes(id);e.favs=on?[...e.favs,id]:e.favs.filter(x=>x!==id);save(l);return on}

  const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e};
  const colour=n=>{let x=0;for(const c of n)x=(x*31+c.codePointAt(0))%360;return 'hsl('+x+' 62% 42%)'};
  function render(){
    const l=all(),me=h.nick(),info=new Map(h.slots().map(s=>[s.nick,s]));$('whoT').textContent=tr('Vem spelar?','Who is playing?');$('whoInfo').textContent=tr('Var och en har egna achievements, rekord och favoriter. Låtarna delar ni på.','Everyone has their own achievements, records and favourites. You share the songs.');$('bWhoNew').textContent=tr('Ny spelare','New player');$('bWhoBack').textContent=tr('Tillbaka','Back');
    $('whoList').replaceChildren(...l.map(e=>{const s=info.get(e.nick),on=e.nick===me,bits=[tr('{0} achievements','{0} achievements').replace('{0}',s?.done||0)];if(s?.days)bits.push(tr('{0} dagar i rad','{0} days in a row').replace('{0}',s.days));if(e.favs.length)bits.push('★ '+e.favs.length);
      const card=make('button',{type:'button',className:'whoCard'+(on?' sel':''),onclick:()=>{if(!on)enter(e.nick);leave()}},make('i',{className:'whoFace',textContent:[...e.nick][0].toLocaleUpperCase(),style:'background:'+colour(e.nick)}),make('span',{className:'whoName'},make('b',{textContent:e.nick}),make('small',{textContent:(on?tr('Spelar nu','Playing now')+' · ':'')+bits.join(' · ')})));card.setAttribute('aria-pressed',String(on));
      const act=on?make('button',{type:'button',className:'alt',id:'bWhoRename',textContent:tr('Byt namn','Rename'),onclick:()=>h.edit('rename')}):make('button',{type:'button',className:'alt whoDrop',textContent:sure===e.nick?tr('Säker?','Sure?'):tr('Ta bort','Remove'),onclick:()=>{if(sure!==e.nick){sure=e.nick;$('whoNote').textContent=tr('{0} förlorar sina achievements och favoriter. High scores och låtar finns kvar.','{0} loses the achievements and favourites. High scores and songs stay.').replace('{0}',e.nick);render();return}sure='';$('whoNote').textContent='';remove(e.nick);render()}});
      return make('div',{className:'whoRow'},card,act)}))}
  function open(where){if(where)from=where;sure='';$('whoNote').textContent='';h.setMode('who');render();h.show('who')}
  function leave(){sure='';h.back(from)}
  $('bWhoNew').onclick=()=>h.edit('new');$('bWhoBack').onclick=leave;
  return {all,enter,renamed,taken,remove,favs,favourite,open,leave,render,/** After a backup. */reload(){memory=null},get from(){return from}}
}
const css='#who .panel{width:min(520px,100%);max-height:100%;overflow:auto;touch-action:pan-y;display:grid;gap:10px}#who h2,#who p{margin:0;text-align:center}#whoList{display:grid;gap:8px}.whoRow{display:flex;gap:8px;align-items:stretch}.whoRow>.alt{flex:none;min-width:92px;font-size:14px;padding:6px 10px}'+
'#who .whoCard{flex:1;min-width:0;display:flex;align-items:center;gap:12px;text-align:left;min-height:58px;padding:8px 12px;background:rgba(0,0,0,.32);color:var(--ink,#fff);border:2px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:none}#who .whoCard.sel{border-color:#ffd25a;background:rgba(255,210,90,.12)}.whoFace{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:19px;color:#fff}.whoName{min-width:0;display:grid}.whoName b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px}.whoName small{font-size:13px;opacity:.8;font-weight:500}';
function mount(before){const s=document.createElement('style');s.textContent=css;document.head.append(s);const e=document.createElement('div');e.id='who';e.className='scr';e.innerHTML='<div class="panel" translate="no"><h2 id="whoT"></h2><p class="small" id="whoInfo"></p><div id="whoList"></div><p class="small lanNote" id="whoNote" role="status"></p><button class="pk" id="bWhoNew" type="button"></button><button class="alt" id="bWhoBack" type="button">Tillbaka</button></div>';before.before(e)}
root.BBPlayers={KEY,clean,merge,create,mount};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BBPlayers;
})(typeof window!=='undefined'?window:globalThis);
