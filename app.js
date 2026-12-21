import { changelogEntries } from './changelog.js';

const { createApp } = Vue;
const DATA_BASE = '/data';
const LEGACY_DATA_BASE = 'https://raw.githubusercontent.com/POKEMONGD24/EasiestMediumDemonList/main/data';
const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1c_tyXFIWhv82d17LwP44cj3dheCEXQLeajvthDDdMzk/export?format=csv&gid=0';

const jsonCache = new Map();
async function readJson(path) {
  if(jsonCache.has(path)) return jsonCache.get(path);
  const pending = (async()=>{
  const local = `${DATA_BASE}/${path.split('/').map(encodeURIComponent).join('/')}`;
  try {
    const response = await fetch(local, {cache:'no-cache'});
    if (response.ok) return await response.json();
  } catch {}
  const fallback = `${LEGACY_DATA_BASE}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(fallback);
  if (!response.ok) throw new Error(`Could not load ${path}: ${response.status}`);
  return response.json();
  })();
  jsonCache.set(path,pending);
  try{return await pending;}catch(error){jsonCache.delete(path);throw error;}
}
function parseCsv(text) {
  const rows=[]; let row=[], value='', quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"' && quoted && text[i+1]==='"'){value+='"';i++;}
    else if(c==='"') quoted=!quoted;
    else if(c===','&&!quoted){row.push(value.trim());value='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value.trim());if(row.some(v=>v!==''))rows.push(row);row=[];value='';}
    else value+=c;
  }
  row.push(value.trim());if(row.some(v=>v!==''))rows.push(row);
  const headers=(rows.shift()||[]).map(x=>x.replace(/^"|"$/g,'').trim());
  return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,(values[i]||'').replace(/^"|"$/g,'').trim()])));
}
let sheetPromise;
async function getSheetIndex(){
  if(!sheetPromise) sheetPromise=fetch(SHEET_URL).then(r=>{if(!r.ok)throw Error('Sheet unavailable');return r.text();}).then(parseCsv).then(rows=>new Map(rows.filter(r=>r.ID).map(r=>[String(r.ID).trim(),r]))).catch(e=>{sheetPromise=null;return new Map();});
  return sheetPromise;
}
const round=n=>Math.round((n+Number.EPSILON)*1000)/1000;
function score(rank,percent,minPercent){
  if(rank>150&&rank<=305)return 5;
  if(rank>305&&rank<=433)return 2;
  if(rank>433)return 1;
  if(percent<100)return 0;
  let result=(-7.3731*Math.sqrt(rank-1)+100)*((percent-(minPercent-1))/(100-(minPercent-1)));
  result=Math.max(0,result);
  return percent!==100?round(result-result/3):Math.max(round(result),0);
}
function getFontColour(hex){
  if(!hex)return '#fff';
  const c=hex.replace('#','');
  if(c.length!==6)return '#fff';
  const r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16);
  return (r*299+g*587+b*114)/1000>=150?'#17151c':'#fff';
}
function embed(url){
  if(!url)return '';
  const yt=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if(yt)return 'https://www.youtube-nocookie.com/embed/'+yt[1];
  const gd=url.match(/(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=)([\w-]+)/);
  if(gd)return 'https://drive.google.com/file/d/'+gd[1]+'/preview';
  return url;
}
function makeChangelog(){
  return (changelogEntries||[]).map((entry,i)=>({
    ...entry,
    id:entry.id??i,
    date:entry.date||'',
    message:entry.message||formatChange(entry)
  }));
}
function formatChange(e){
  const pos=e.aboveLevel&&e.belowLevel? `, above ${e.aboveLevel} and below ${e.belowLevel}`:e.aboveLevel?`, below ${e.aboveLevel}`:e.belowLevel?`, above ${e.belowLevel}`:'';
  if(e.action==='Placed')return `${e.level} was placed at #${e.toRank}${pos}`;
  if(e.action==='Removed')return `${e.level} was removed from #${e.fromRank}`;
  if(e.action==='Moved')return `${e.level} was moved from #${e.fromRank} to #${e.toRank}${pos}`;
  if(e.action==='Promoted')return `${e.level} was promoted to #${e.toRank}${pos}`;
  if(e.action==='Demoted')return `${e.level} was demoted to ${e.toList||'Legacy List'}`;
  return e.detail||'List updated.';
}
async function loadList(){
  const [summaries,paths,packs]=await Promise.all([readJson('_list-summary.json'),readJson('_list.json'),readJson('_packlist.json')]);
  const summaryMap=new Map((summaries||[]).map(x=>[x.path,x]));
  return {paths,summaries:(paths||[]).map((path,i)=>({...summaryMap.get(path),path,rank:i+1,name:summaryMap.get(path)?.name||path})),packs};
}
async function loadLevel(path){
  const [level,sheet,packs]=await Promise.all([readJson(path+'.json'),getSheetIndex(),readJson('_packlist.json')]);
  const row=sheet.get(String(level.id).trim());
  const packMembership=(packs||[]).filter(p=>(p.levels||[]).includes(path)).map(p=>({name:p.name,colour:p.colour}));
  return {...level,path,length:row?.Length||level.length||'',tier:row?.Tier||level.tier||'',enjoyment:row?.Enjoyment||level.enjoyment||'',mdsTier:row?.['MDS Tier (~ means not enough ops)']||level.mdsTier||'',packs:packMembership,records:[...(level.records||[])].sort((a,b)=>b.percent-a.percent)};
}
async function loadAllLevels(paths){
  const results=[];
  for(let i=0;i<paths.length;i+=12){
    const chunk=await Promise.all(paths.slice(i,i+12).map(async(path,index)=>{
      try{return await loadLevel(path);}catch(error){return {path,name:path,loadError:error.message,rank:i+index+1,records:[]};}
    }));
    results.push(...chunk);
  }
  return results;
}
async function makeLeaderboard(paths,packs){
  const levels=await loadAllLevels(paths);
  const users=new Map();
  const getUser=name=>{
    const key=String(name||'Unknown').trim();
    const found=[...users.keys()].find(x=>x.toLowerCase()===key.toLowerCase());
    const actual=found||key;
    if(!users.has(actual))users.set(actual,{user:actual,verified:[],completed:[],progressed:[],packs:[],total:0});
    return users.get(actual);
  };
  levels.forEach((level,index)=>{
    if(level.loadError)return;
    const rank=index+1;
    const verifier=getUser(level.verifier);
    verifier.verified.push({rank,level:level.name,score:score(rank,100,level.percentToQualify||100),link:level.verification});
    (level.records||[]).forEach(record=>{
      const player=getUser(record.user);
      const item={rank,level:level.name,levelPath:level.path,score:score(rank,record.percent,level.percentToQualify||100),link:record.link,percent:record.percent};
      if(record.percent===100)player.completed.push(item);else player.progressed.push(item);
    });
  });
  const result=[...users.values()];
  result.forEach(player=>{
    player.total=round([...player.verified,...player.completed,...player.progressed].reduce((n,x)=>n+x.score,0));
    const completed=new Set(player.completed.map(x=>x.levelPath));
    player.packs=(packs||[]).filter(p=>(p.levels||[]).length&&(p.levels||[]).every(x=>completed.has(x)));
  });
  return result.sort((a,b)=>b.total-a.total);
}

createApp({
  data(){
    return {
      nav:[{id:'home',label:'Home'},{id:'list',label:'List'},{id:'leaderboard',label:'Leaderboard'},{id:'packs',label:'Packs'},{id:'roulette',label:'Roulette'}],
      listTabs:[{id:'list',label:'List',start:1,end:150},{id:'legacy',label:'Legacy',start:151,end:305},{id:'demotes',label:'Demotes',start:306,end:433},{id:'blacklist',label:'Blacklist',start:434,end:Infinity}],currentListTab:'list',
      page:'home',mobileMenu:false,dark:JSON.parse(localStorage.getItem('dark')||'false'),
      listSummaries:[],listPaths:[],packs:[],editors:[],changelog:makeChangelog(),weeklyDemons:[
        {name:'Final Step',creator:'Gw Jumper',id:'659434',showcase:'https://youtu.be/G1VklTjvy9A'},
        {name:'Iridescent Mania',creator:'coldpot',id:'93069861',showcase:'https://youtu.be/N8rKOcCyN3g'},
        {name:'This Journey',creator:'JuanMiguelXD',id:'112007768',showcase:'https://youtu.be/cedQo-CqZx0'}
      ],
      homeSearch:'',homePage:1,levelSearch:'',selectedPath:'',selectedLevel:null,detailLoading:false,
      leaderboard:[],leaderboardLoading:false,leaderboardLoaded:false,playerSearch:'',selectedPlayer:'',selectedPack:0,packLevels:[],selectedPackLevel:0,
      rouletteOptions:[{key:'main',label:'List',enabled:true,start:0,end:150},{key:'legacy',label:'Legacy',enabled:false,start:150,end:305},{key:'demotes',label:'Demotes',enabled:false,start:305,end:433},{key:'blacklist',label:'Blacklist',enabled:false,start:433,end:Infinity}],
      rouletteLevels:JSON.parse(localStorage.getItem('roulette')||'null')?.levels||[],
      rouletteProgress:JSON.parse(localStorage.getItem('roulette')||'null')?.progression||[],
      roulettePercent:null,rouletteGivenUp:false,toast:'',toastTimer:null,changeSearch:'',changePage:1
    };
  },
  computed:{
    homeChanges(){const q=this.homeSearch.trim().toLowerCase();const rows=this.changelog.filter(x=>!q||x.message.toLowerCase().includes(q));return rows.slice((this.homePage-1)*8,this.homePage*8);},
    homePageCount(){const q=this.homeSearch.trim().toLowerCase();return Math.max(1,Math.ceil(this.changelog.filter(x=>!q||x.message.toLowerCase().includes(q)).length/8));},
    filteredLevels(){const q=this.levelSearch.trim().toLowerCase();const tab=this.listTabs.find(x=>x.id===this.currentListTab)||this.listTabs[0];return this.listSummaries.filter(x=>x.rank>=tab.start&&x.rank<=tab.end&&(!q||x.name.toLowerCase().includes(q)||String(x.id||'').includes(q)));},
    currentTabCount(){const tab=this.listTabs.find(x=>x.id===this.currentListTab)||this.listTabs[0];return this.listSummaries.filter(x=>x.rank>=tab.start&&x.rank<=tab.end).length;},
    filteredPlayers(){const q=this.playerSearch.trim().toLowerCase();return this.leaderboard.filter(x=>x.user.toLowerCase().includes(q));},
    activePlayer(){return this.filteredPlayers.find(x=>x.user===this.selectedPlayer)||this.filteredPlayers[0]||null;},
    filteredChangelog(){const q=this.changeSearch.trim().toLowerCase();return this.changelog.filter(x=>!q||x.message.toLowerCase().includes(q));},
    changelogPage(){return this.filteredChangelog.slice((this.changePage-1)*20,this.changePage*20);},
    changePageCount(){return Math.max(1,Math.ceil(this.filteredChangelog.length/20));},
    currentRouletteLevel(){return this.rouletteLevels[this.rouletteProgress.length]||null;}
  },
  watch:{
    homeSearch(){this.homePage=1;},changeSearch(){this.changePage=1;},
    selectedPack(){this.loadPackLevels();},
    currentListTab(){this.levelSearch='';const tab=this.listTabs.find(x=>x.id===this.currentListTab)||this.listTabs[0];const first=this.listSummaries.find(x=>x.rank>=tab.start&&x.rank<=tab.end);if(first)this.selectLevel(first.path);}
  },
  async mounted(){
    try{
      const data=await loadList();
      this.listSummaries=data.summaries;this.listPaths=data.paths;this.packs=data.packs||[];
      this.editors=await readJson('_editors.json').catch(()=>[]);
      if(this.listSummaries.length)this.selectLevel(this.listSummaries[0].path);
    }catch(error){this.notify('Could not load list data: '+error.message);}
    this.$watch('page',page=>{location.hash=page==='home'?'#/':'#/'+page;this.mobileMenu=false;});
    const route=location.hash.replace(/^#\/?/,'').split('/')[0];
    if(['list','leaderboard','packs','roulette','changelog'].includes(route))this.page=route;
    if(this.page==='leaderboard') await this.loadLeaderboard();
    if(this.page==='packs') await this.loadPackLevels();
    window.addEventListener('hashchange',()=>{const p=location.hash.replace(/^#\/?/,'').split('/')[0];this.navigate(['list','leaderboard','packs','roulette','changelog'].includes(p)?p:'home');});
  },
  methods:{
    async navigate(page){this.page=page;this.mobileMenu=false;if(page==='leaderboard'&&!this.leaderboardLoaded)await this.loadLeaderboard();if(page==='packs'&&!this.packLevels.length)await this.loadPackLevels();},
    async loadLeaderboard(){if(this.leaderboardLoading||this.leaderboardLoaded)return;this.leaderboardLoading=true;try{this.leaderboard=await makeLeaderboard(this.listPaths,this.packs);this.selectedPlayer=this.leaderboard[0]?.user||'';this.leaderboardLoaded=true;}catch(error){this.notify('Could not calculate leaderboard: '+error.message);}finally{this.leaderboardLoading=false;}},
    listCategory(rank){return rank<=150?'List':rank<=305?'Legacy':rank<=433?'Demotes':'Blacklist';},
    toggleTheme(){this.dark=!this.dark;localStorage.setItem('dark',JSON.stringify(this.dark));},
    async selectLevel(path){this.selectedPath=path;this.detailLoading=true;this.selectedLevel=null;const summary=this.listSummaries.find(x=>x.path===path);try{const level=await loadLevel(path);this.selectedLevel={...level,rank:summary?.rank||0};}catch(e){this.notify('Could not load level: '+e.message);}finally{this.detailLoading=false;}},
    async selectPack(index){this.selectedPack=index;this.selectedPackLevel=0;},
    async loadPackLevels(){const pack=this.packs[this.selectedPack];if(!pack)return;this.packLevels=await Promise.all((pack.levels||[]).map(async path=>{try{return await loadLevel(path);}catch{return {path,name:path,records:[]};}}));this.selectedPackLevel=0;},
    async startRoulette(){
      const selected=this.rouletteOptions.filter(x=>x.enabled);if(!selected.length){this.notify('Select at least one list section.');return;}
      this.notify('Generating roulette…');
      const all=await loadAllLevels(this.listPaths);
      const pool=selected.flatMap(o=>all.slice(o.start,o.end)).filter(x=>!x.loadError).map(x=>({rank:x.rank,id:x.id,name:x.name,video:x.verification}));
      for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
      this.rouletteLevels=pool.slice(0,100);this.rouletteProgress=[];this.rouletteGivenUp=false;this.roulettePercent=null;this.saveRoulette();this.notify('Roulette generated.');
    },
    saveRoulette(){localStorage.setItem('roulette',JSON.stringify({levels:this.rouletteLevels,progression:this.rouletteProgress}));},
    submitRoulette(){const n=Number(this.roulettePercent);const previous=this.rouletteProgress.at(-1)||0;if(!Number.isFinite(n)||n<=previous||n>100){this.notify('Enter a percentage higher than your previous best, up to 100.');return;}this.rouletteProgress.push(n);this.roulettePercent=null;this.saveRoulette();},
    giveUpRoulette(){this.rouletteGivenUp=true;localStorage.removeItem('roulette');},
    importRoulette(){this.$refs.rouletteFile?.click();},
    async readRoulette(event){const file=event.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.levels)||!Array.isArray(data.progression))throw Error();this.rouletteLevels=data.levels;this.rouletteProgress=data.progression;this.rouletteGivenUp=false;this.saveRoulette();this.notify('Roulette imported.');}catch{this.notify('Invalid roulette file.');}event.target.value='';},
    exportRoulette(){const blob=new Blob([JSON.stringify({levels:this.rouletteLevels,progression:this.rouletteProgress},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='emdl-roulette.json';a.click();URL.revokeObjectURL(url);},
    copy(value){navigator.clipboard?.writeText(String(value)).then(()=>this.notify('Copied to clipboard.')).catch(()=>this.notify('Clipboard access unavailable.'));},
    notify(message){this.toast=message;clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>this.toast='',2600);},
    embed,fontColour:getFontColour,
    formatScore(value){return Number(value||0).toLocaleString(undefined,{maximumFractionDigits:3});}
  },
  async created(){},
  template:undefined
}).mount('#app');

