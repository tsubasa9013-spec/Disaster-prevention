(() => {
  // JMA's EQ/volcano feed plus the general-weather feed, which can include typhoon bulletins.
  const FEEDS=[
    "https://www.data.jma.go.jp/developer/xml/feed/eqvol.xml",
    "https://www.data.jma.go.jp/developer/xml/feed/other.xml"
  ];
  const $=id=>document.getElementById(id);
  const status=$("live-status"),updated=$("live-updated"),list=$("live-events"),historyBox=$("live-history");
  if(!status||!list)return;
  let timer=null,history=[],allEvents=[];
  // Reuse detailed XML by URL; the Atom feed refreshes every minute.
  const detailCache=new Map();
  try{history=JSON.parse(localStorage.getItem("dpl-jma-history")||"[]");}catch(_){}
  const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const classify=t=>/台風|熱帯低気圧/.test(t)?"typhoon":/噴火|火山|降灰/.test(t)?"volcano":/津波/.test(t)?"tsunami":/地震|震度|震源|緊急地震/.test(t)?"earthquake":"other";
  const labels={earthquake:"地震",tsunami:"津波",volcano:"火山",typhoon:"台風",other:"その他"};
  function formatJst(value){
    if(!value)return "時刻不明";
    const date=new Date(value);
    if(Number.isNaN(date.getTime()))return String(value);
    return new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(date)+" JST";
  }
  function renderHistory(){
    historyBox.innerHTML=history.slice(0,12).map(x=>'<div class="history-event"><strong>'+esc(x.title)+'</strong><small>'+esc(formatJst(x.updated))+' / '+esc(x.kindLabel)+'</small></div>').join("")||'<p class="empty-live">取得履歴はまだありません。</p>';
  }
  function render(events){
    list.innerHTML="";
    const filter=$("live-filter")?.value||"all";
    const visible=filter==="all"?events:events.filter(e=>classify(e.title)===filter);
    if(!visible.length){list.innerHTML='<p class="empty-live">選択した種類の情報は現在ありません。</p>';return;}
    visible.forEach(e=>{
      const kind=classify(e.title),card=document.createElement("article");card.className="live-event "+kind;
      const tag=document.createElement("span");tag.className="event-kind";tag.textContent=labels[kind];
      const title=document.createElement("strong");title.textContent=e.title;
      const meta=document.createElement("small");meta.textContent=formatJst(e.updated)+(e.summary?" / "+e.summary.slice(0,180):"");
      card.append(tag,title,meta);list.appendChild(card);
    });
  }
  function parseCoordinates(xmlText){
    const found=[];
    const add=(lat,lon)=>{
      if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&!found.some(p=>Math.abs(p.lat-lat)<.01&&Math.abs(p.lon-lon)<.01))found.push({lat,lon});
    };
    let m;
    const decimal=/([+-](?:[0-8]?\d|90)\.\d{1,5})([+-](?:0\d\d|1[0-7]\d|180)\.\d{1,5})/g;
    while((m=decimal.exec(xmlText))!==null)add(Number(m[1]),Number(m[2]));
    const dms=/([+-])(\d{2})(\d{2})([+-])(\d{3})(\d{2})/g;
    while((m=dms.exec(xmlText))!==null){
      const lat=(m[1]==="-"?-1:1)*(Number(m[2])+Number(m[3])/60);
      const lon=(m[4]==="-"?-1:1)*(Number(m[5])+Number(m[6])/60);
      add(lat,lon);
    }
    const separated=/([+-]?\d{1,2}\.\d+)\s*[,/]\s*([+-]?\d{3}\.\d+)/g;
    while((m=separated.exec(xmlText))!==null)add(Number(m[1]),Number(m[2]));
    return found;
  }
  async function readFeed(url){
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const xmlText=await response.text(),doc=new DOMParser().parseFromString(xmlText,"application/xml");
    if(doc.querySelector("parsererror"))throw new Error("XMLを解析できません");
    return [...doc.querySelectorAll("entry")].map(e=>({
      title:e.querySelector("title")?.textContent?.trim()||"タイトルなし",
      updated:e.querySelector("updated")?.textContent?.trim()||e.querySelector("published")?.textContent?.trim()||"",
      summary:e.querySelector("summary")?.textContent?.trim()||"",
      link:e.querySelector("link[rel='alternate']")?.getAttribute("href")||e.querySelector("link")?.getAttribute("href")||""
    }));
  }
  async function enrich(event){
    event.kind=classify(event.title);
    if(!event.link)return event;
    if(detailCache.has(event.link))return Object.assign(event,detailCache.get(event.link));
    try{
      const response=await fetch(event.link,{cache:"no-store"});
      if(!response.ok)return event;
      const points=parseCoordinates(await response.text());
      const details=points.length?{lat:points[0].lat,lon:points[0].lon,...(event.kind==="typhoon"?{track:points}:{})}:{};
      detailCache.set(event.link,details);
      if(detailCache.size>200)detailCache.delete(detailCache.keys().next().value);
      Object.assign(event,details);
    }catch(_){}
    return event;
  }
  async function refresh(){
    status.className="live-status";status.textContent="取得中…（地震・火山／気象・台風）";
    try{
      const results=await Promise.allSettled(FEEDS.map(readFeed));
      const entries=results.filter(r=>r.status==="fulfilled").flatMap(r=>r.value);
      if(!entries.length)throw new Error("公開フィードを取得できません");
      const unique=new Map();entries.forEach(e=>unique.set(e.title+"|"+e.updated,e));
      allEvents=[...unique.values()].sort((a,b)=>(Date.parse(b.updated)||0)-(Date.parse(a.updated)||0));
      // Enrich a bounded number of reports with positions to avoid excessive requests.
      const targets=[
        ...allEvents.filter(e=>classify(e.title)==="typhoon").slice(0,8),
        ...allEvents.filter(e=>classify(e.title)!=="typhoon").slice(0,8)
      ];
      const enriched=await Promise.all(targets.map(enrich));
      render(allEvents);
      if(window.disasterAppState?.mode==="live")window.disasterAppMap?.updateLiveEvents(enriched);
      updated.textContent="最終取得："+formatJst(new Date().toISOString())+" / "+allEvents.length+"件";
      status.className="live-status ok";
      status.textContent=results.every(r=>r.status==="fulfilled")?"接続成功 · 気象庁公開XML":"一部フィード接続 · 取得できた情報を表示";
      const known=new Set(history.map(x=>x.title+"|"+x.updated));
      allEvents.forEach(e=>{
        const key=e.title+"|"+e.updated;
        if(!known.has(key)){const kind=classify(e.title);history.unshift({title:e.title,updated:e.updated||new Date().toLocaleString("ja-JP"),kindLabel:labels[kind]});}
      });
      history=history.slice(0,80);
      try{localStorage.setItem("dpl-jma-history",JSON.stringify(history));}catch(_){}
      renderHistory();
    }catch(error){
      status.className="live-status error";
      status.textContent="取得できません："+(error instanceof TypeError?"通信またはCORS制限":error.message);
      updated.textContent="最終取得："+formatJst(new Date().toISOString());
      list.innerHTML='<p class="empty-live">気象庁公開フィードへの接続に失敗しました。file:// 起動時はブラウザーのCORS制限が原因の可能性があります。ローカルHTTPサーバーで開くか、ネットワーク接続を確認してください。過去の履歴はこの端末に保存されています。</p>';
    }
  }
  function auto(){if(timer)clearInterval(timer);timer=null;if($("live-auto").checked)timer=setInterval(refresh,60000);}
  $("live-refresh").addEventListener("click",refresh);
  $("live-auto").addEventListener("change",auto);
  $("live-filter")?.addEventListener("change",()=>render(allEvents));
  $("mode-live").addEventListener("click",()=>{window.disasterAppSetMode?.("live");refresh();});
  renderHistory();refresh();auto();
})();