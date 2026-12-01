import {stationIdentity} from "./station-identity.js";
// Browser-native compatibility implementation of REEL_ARCHIVE_GUIDE_V1.
// Upstream ReelCommons revision e245b05f02ccad1ea6cb85c40551a110e22f0bf5. No media routes or authority.
const MAX_TIME=4102444800000, DAY=86400000;
export const MAX_BYTES=1048576;
const names=['Retro','Saturday','Midnight','Silicon','Arcade','Underground','Cosmos','Time Machine','Groove','Mystery','Cinema Classics','Random'];
const categories=['retro','animation','midnight','computing','gaming','experimental','space','history','music','mystery','cinema','eclectic'];
export const STATIONS=Object.freeze(names.map((name,i)=>Object.freeze({channel:51+i,name:'REEL '+name,category:categories[i]})));
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX_TIME;
const country=v=>typeof v==='string'&&/^[A-Z]{2}$/.test(v);
const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,95}$/.test(v);
const identifier=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(v);
const bounded=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u001f\u007f]/.test(v);
const filename=v=>bounded(v,180)&&/^[A-Za-z0-9][A-Za-z0-9._ -]*\.(mp4|webm)$/i.test(v);
const denied=v=>v.playbackAuthorized===false&&v.publicationAuthorized===false;
export function readGuide(text){
  if(typeof text!=='string'||text.length>MAX_BYTES||new TextEncoder().encode(text).byteLength>MAX_BYTES)return null;
  let b;try{b=JSON.parse(text);}catch{return null;}
  if(!exact(b,['schema','registry','catalog','country','epochMs','endsAtMs'])||b.schema!=='REEL_ARCHIVE_GUIDE_V1'||
    !country(b.country)||!time(b.epochMs)||!time(b.endsAtMs)||b.endsAtMs<=b.epochMs||b.endsAtMs-b.epochMs>31*DAY)return null;
  const r=b.registry,c=b.catalog;
  if(!exact(r,['schema','revision','entries','playbackAuthorized','publicationAuthorized'])||
    r.schema!=='REEL_ARCHIVE_REGISTRY_V1'||!id(r.revision)||!denied(r)||!Array.isArray(r.entries)||r.entries.length>512||
    !exact(c,['schema','programs','playbackAuthorized','publicationAuthorized'])||
    c.schema!=='REEL_STATION_CATALOG_V1'||!denied(c)||!Array.isArray(c.programs)||c.programs.length>512)return null;
  const reviews=new Map(),sources=new Set();
  for(const e of r.entries){
    if(!exact(e,['assetId','identifier','filename','title','creator','attribution','licenseEvidence','reviewer','reviewedAtMs','expiresAtMs','territories','decision','mode'])||
      !id(e.assetId)||!identifier(e.identifier)||!filename(e.filename)||!bounded(e.title,240)||!bounded(e.creator,240)||
      !bounded(e.attribution,500)||!bounded(e.licenseEvidence,1000)||!bounded(e.reviewer,120)||
      !time(e.reviewedAtMs)||!time(e.expiresAtMs)||e.expiresAtMs<=e.reviewedAtMs||
      !Array.isArray(e.territories)||e.territories.length<1||e.territories.length>250||!e.territories.every(country)||
      new Set(e.territories).size!==e.territories.length||!['approved','denied','revoked'].includes(e.decision)||
      e.mode!=='scheduled-direct-stream'||reviews.has(e.assetId)||sources.has(e.identifier+'/'+e.filename))return null;
    reviews.set(e.assetId,e);sources.add(e.identifier+'/'+e.filename);
  }
  const assigned=new Set(),durations=new Map(),lineup=STATIONS.map(s=>({...s,programs:[],blocked:false}));
  for(const p of c.programs){
    if(!exact(p,['channel','category','assetId','identifier','filename','durationMs','durationEvidence'])||
      !id(p.assetId)||!Number.isSafeInteger(p.durationMs)||p.durationMs<=0||p.durationMs>DAY||!bounded(p.durationEvidence,1000))return null;
    const s=lineup.find(s=>s.channel===p.channel&&s.category===p.category),e=reviews.get(p.assetId);
    const key=p.channel+':'+p.assetId;
    if(!s||!e||e.identifier!==p.identifier||e.filename!==p.filename||assigned.has(key)||
      (durations.has(p.assetId)&&durations.get(p.assetId)!==p.durationMs))return null;
    assigned.add(key);durations.set(p.assetId,p.durationMs);
    s.programs.push(Object.freeze({title:e.title,durationMs:p.durationMs}));
    if(e.decision!=='approved'||!e.territories.includes(b.country)||e.reviewedAtMs>b.epochMs||e.expiresAtMs<b.endsAtMs)s.blocked=true;
  }
  // The local bundle is parsed once into a frozen, private session. No serialized
  // compiled package is accepted, nor is a SHA or an approval claim authenticated.
  return Object.freeze({epochMs:b.epochMs,endsAtMs:b.endsAtMs,lineup:Object.freeze(lineup.map(s=>Object.freeze({...s,programs:Object.freeze(s.programs)})))});
}
export function guideRow(session,channel,now){
  const s=session?.lineup.find(x=>x.channel===channel);
  const empty={status:'empty',current:null,next:null,offsetMs:null,startsAtMs:null,endsAtMs:null};
  if(!s||!s.programs.length)return empty;
  if(s.blocked)return {...empty,status:'blocked'};
  if(!time(now)||now<session.epochMs||now>=session.endsAtMs)return {...empty,status:'outside-window'};
  const cycle=s.programs.reduce((sum,p)=>sum+p.durationMs,0);
  let offset=(now-session.epochMs)%cycle;
  for(let i=0;i<s.programs.length;i++){
    const p=s.programs[i];
    if(offset<p.durationMs){
      const endsAtMs=Math.min(now+p.durationMs-offset,session.endsAtMs);
      return {status:'planned',current:p.title,next:endsAtMs<session.endsAtMs?s.programs[(i+1)%s.programs.length].title:null,
        offsetMs:offset,startsAtMs:now-offset,endsAtMs};
    }
    offset-=p.durationMs;
  }
  return empty;
}
export function stepChannel(channel,direction){
  const i=STATIONS.findIndex(s=>s.channel===channel);
  return STATIONS[((i<0?0:i)+direction+12)%12].channel;
}
export function archiveGuideMarkup(){
  return '<section id="archive-guide" class="archive-guide" aria-label="Archive television guide">'+
    '<div class="eyebrow">REEL REWIND · BROADCAST369</div><h2>Archive television guide</h2><p>12 reserved stations · NOT ON AIR · Local planning only.</p>'+
    '<div class="archive-screen"><div id="archive-ident"></div><strong id="archive-channel"></strong><h3 id="archive-current"></h3><p id="archive-next"></p><p id="archive-time"></p></div>'+
    '<div class="actions"><button class="action secondary" data-archive-step="-1">CH −</button><button class="action secondary" data-archive-step="1">CH +</button><button class="action ghost" data-archive-random>Surprise me</button><button class="action ghost" data-archive-crt aria-pressed="false">CRT texture: Off</button></div>'+
    '<div class="archive-stations" role="group" aria-label="Archive stations">'+STATIONS.map(s=>'<button class="action secondary" data-archive-channel="'+s.channel+'" aria-pressed="false">CH '+String(s.channel).padStart(3,'0')+' · '+s.name+'</button>').join('')+'</div>'+
    '<label class="portable-label" for="archive-file">Inspect local REEL guide bundle (JSON, max 1 MiB)<input id="archive-file" type="file" accept=".json,application/json"></label>'+
    '<button class="action ghost" data-archive-clear>Clear local plan</button><p id="archive-notice" role="status"></p>'+
    '<p class="fineprint">No player, upload, verified rights or automatic media requests. Device UTC clock; local plans are not live broadcasts.</p></section>';
}
export function mountArchiveGuide(root){
  if(!root)return ()=>{};
  let channel=51,session=null,token=0,active=true,crt=false,lastIdentity=null;
  const byId=id=>root.querySelector('#'+id);
  const labels={empty:'Not programmed',blocked:'Review blocked','outside-window':'Outside plan window',planned:'Local plan only'};
  function refresh(){
    const station=STATIONS.find(s=>s.channel===channel),row=guideRow(session,channel,Date.now());
    const identity=stationIdentity(channel), host=byId('archive-ident');
    if(identity && lastIdentity!==channel){
      const card=document.createElement('div');card.className='reel-station-ident';
      card.style.setProperty('--station-accent',identity.accent);
      for(const [tag,cls,value] of [['span','reel-ident-kicker','REEL / STATION ID PREVIEW'],['span','reel-ident-symbol',identity.symbol],['b','',identity.wordmark],['span','',identity.tagline]]){
        const el=document.createElement(tag);el.className=cls;el.textContent=value;
        if(cls==='reel-ident-symbol')el.setAttribute('aria-hidden','true');
        card.append(el);
      }
      host.replaceChildren(card);lastIdentity=channel;
    }
    host.firstElementChild?.classList.toggle('reel-station-crt',crt);
    const toggle=root.querySelector('[data-archive-crt]');
    toggle.setAttribute('aria-pressed',String(crt));toggle.textContent='CRT texture: '+(crt?'On':'Off');
    byId('archive-channel').textContent='CH '+String(channel).padStart(3,'0')+' / '+station.name+' / '+labels[row.status];
    byId('archive-current').textContent=row.current??'No scheduled program';
    byId('archive-next').textContent='NEXT: '+(row.next??'Not scheduled');
    byId('archive-time').textContent=row.startsAtMs===null?'':new Date(row.startsAtMs).toISOString()+' to '+new Date(row.endsAtMs).toISOString()+' · elapsed '+Math.floor(row.offsetMs/1000)+'s';
    root.querySelectorAll('[data-archive-channel]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.archiveChannel)===channel)));
  }
  function clear(){token++;session=null;byId('archive-notice').textContent='';refresh();}
  function click(event){
    const b=event.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-archive-crt')){crt=!crt;refresh();return;}
    if(b.hasAttribute('data-archive-clear')){clear();return;}
    if(b.hasAttribute('data-archive-channel'))channel=Number(b.dataset.archiveChannel);
    else if(b.hasAttribute('data-archive-step'))channel=stepChannel(channel,Number(b.dataset.archiveStep));
    else if(b.hasAttribute('data-archive-random'))channel=51+(channel-51+1+Math.floor(Math.random()*11))%12;
    else return;
    refresh();
  }
  async function change(event){
    if(event.target.id!=='archive-file')return;
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    clear();const request=token;
    let parsed=null;
    try{if(file.size<=MAX_BYTES)parsed=readGuide(await file.text());}catch{}
    if(!active||request!==token)return;
    session=parsed;byId('archive-notice').textContent=parsed?'Local plan loaded. Rights and territory are not authenticated.':'Invalid or oversized guide bundle. No plan loaded.';
    refresh();
  }
  root.addEventListener('click',click);root.addEventListener('change',change);refresh();
  const timer=setInterval(()=>{if(session)refresh();},1000);
  return ()=>{active=false;token++;clearInterval(timer);root.removeEventListener('click',click);root.removeEventListener('change',change);};
}
