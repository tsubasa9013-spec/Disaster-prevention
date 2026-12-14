(() => {
  const FEED="https://www.data.jma.go.jp/developer/xml/feed/eqvol.xml";
  const $=id=>document.getElementById(id);
  const status=$("live-status"), updated=$("live-updated"), list=$("live-events"), historyBox=$("live-history");
  if(!status||!list)return;
  let timer=null, history=[], allEvents=[];
  try{history=JSON.parse(localStorage.getItem("dpl-jma-history")||"[]");}catch(_){}
  const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const classify=t=>/噴火|火山|降灰/.test(t)?"volcano":/津波/.test(t)?"tsunami":/地震|震度|震源|緊急地震/.test(t)?"earthquake":"other";
  function renderHistory(){historyBox.innerHTML=history.slice(0,12).map(x=>'<div class="history-event"><strong>'+esc(x.title)+'</strong><small>'+esc(x.updated)+' / '+esc(x.kindLabel)+'</small></div>').join("")||'<p class="empty-live">取得履歴はまだありません。</p>';}
  function render(events){
    list.innerHTML="";
    const filter=$("live-filter")?.value||"all";
    const visible=filter==="all"?events:events.filter(e=>classify(e.title)===filter);
    if(!visible.length){list.innerHTML='<p class="empty-live">選択した種類の情報は現在ありません。</p>';return;}
    visible.forEach(e=>{
      const kind=classify(e.title), label={earthquake:"地震",tsunami:"津波",volcano:"火山",other:"その他"}[kind];
      const card=document.createElement("article");card.className="live-event "+kind;
      const tag=document.createElement("span");tag.className="event-kind";tag.textContent=label;
      const title=document.createElement("strong");title.textContent=e.title;
      const meta=document.createElement("small");meta.textContent=(e.updated||"発表時刻不明")+(e.summary?" / "+e.summary.slice(0,180):"");
      card.append(tag,title,meta);list.appendChild(card);
    });
  }
  async function refresh(){
    status.className="live-status";status.textContent="取得中…";
    try{
      const response=await fetch(FEED+"?t="+Date.now(),{cache:"no-store"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const xmlText=await response.text(), doc=new DOMParser().parseFromString(xmlText,"application/xml");
      if(doc.querySelector("parsererror"))throw new Error("XMLを解析できません");
      const entries=[...doc.querySelectorAll("entry")].map(e=>({
        title:e.querySelector("title")?.textContent?.trim()||"タイトルなし",
        updated:e.querySelector("updated")?.textContent?.trim()||e.querySelector("published")?.textContent?.trim()||"",
        summary:e.querySelector("summary")?.textContent?.trim()||"",
        link:e.querySelector("link[rel='alternate']")?.getAttribute("href")||e.querySelector("link")?.getAttribute("href")||""
      }));
      const enriched=await Promise.all(entries.slice(0,10).map(async e=>{
        e.kind=classify(e.title);
        if(!e.link)return e;
        try{
          const detail=await fetch(e.link,{cache:"no-store"});
          if(!detail.ok)return e;
          const xml=await detail.text();
          const match=xml.match(/[+-](?:[0-8]?\d|90)\.\d{2,}[+-](?:0\d\d|1[0-7]\d|180)\.\d{2,}/);
          if(match){
            const pair=match[0].match(/[+-]\d+\.\d+/g);
            if(pair?.length>=2){e.lat=Number(pair[0]);e.lon=Number(pair[1]);}
          }
        }catch(_){}
        return e;
      }));
      allEvents=entries;
      render(allEvents);
      if(window.disasterAppState?.mode==="live") window.disasterAppMap?.updateLiveEvents(enriched);
      const now=new Date().toLocaleString("ja-JP");
      updated.textContent="最終取得："+now+" / "+entries.length+"件";
      status.className="live-status ok";status.textContent="接続成功 · 気象庁公開XML";
      const known=new Set(history.map(x=>x.title+"|"+x.updated));
      entries.forEach(e=>{const key=e.title+"|"+e.updated;if(!known.has(key)){const k=classify(e.title);history.unshift({title:e.title,updated:e.updated||now,kindLabel:({earthquake:"地震",tsunami:"津波",volcano:"火山",other:"その他"})[k]});}});
      history=history.slice(0,80);localStorage.setItem("dpl-jma-history",JSON.stringify(history));renderHistory();
    }catch(error){
      status.className="live-status error";
      status.textContent="取得できません："+(error instanceof TypeError?"通信またはCORS制限":error.message);
      updated.textContent="最終取得："+new Date().toLocaleString("ja-JP");
      list.innerHTML='<p class="empty-live">公開フィードへの接続に失敗しました。file:// 起動時はブラウザーのCORS制限が原因の可能性があります。ローカルHTTPサーバーで開くか、ネットワーク接続を確認してください。過去の履歴はこの端末に保存されています。</p>';
    }
  }
  function auto(){if(timer)clearInterval(timer);timer=null;if($("live-auto").checked)timer=setInterval(refresh,60000);}
  $("live-refresh").addEventListener("click",refresh);$("live-auto").addEventListener("change",auto);
  $("live-filter")?.addEventListener("change",()=>render(allEvents));
  $("mode-live").addEventListener("click",()=>{window.disasterAppSetMode?.("live");refresh();});
  renderHistory();refresh();auto();
})();