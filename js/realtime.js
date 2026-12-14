(() => {
  // JMA disaster-prevention XML: four high-frequency feeds and four long-term feeds.
  const FEEDS=[
    {id:"regular",label:"定時・高頻度",url:"https://www.data.jma.go.jp/developer/xml/feed/regular.xml"},
    {id:"extra",label:"随時・高頻度",url:"https://www.data.jma.go.jp/developer/xml/feed/extra.xml"},
    {id:"eqvol",label:"地震火山・高頻度",url:"https://www.data.jma.go.jp/developer/xml/feed/eqvol.xml"},
    {id:"other",label:"その他・高頻度",url:"https://www.data.jma.go.jp/developer/xml/feed/other.xml"},
    {id:"regular_l",label:"定時・長期",url:"https://www.data.jma.go.jp/developer/xml/feed/regular_l.xml"},
    {id:"extra_l",label:"随時・長期",url:"https://www.data.jma.go.jp/developer/xml/feed/extra_l.xml"},
    {id:"eqvol_l",label:"地震火山・長期",url:"https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"},
    {id:"other_l",label:"その他・長期",url:"https://www.data.jma.go.jp/developer/xml/feed/other_l.xml"}
  ];
  const $=id=>document.getElementById(id);
  const status=$("live-status"),updated=$("live-updated"),list=$("live-events"),historyBox=$("live-history");
  if(!status||!list)return;
  let timer=null,history=[],allEvents=[];
  const detailCache=new Map();
  try{history=JSON.parse(localStorage.getItem("dpl-jma-history")||"[]");}catch(_){}
  const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function classify(t){
    if(/津波/.test(t))return "tsunami";
    if(/地震|震度|震源|緊急地震/.test(t))return "earthquake";
    if(/台風|熱帯低気圧/.test(t))return "typhoon";
    if(/噴火|火山|降灰/.test(t))return "volcano";
    if(/土砂災害|大雨|洪水|浸水|線状降水帯|記録的短時間/.test(t))return "rain";
    if(/警報|注意報|特別警報|早期注意情報/.test(t))return "warning";
    if(/海上|潮位|波浪|高潮/.test(t))return "marine";
    if(/天気予報|週間予報|天候|気温|アメダス|観測|気象解説|天気図|紫外線|黄砂|雪/.test(t))return "forecast";
    return "other";
  }
  const labels={earthquake:"地震",tsunami:"津波",volcano:"火山・降灰",typhoon:"台風",rain:"大雨・洪水・土砂",warning:"警報・注意報",marine:"海洋・潮位",forecast:"予報・観測",other:"その他"};
  function formatJst(value){
    if(!value)return "時刻不明";
    const date=new Date(value);if(Number.isNaN(date.getTime()))return String(value);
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
      const source=document.createElement("small");source.className="live-source";source.textContent=e.feedLabel||"気象庁XML";
      const title=document.createElement("strong");title.textContent=e.title;
      const meta=document.createElement("small");meta.textContent="発表 "+formatJst(e.updated)+(e.summary?" / "+e.summary.slice(0,220):"");
      card.append(tag,source,title,meta);
      if(e.link&&/^https:\/\//.test(e.link)){
        const link=document.createElement("a");link.href=e.link;link.target="_blank";link.rel="noopener noreferrer";link.textContent="詳細XMLを開く";link.className="live-detail-link";card.append(link);
      }
      list.appendChild(card);
    });
  }
  function parseCoordinates(xmlText){
    const found=[],add=(lat,lon)=>{if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&!found.some(p=>Math.abs(p.lat-lat)<.01&&Math.abs(p.lon-lon)<.01))found.push({lat,lon});};
    let m;const decimal=/([+-](?:[0-8]?\d|90)\.\d{1,5})([+-](?:0\d\d|1[0-7]\d|180)\.\d{1,5})/g;
    while((m=decimal.exec(xmlText))!==null)add(Number(m[1]),Number(m[2]));
    const dms=/([+-])(\d{2})(\d{2})([+-])(\d{3})(\d{2})/g;
    while((m=dms.exec(xmlText))!==null)add((m[1]==="-"?-1:1)*(Number(m[2])+Number(m[3])/60),(m[4]==="-"?-1:1)*(Number(m[5])+Number(m[6])/60));
    const separated=/([+-]?\d{1,2}\.\d+)\s*[,/]\s*([+-]?\d{3}\.\d+)/g;
    while((m=separated.exec(xmlText))!==null)add(Number(m[1]),Number(m[2]));
    return found;
  }
  async function readFeed(feed){
    const response=await fetch(feed.url,{cache:"no-store"});
    if(!response.ok)throw new Error(feed.id+" HTTP "+response.status);
    const xmlText=await response.text(),doc=new DOMParser().parseFromString(xmlText,"application/xml");
    if(doc.querySelector("parsererror"))throw new Error(feed.id+" XML parse error");
    return [...doc.querySelectorAll("entry")].map(e=>({
      title:e.querySelector("title")?.textContent?.trim()||"タイトルなし",
      updated:e.querySelector("updated")?.textContent?.trim()||e.querySelector("published")?.textContent?.trim()||"",
      summary:e.querySelector("summary")?.textContent?.trim()||"",
      link:e.querySelector("link[rel='alternate']")?.getAttribute("href")||e.querySelector("link")?.getAttribute("href")||"",
      feedId:feed.id,feedLabel:feed.label
    }));
  }
  async function enrich(event){
    event.kind=classify(event.title);if(!event.link)return event;
    if(detailCache.has(event.link))return Object.assign(event,detailCache.get(event.link));
    try{
      const response=await fetch(event.link,{cache:"no-store"});
      if(response.ok){
        const points=parseCoordinates(await response.text());
        const details=points.length?{lat:points[0].lat,lon:points[0].lon,...(event.kind==="typhoon"?{track:points}:{})}:{};
        detailCache.set(event.link,details);if(detailCache.size>300)detailCache.delete(detailCache.keys().next().value);Object.assign(event,details);
      }
    }catch(_){}
    return event;
  }
  async function refresh(){
    status.className="live-status";status.textContent="取得中…（気象庁XML 8系統）";
    const results=await Promise.allSettled(FEEDS.map(readFeed));
    const successful=results.filter(r=>r.status==="fulfilled"),entries=successful.flatMap(r=>r.value);
    if(!entries.length){
      status.className="live-status error";status.textContent="全フィードの取得に失敗しました";
      updated.textContent="最終取得："+formatJst(new Date().toISOString());
      list.innerHTML='<p class="empty-live">気象庁公開フィードに接続できません。file:// 起動時はCORS制限の可能性があります。ローカルHTTPサーバー経由で開いてください。</p>';return;
    }
    const unique=new Map();entries.forEach(e=>unique.set(e.title+"|"+e.updated,e));
    allEvents=[...unique.values()].sort((a,b)=>(Date.parse(b.updated)||0)-(Date.parse(a.updated)||0));
    // Map pins are limited to recent reports; the complete feed list remains visible below.
    const targets=allEvents.filter(e=>["earthquake","tsunami","volcano","typhoon","rain"].includes(classify(e.title))).slice(0,32);
    const enriched=await Promise.all(targets.map(enrich));
    render(allEvents);
    if(window.disasterAppState?.mode==="live")window.disasterAppMap?.updateLiveEvents(enriched);
    updated.textContent="最終取得："+formatJst(new Date().toISOString())+" / "+allEvents.length+"件 / 成功 "+successful.length+"/8系統";
    status.className="live-status "+(successful.length===FEEDS.length?"ok":"error");
    status.textContent=successful.length===FEEDS.length?"接続成功 · 高頻度4＋長期4フィード":"一部接続 · "+successful.length+"/8系統の情報を表示（失敗分あり）";
    const known=new Set(history.map(x=>x.title+"|"+x.updated));
    allEvents.forEach(e=>{const key=e.title+"|"+e.updated;if(!known.has(key)){history.unshift({title:e.title,updated:e.updated||new Date().toISOString(),kindLabel:labels[classify(e.title)]});known.add(key);}});
    history=history.slice(0,120);try{localStorage.setItem("dpl-jma-history",JSON.stringify(history));}catch(_){}renderHistory();
  }
  function auto(){if(timer)clearInterval(timer);timer=null;if($("live-auto").checked)timer=setInterval(refresh,60000);}
  $("live-refresh").addEventListener("click",refresh);
  $("live-auto").addEventListener("change",auto);
  $("live-filter")?.addEventListener("change",()=>render(allEvents));
  $("mode-live").addEventListener("click",()=>{window.disasterAppSetMode?.("live");refresh();});
  renderHistory();refresh();auto();
})();