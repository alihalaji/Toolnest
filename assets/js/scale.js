/* Toolnest — Scale runtime — localised titles/meta/hreflang/JSON-LD, sitemap &
   robots downloads, language routes. Runs last.
   Split from the single-file app. Code moved verbatim, not rewritten.
   Classic scripts, loaded in order by index.html; globals are shared.
*/
"use strict";


/* ================= PHASE 10: SCALE RUNTIME ================= */
var SEO_BASE = "https://alihalaji.github.io/Toolnest";

var currentCat = null;


function viewParts(){
  var parts = (location.hash||"#/").replace(/^#\//,"").split("/").filter(Boolean);
  if(parts.length && LANGSET[parts[0]]) parts = parts.slice(1);
  return parts;
}

function viewHashFor(code){
  var rest = viewParts();
  return "#/" + (code==="en" ? "" : code+"/") + rest.join("/") + (rest.length ? "" : "");
}

function pagePath(lang, page){
  var base = lang==="en" ? "" : "/"+lang;
  if(page.type==="home") return base+"/";
  if(page.type==="cat") return base+"/"+page.id+"/";
  if(page.type==="tool") return base+"/tools/"+page.id+"/";
  return "/"+page.id+"/";
}

function currentPage(){
  var parts = viewParts();
  if(parts[0]==="tool" && parts[1] && TOOLMAP[parts[1]]) return {type:"tool", id:parts[1]};
  if(parts[0]==="cat" && parts[1] && CATS[parts[1]]) return {type:"cat", id:parts[1]};
  if(parts[0]==="tools" || parts[0]==="languages" || parts[0]==="how" || parts[0]==="favorites" || parts[0]==="recent") return {type:"page", id:parts[0]};
  return {type:"home"};
}

function allPages(){
  var pages = [{type:"home"}];
  CAT_ORDER.forEach(function(k){ pages.push({type:"cat", id:k}); });
  DIRECTORY.forEach(function(d){ pages.push({type:"tool", id:d[0]}); });
  return pages;
}

function allURLs(){
  var out = [], pages = allPages();
  LOCALES.forEach(function(l){
    pages.forEach(function(pg){ out.push([pagePath(l[0], pg), l[0]]); });
    if(l[0]==="en"){ out.push(["/contact/","en"]); out.push(["/privacy/","en"]); }
  });
  return out;
}

/* Total sitemap URLs: home + 12 categories + every tool slug (371 real tools
   + 184 aliases, which keep their URLs) in 22 locales, + contact & privacy. */
function totalURLCount(){
  return (1 + CAT_ORDER.length + DIRECTORY.length) * LOCALES.length + 2;
}


/* ---------- SEO: title, meta, hreflang, JSON-LD ---------- */
function updateSEO(){
  var page = currentPage(), loc = LANGSET[curLang];
  var title, desc;
  if(page.type==="tool"){
    var t = TOOLMAP[page.id];
    title = locName(t) + " — Toolnest";
    desc = t.desc + " " + L("freeLine") + ".";
  } else if(page.type==="cat"){
    title = locCat(page.id) + " — Toolnest · " + REAL_TOOL_COUNT + " " + L("toolsWord");
    desc = CATS[page.id].desc + " " + DIRECTORY.filter(function(d){ return d[1].indexOf(page.id)>-1 && !(TOOLMAP[d[0]] && TOOLMAP[d[0]].aliasOf); }).length + " " + L("catTools");
  } else if(page.type==="page"){
    title = page.id.charAt(0).toUpperCase() + page.id.slice(1) + " — Toolnest";
    desc = L("lede").replace(/<[^>]+>/g,"").slice(0,300);
  } else {
    title = "Toolnest — " + REAL_TOOL_COUNT + " " + L("toolsWord") + " · " + loc[2] + " · " + totalURLCount().toLocaleString("en-US") + " URLs";
    desc = L("lede").replace(/<[^>]+>/g,"").slice(0,300);
  }
  document.title = title;
  var md = document.querySelector('meta[name="description"]');
  if(md) md.setAttribute("content", desc);
  $all("link[data-hl], link[data-canon]").forEach(function(n){ n.remove(); });
  var head = document.head;
  LOCALES.forEach(function(l){
    var a = document.createElement("link");
    a.rel = "alternate"; a.setAttribute("hreflang", l[0]); a.setAttribute("data-hl","1");
    a.href = SEO_BASE + pagePath(l[0], page); head.appendChild(a);
  });
  var xd = document.createElement("link");
  xd.rel = "alternate"; xd.setAttribute("hreflang","x-default"); xd.setAttribute("data-hl","1");
  xd.href = SEO_BASE + pagePath("en", page); head.appendChild(xd);
  var cn = document.createElement("link");
  cn.rel = "canonical"; cn.setAttribute("data-canon","1");
  cn.href = SEO_BASE + pagePath(curLang, page); head.appendChild(cn);
  var old = $("#ldjson"); if(old) old.remove();
  var ld = document.createElement("script");
  ld.type = "application/ld+json"; ld.id = "ldjson";
  var obj;
  if(page.type==="tool"){
    var tt = TOOLMAP[page.id];
    obj = {"@context":"https://schema.org","@type":"WebApplication","name":locName(tt),"url":SEO_BASE+pagePath(curLang,page),"applicationCategory":locCat(tt.cat),"operatingSystem":"Any","inLanguage":curLang,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}};
  } else if(page.type==="cat"){
    obj = {"@context":"https://schema.org","@type":"ItemList","name":locCat(page.id),"url":SEO_BASE+pagePath(curLang,page),"inLanguage":curLang,"numberOfItems":DIRECTORY.filter(function(d){ return d[1].indexOf(page.id)>-1 && !(TOOLMAP[d[0]] && TOOLMAP[d[0]].aliasOf); }).length};
  } else {
    obj = {"@context":"https://schema.org","@type":"WebSite","name":"Toolnest","url":SEO_BASE+pagePath(curLang,page),"inLanguage":curLang,"description":desc};
  }
  ld.textContent = JSON.stringify(obj);
  head.appendChild(ld);
}


/* ---------- category view ---------- */
function openCat(key){
  if(!CATS[key]){ location.hash = homeHash(); return; }
  currentCat = key; currentTool = null;
  $("#homeView").hidden = true; $("#toolView").hidden = true; $("#catView").hidden = false;
  ["#toolsView","#collectionView","#moreView","#howView"].forEach(function(s){ var n=$(s); if(n) n.hidden=true; });
  $("#catCrumb").textContent = locCat(key);
  var icon = $("#catIcon"); icon.style.background = CATS[key].tint;
  var tools = DIRECTORY.filter(function(d){ return d[1].indexOf(key)>-1; }).map(function(d){ return TOOLMAP[d[0]]; }).filter(function(t){ return t && !t.aliasOf; });
  icon.innerHTML = tools.length && ICONS[tools[0].icon] ? ICONS[tools[0].icon] : "";
  $("#catName").textContent = locCat(key);
  $("#catDesc").textContent = CATS[key].desc + " " + tools.length + " " + L("catTools");
  $("#catBack").textContent = L("back");
  var wrap = $("#catCards"); wrap.innerHTML = "";
  tools.forEach(function(t){ wrap.appendChild(toolCard(t)); });
  window.scrollTo(0,0);
}


/* ---------- re-renderers (locale-aware) ---------- */
var CAT_ICONS = {images:"image",pdf:"pdf",data:"table",developer:"braces",text:"type",design:"palette",files:"zip",utilities:"sliders",business:"diff",social:"swap",security:"key",media:"convert"};

function renderBento10(){
  var bento = $("#bento"); if(!bento) return; bento.innerHTML = "";
  CAT_ORDER.forEach(function(key){
    var card = el("button","cat-card"); card.type = "button";
    card.setAttribute("aria-label", locCat(key)+" — "+CAT_LISTINGS[key]+" "+L("toolsWord"));
    card.innerHTML = '<span class="cat-ic" aria-hidden="true">'+(ICONS[CAT_ICONS[key]]||"")+'</span><span class="cc-text"><h3>'+esc(locCat(key))+'</h3><span class="cc-count">'+CAT_LISTINGS[key]+' '+esc(L("toolsWord"))+'</span></span>';
    card.addEventListener("click", function(){ location.hash = catHash(key); });
    bento.appendChild(card);
  });
}

function renderRoad10(){
  var road = $("#road"); if(!road) return; road.innerHTML = "";
  PHASES.forEach(function(p){
    var row = el("div","road-row"+(p.now?" now":""));
    row.innerHTML = '<span class="ph">'+esc(p.n)+'</span><span><h3>'+esc(p.t)+'</h3><p>'+esc(p.d)+'</p></span>'+
      (p.now ? '<span class="chip live"><span class="dot"></span>'+esc(L("hereChip"))+'</span>' : p.done ? '<span class="chip">'+esc(L("builtChip"))+'</span>' : '<span class="chip">'+esc(p.c)+'</span>');
    road.appendChild(row);
  });
}

function rebuildDirCat(){
  var sel = $("#dirCat"); if(!sel) return;
  var val = sel.value;
  sel.innerHTML = "";
  var o0 = document.createElement("option"); o0.value = ""; o0.textContent = L("allCats"); sel.appendChild(o0);
  CAT_ORDER.forEach(function(key){ var o = document.createElement("option"); o.value = key; o.textContent = locCat(key)+" ("+CAT_LISTINGS[key]+")"; sel.appendChild(o); });
  sel.value = val;
}

function renderLangGrid(){
  var grid = $("#langGrid"); if(!grid) return; grid.innerHTML = "";
  LOCALES.forEach(function(l){
    var b = el("button","lang-card"+(l[0]===curLang?" on":"")); b.type = "button";
    b.innerHTML = "<b>"+esc(l[2])+"</b><span>"+esc(l[1])+" · "+esc(l[0].toUpperCase())+"</span>"+
      '<span class="lc-meta"><span class="chip">'+l[4]+' URLs</span>'+(l[3]==="rtl"?'<span class="chip">RTL</span>':"")+(l[0]===curLang?'<span class="chip live"><span class="dot"></span>'+esc(L("live"))+'</span>':"")+"</span>";
    b.addEventListener("click", function(){ location.hash = viewHashFor(l[0]); });
    grid.appendChild(b);
  });
}


/* ---------- apply a language to all chrome ---------- */
function setText(id, txt){ var n = $(id); if(n) n.textContent = txt; }

function applyLocale(){
  var loc = LANGSET[curLang];
  document.documentElement.lang = curLang;
  document.documentElement.dir = loc[3];
  setText("#brandSub", L("brandSub")); setText("#navLive", L("navLive")); setText("#navCats", L("navCats"));
  setText("#navAll", L("navAll")); setText("#navLang", L("navLang")); setText("#navRoad", L("navRoad"));
  setText("#sbLabel", L("searchLabel"));
  var h1 = $("#heroH1"); if(h1) h1.innerHTML = L("heroH1");
  var lede = $("#heroLede"); if(lede) lede.innerHTML = L("lede");
  var hs = $("#heroSearch"); if(hs) hs.placeholder = L("searchPh");
  setText("#heroGo", L("go")); setText("#quickLabel", L("popular"));
  setText("#dzT", L("dzT")); setText("#dzD", L("dzD")); setText("#dzBrowse", L("dzB"));
  setText("#stTools", L("stTools")); setText("#stUrls", L("stUrls")); setText("#stLangs", L("stLangs")); setText("#stZero", L("stZero"));
  setText("#liveT", L("liveT")); setText("#liveD", L("liveD"));
  setText("#fAll", L("fAll")); setText("#fFav", L("fFav")); setText("#fRecent", L("fRecent"));
  setText("#catsT", L("catsT")); setText("#catsD", L("catsD"));
  setText("#dirT", L("dirT")); setText("#dirD", L("dirD"));
  var ds = $("#dirSearch"); if(ds) ds.placeholder = L("dirPh");
  setText("#roadT", L("roadT")); setText("#roadD", L("roadD"));
  setText("#langT", L("langT")); setText("#langD", L("langD"));
  setText("#smT", L("smT")); setText("#smD", L("smD"));
  setText("#backHome", L("back")); setText("#freeLine", L("freeLine")); setText("#relT", L("related"));
  var pi = $("#paletteInput"); if(pi) pi.placeholder = L("palPh");
  setText("#palFoot", "★ = " + L("liveNow") + " (" + REAL_TOOL_COUNT + " " + L("toolsWord") + " · 22)");
  setText("#dlSitemap", L("dlSitemap")); setText("#dlRobots", L("dlRobots")); setText("#cpHreflang", L("cpHreflang"));
  var sms = $("#smSearch"); if(sms) sms.placeholder = L("smPh");
  var sml = $("#smLang"); if(sml && sml.options.length) sml.options[0].textContent = L("allLangs");
  if(typeof syncLangPicker==="function") syncLangPicker();
  rebuildDirCat(); renderLiveCards(); renderDirectory(); renderBento10(); renderRoad10(); renderLangGrid(); renderSM();
  if(currentTool){
    var t = currentTool;
    $("#toolName").textContent = locName(t);
    $("#crumbCat").textContent = locCat(t.cat) + " · " + L("toolsWord");
    syncToolFav();
    $("#toolSteps").innerHTML =
      '<div class="step"><b>'+esc(L("step1t"))+'</b><p>Drop a file or type — everything is read locally, in this tab.</p></div>'+
      '<div class="step"><b>'+esc(L("step2t"))+'</b><p>Results update as you work. No upload wait, no “loading tool…” screen.</p></div>'+
      '<div class="step"><b>'+esc(L("step3t"))+'</b><p>Take the result with you. Nothing is kept on any server — there isn’t one.</p></div>';
    var rel = $("#relatedCards"); rel.innerHTML = "";
    TOOLS.filter(function(x){ return !x.aliasOf && x.slug!==t.slug && (x.cat===t.cat || (DIRMAP[t.slug]||[]).indexOf(x.cat)>-1); })
      .concat(TOOLS.filter(function(x){ return !x.aliasOf && x.slug!==t.slug; }))
      .filter(function(x,i,a){ return a.indexOf(x)===i; }).slice(0,4)
      .forEach(function(x){ rel.appendChild(toolCard(x)); });
  }
  if(currentCat && !$("#catView").hidden) openCat(currentCat);
}

function setLang(lang){ if(!LANGSET[lang]) lang = "en"; curLang = lang; applyLocale(); updateSEO(); }


/* ---------- sitemap explorer + downloads ---------- */
var smLimit = 80, SM_URLS = null;

function smResults(){
  var q = ($("#smSearch").value||"").trim().toLowerCase(), lg = $("#smLang").value;
  return SM_URLS.filter(function(u){ if(lg && u[1]!==lg) return false; if(q && u[0].toLowerCase().indexOf(q)===-1) return false; return true; });
}

function hashForPath(path){
  var seg = path.split("/").filter(Boolean), lang = "en";
  if(seg.length && LANGSET[seg[0]]){ lang = seg[0]; seg = seg.slice(1); }
  var pre = lang==="en" ? "" : lang+"/";
  if(seg[0]==="tools" && seg[1]) return "#/"+pre+"tool/"+seg[1];
  if(seg.length===1 && CATS[seg[0]]) return "#/"+pre+"cat/"+seg[0];
  if(!seg.length) return "#/"+pre;
  return null;
}

function renderSM(){
  var list = $("#smList"); if(!list || !SM_URLS) return;
  var res = smResults();
  $("#smCount").textContent = res.length.toLocaleString("en-US") + " / " + totalURLCount().toLocaleString("en-US") + " URLs";
  list.innerHTML = "";
  res.slice(0, smLimit).forEach(function(u){
    var row = el("div","sm-row");
    var h = hashForPath(u[0]);
    row.innerHTML = '<span class="sm-path">'+esc(u[0])+'</span><span class="chip">'+esc(LANGSET[u[1]][2])+'</span>';
    if(h){ var b = el("button","dr-open", L("openTool")); b.type = "button"; b.style.cssText = "border:1px solid var(--line2);background:var(--surface2);border-radius:999px;padding:5px 12px;font-weight:700;font-size:12.5px;min-height:34px;flex:none";
      b.addEventListener("click", function(){ location.hash = h; window.scrollTo(0,0); }); row.appendChild(b); }
    list.appendChild(row);
  });
  if(!res.length) list.appendChild(el("div","sm-row",'<span style="color:var(--ink2)">No URLs match that filter.</span>'));
  if(res.length > smLimit){
    var more = el("button","dir-more","Show more — "+(res.length-smLimit).toLocaleString("en-US")+" remaining");
    more.type = "button";
    more.addEventListener("click", function(){ smLimit += 200; renderSM(); });
    list.appendChild(more);
  }
}

function buildSitemap(){
  var pages = allPages(), out = ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  function emit(page, langs){
    langs.forEach(function(l){
      out.push("<url><loc>"+SEO_BASE+pagePath(l, page)+"</loc><lastmod>2026-12-06</lastmod>");
      langs.forEach(function(a){ out.push('<xhtml:link rel="alternate" hreflang="'+a+'" href="'+SEO_BASE+pagePath(a, page)+'"/>'); });
      out.push('<xhtml:link rel="alternate" hreflang="x-default" href="'+SEO_BASE+pagePath("en", page)+'"/></url>');
    });
  }
  var codes = LOCALES.map(function(l){ return l[0]; });
  pages.forEach(function(pg){ emit(pg, codes); });
  emit({type:"page", id:"contact"}, ["en"]);
  emit({type:"page", id:"privacy"}, ["en"]);
  out.push("</urlset>");
  return out.join("\n");
}

function hreflangTags(){
  var page = currentPage(), lines = [];
  LOCALES.forEach(function(l){ lines.push('<link rel="alternate" hreflang="'+l[0]+'" href="'+SEO_BASE+pagePath(l[0], page)+'" />'); });
  lines.push('<link rel="alternate" hreflang="x-default" href="'+SEO_BASE+pagePath("en", page)+'" />');
  return lines.join("\n");
}


/* ---------- separate pages ---------- */
function hideMainViews(){ ["#homeView","#toolView","#catView","#toolsView","#collectionView","#moreView","#howView"].forEach(function(s){ var n=$(s); if(n) n.hidden=true; }); }

function showTools(){ currentTool=null; currentCat=null; window.__acceptDropped=null; hideMainViews(); $("#toolsView").hidden=false; window.scrollTo(0,0); }

function showMore(){ currentTool=null; currentCat=null; window.__acceptDropped=null; hideMainViews(); $("#moreView").hidden=false; window.scrollTo(0,0); }

function showHow(){ currentTool=null; currentCat=null; window.__acceptDropped=null; hideMainViews(); $("#howView").hidden=false; window.scrollTo(0,0); }

function showCollection(mode){
  currentTool=null; currentCat=null; window.__acceptDropped=null; hideMainViews(); $("#collectionView").hidden=false;
  liveFilter = mode==="recent" ? "recent" : "fav";
  $("#collectionEyebrow").textContent = mode==="recent" ? "This session" : "Your tools";
  $("#collectionTitle").textContent = mode==="recent" ? "Recent." : "Favorites.";
  $("#collectionDesc").textContent = mode==="recent" ? "The tools you opened most recently, kept for this session." : "The tools you starred, kept for this session.";
  renderLiveCards();
  window.scrollTo(0,0);
}

function syncNav(page){
  var key = !page ? "discover" : page;
  if(key==="cat" || key==="tool") key = "discover";
  $all(".nav a").forEach(function(a){ a.classList.toggle("on", a.getAttribute("data-route")===key); });
}


/* ---------- wiring ---------- */
(function(){
  /* move the long sections off Discover into their own pages */
  var toolsSlot = $("#toolsSlot"), dirSec = $("#directory");
  if(toolsSlot && dirSec) toolsSlot.appendChild(dirSec);
  var moreSlot = $("#moreSlot");
  if(moreSlot){ var lgSec = $("#languages"); if(lgSec) moreSlot.appendChild(lgSec); var seoSec = $("#seo"); if(seoSec) moreSlot.appendChild(seoSec); }
  var roadSlot = $("#roadSlot"), roadSec = $("#roadmap");
  if(roadSlot && roadSec) roadSlot.appendChild(roadSec);
  $all("[data-route]").forEach(function(a){
    a.addEventListener("click", function(e){
      var r = a.getAttribute("data-route");
      var target = r==="discover" ? homeHash() : "#/" + langPrefix() + r;
      if((location.hash||"#/") !== target){ e.preventDefault(); location.hash = target; }
    });
  });
  SM_URLS = allURLs();
  var sml = $("#smLang");
  LOCALES.forEach(function(l){ var o = document.createElement("option"); o.value = l[0]; o.textContent = l[2]+" ("+l[0]+")"; sml.appendChild(o); });
  $("#smSearch").addEventListener("input", function(){ smLimit = 80; renderSM(); });
  sml.addEventListener("change", function(){ smLimit = 80; renderSM(); });
  $("#dlSitemap").addEventListener("click", function(){
    var n = totalURLCount().toLocaleString("en-US");
    toast("Building sitemap.xml — " + n + " URLs…");
    setTimeout(function(){ downloadText(buildSitemap(), "sitemap.xml", "application/xml;charset=utf-8"); toast("sitemap.xml downloaded — " + n + " URLs"); }, 30);
  });
  $("#dlRobots").addEventListener("click", function(){
    downloadText("User-agent: *\nAllow: /\n\nSitemap: "+SEO_BASE+"/sitemap.xml\n", "robots.txt", "text/plain;charset=utf-8");
    toast("robots.txt downloaded");
  });
  $("#cpHreflang").addEventListener("click", function(){ copyText(hreflangTags(), "hreflang tags copied — 22 languages + x-default"); });
  $("#catBack").addEventListener("click", function(){ location.hash = homeHash(); });
  $all("[data-open-tool]").forEach(function(card){
    function go(){ location.hash = toolHash(card.getAttribute("data-open-tool")); }
    card.addEventListener("click", go);
    card.addEventListener("keydown", function(e){ if(e.key==="Enter") go(); });
  });
  var brand = document.querySelector(".brand");
  if(brand) brand.addEventListener("click", function(e){ e.preventDefault(); location.hash = homeHash(); });
  applyLocale();
  route();
})();
