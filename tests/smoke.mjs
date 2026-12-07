// One local smoke run over the running preview server: page families, menus,
// language toggle, anchor deep links, planner -> result -> itinerary -> download,
// legacy refusal and external link safety. Chromium via CDP (same headless shell
// Playwright uses). Usage: node tests/smoke.mjs [port]
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME =
  process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
const APP_PORT = Number(process.argv[2] || process.env.PORT || 3000);
const BASE = `http://127.0.0.1:${APP_PORT}`;
const CDP_PORT = 9950 + Math.floor(Math.random() * 40);

const results = [];
const rec = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " :: " + detail : ""}`);
};

const chrome = spawn(
  CHROME,
  ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${CDP_PORT}`, "about:blank"],
  { stdio: "ignore" },
);

async function json(p) {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}${p}`);
      return await r.json();
    } catch {
      await sleep(200);
    }
  }
  throw new Error("cdp endpoint unreachable");
}

let ws, sid, id = 0;
const pend = new Map();
let pageErrors = [];

const send = (method, params = {}, sessionId) => {
  const mid = ++id;
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sessionId ?? sid }));
  return new Promise((r) => pend.set(mid, r));
};

const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  const d = r.result;
  if (d?.exceptionDetails) return "ERR:" + (d.exceptionDetails.exception?.description || "").slice(0, 300);
  return d?.result?.value;
};

async function waitFor(expr, ms = 12000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await ev(expr);
    if (v === true) return true;
    await sleep(120);
  }
  return false;
}

async function viewport(width, height, mobile) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
}

async function goto(path, { width = 1280, height = 900, mobile = false } = {}) {
  pageErrors = [];
  await viewport(width, height, mobile);
  await send("Page.navigate", { url: BASE + path });
  await waitFor(`document.readyState === 'complete' && !!document.querySelector('main, .console-home, body > div')`);
  await sleep(350);
}

const text = () => ev(`document.body.innerText`);
const overflow = () =>
  ev(`Math.round(document.documentElement.scrollWidth - window.innerWidth)`);

const BANNED = [
  "one booking covers",
  "on one bill",
  "best route",
  "best time for",
  "no permit needed",
  "rooms held",
  "room(s) held",
  "cheapest",
  "fastest",
  "savings",
  "estimated price",
  "queen of the hills",
  "2,206 m",
  "vistara",
];

function bannedHits(body) {
  const low = String(body).toLowerCase();
  return BANNED.filter((p) => low.includes(p));
}

async function settleAnchor(frag, ms = 4500) {
  const end = Date.now() + ms;
  let last = null;
  let stableFor = 0;
  while (Date.now() < end) {
    const t = await ev(
      `(()=>{const el=document.getElementById(${JSON.stringify(frag)}); if(!el) return null; const r=el.getBoundingClientRect(); return Math.round(r.top);})()`,
    );
    if (typeof t === "number" && Math.abs(t) < 240) {
      if (last === t) stableFor += 120;
      else stableFor = 0;
      if (stableFor >= 240) return t;
    }
    last = t;
    await sleep(120);
  }
  return last;
}

async function run() {
  const v = await json("/json/version");
  ws = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.onopen = r;
    ws.onerror = j;
  });
  let attached;
  const att = new Promise((r) => (attached = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    } else if (m.method === "Target.attachedToTarget") {
      sid = m.params.sessionId;
      attached(m.params.sessionId);
    } else if (m.method === "Runtime.exceptionThrown") {
      pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      pageErrors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
    }
  };
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  await send("Target.createTarget", { url: "about:blank" });
  await att;
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Runtime.runIfWaitingForDebugger");
  // Downloads from the planner go to a temp dir instead of blocking.
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: "/tmp/smoke-dl" }).catch(() => {});

  const extensionNoise = (m) =>
    /myki|jcpwm|data-gr-|lastpass|data-1p-|metamask|chrome-extension/.test(String(m));

  // ---------- 1. Home: discovery, tools, destinations ----------
  await goto("/", { width: 1280 });
  const tiles = await ev(`JSON.stringify([...document.querySelectorAll('.home-desk__row')].map(a=>a.getAttribute('href')))`);
  const tileHrefs = JSON.parse(tiles || "[]");
  const wanted = ["/flights", "/trains", "/hotels", "/buses", "/cars", "/flight-status", "/packages", "/documents"];
  rec(
    "home services tiles expose every travel tool",
    wanted.every((h) => tileHrefs.includes(h)),
    tileHrefs.join(","),
  );
  const destLinks = await ev(
    `document.querySelectorAll('a[href^="/india/"], a[href^="/world/"], a[href^="/destinations"], a[href="/india"], a[href="/world"]').length`,
  );
  rec("home offers destination browsing", typeof destLinks === "number" && destLinks >= 4, `links=${destLinks}`);
  const planCta = await ev(`document.querySelectorAll('a[href="/plan"], a[href^="/plan?"]').length`);
  rec("home has a plan action", planCta >= 1, `count=${planCta}`);
  const homeH1 = await ev(`(document.querySelector('h1')||{}).innerText || ''`);
  rec("home h1 renders", String(homeH1).trim().length > 0, String(homeH1).slice(0, 60));

  // ---------- 2. Page families at 390 and 1280 ----------
  const families = [
    "/",
    "/plan",
    "/destinations",
    "/destinations/agra",
    "/india",
    "/india/uttar-pradesh/agra",
    "/world",
    "/packages",
    "/insurance",
    "/guide",
    "/pilgrimages",
    "/travel-for",
    "/trains",
    "/flight-status",
    "/flights",
    "/hotels",
    "/buses",
    "/cars",
    "/documents",
    "/bike-ride",
    "/wonders",
    "/credits",
  ];
  for (const [w, h, mob] of [
    [390, 844, true],
    [1280, 900, false],
  ]) {
    const bad = [];
    for (const path of families) {
      await goto(path, { width: w, height: h, mobile: mob });
      const status = await ev(`document.title ? 1 : 0`);
      const h1 = await ev(`(document.querySelector('h1')||{}).innerText || ''`);
      const of = await overflow();
      const errs = pageErrors.filter((m) => !extensionNoise(m));
      if (!status || !String(h1).trim() || (typeof of === "number" && of > 1) || errs.length) {
        bad.push(`${path} h1="${String(h1).slice(0, 30)}" overflow=${of} errors=${errs.length ? errs[0].slice(0, 90) : 0}`);
      }
    }
    rec(`all ${families.length} page families render with h1, no overflow, no console errors @${w}`, bad.length === 0, bad.join(" | "));
  }

  // ---------- 3. Mobile menu (390): visible Pilgrimages ----------
  await goto("/", { width: 390, height: 844, mobile: true });
  const menuVisible = await ev(`(()=>{const b=document.querySelector('button.nav-toggle'); if(!b) return 'no-toggle'; b.click(); return 'ok';})()`);
  await sleep(400);
  const pilVisible = await ev(`(()=>{
    const links=[...document.querySelectorAll('a[href="/pilgrimages"]')].filter(a=>{const r=a.getBoundingClientRect();const cs=getComputedStyle(a);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none';});
    return links.length ? links[0].innerText.trim() : '';
  })()`);
  rec("mobile menu opens", menuVisible === "ok", String(menuVisible));
  rec("mobile menu shows a visible Pilgrimages link", String(pilVisible).length > 0, String(pilVisible));
  if (String(pilVisible).length > 0) {
    await ev(`(()=>{const a=[...document.querySelectorAll('a[href="/pilgrimages"]')].find(x=>x.getBoundingClientRect().width>0); a.click(); return 1;})()`);
    await waitFor(`location.pathname === '/pilgrimages'`, 8000);
    const h1 = await ev(`(document.querySelector('h1')||{}).innerText || ''`);
    rec("mobile menu link navigates to /pilgrimages", (await ev(`location.pathname`)) === "/pilgrimages", String(h1).slice(0, 60));
  }

  // ---------- 3b. Header nav exposes the same tools ----------
  await goto("/", { width: 1280, height: 900 });
  await ev(`(()=>{const b=document.querySelector('.nav-more__trigger'); if(b) b.click(); return 1;})()`);
  await sleep(400);
  const navTools = JSON.parse(
    (await ev(`JSON.stringify([...document.querySelectorAll('header a, .nav-more__panel a')]
      .filter(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.height>0;})
      .map(a=>a.getAttribute('href')))`)) || "[]",
  );
  rec(
    "desktop nav exposes destinations, trains and flight status",
    ["/destinations", "/trains", "/flight-status"].every((h) => navTools.includes(h)),
    navTools.filter((h) => h && h.startsWith("/")).join(",").slice(0, 160),
  );

  await goto("/", { width: 390, height: 844, mobile: true });
  await ev(`document.querySelector('button.nav-toggle').click(), 1`);
  await sleep(400);
  const mobileTools = JSON.parse(
    (await ev(`JSON.stringify([...document.querySelectorAll('a')]
      .filter(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.height>0;})
      .map(a=>a.getAttribute('href')))`)) || "[]",
  );
  rec(
    "mobile menu exposes destinations, trains and flight status",
    ["/destinations", "/trains", "/flight-status"].every((h) => mobileTools.includes(h)),
    mobileTools.filter((h) => h && h.startsWith("/")).join(",").slice(0, 160),
  );

  // ---------- 4. Desktop Hindi toggle (1280) ----------
  await goto("/", { width: 1280, height: 900 });
  const toggle = await ev(`(()=>{
    const b=[...document.querySelectorAll('button')].find(x=>/Switch to Hindi/i.test(x.getAttribute('aria-label')||x.innerText||''));
    if(!b) return 'missing';
    b.click(); return b.getAttribute('aria-label')||b.innerText;
  })()`);
  await sleep(600);
  const lang = await ev(`document.documentElement.lang`);
  const hiH1 = await ev(`(document.querySelector('h1')||{}).innerText || ''`);
  rec("Hindi toggle (accessible control) switches locale", toggle !== "missing" && lang === "hi", `${toggle} -> lang=${lang} h1=${String(hiH1).slice(0, 40)}`);
  const back = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Switch to English/i.test(x.getAttribute('aria-label')||x.innerText||'')); if(!b) return 'missing'; b.click(); return 'ok';})()`);
  await sleep(500);
  const lang2 = await ev(`document.documentElement.lang`);
  rec("can switch back to English", back === "ok" && lang2 === "en", `lang=${lang2}`);

  // ---------- 4b. Hindi pages render real copy, not raw i18n keys ----------
  for (const path of ["/", "/plan", "/insurance", "/pilgrimages"]) {
    await goto(path, { width: 1280, height: 900 });
    await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Switch to Hindi/i.test(x.getAttribute('aria-label')||'')); if(b) b.click(); return 1;})()`);
    await sleep(700);
    const leaked = JSON.parse(
      (await ev(`(()=>{const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
        let n;while((n=w.nextNode())){const s=n.nodeValue.trim(); if(/^(header|home|plan|insurance|footer|nav|svc|pilgrimage)\\.[a-zA-Z0-9.]+$/.test(s)) out.push(s);} 
        return JSON.stringify([...new Set(out)].slice(0,6));})()`)) || "[]",
    );
    rec(`Hindi ${path} has no untranslated i18n keys`, leaked.length === 0, leaked.join(","));
  }
  await goto("/", { width: 1280 });
  await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Switch to Hindi/i.test(x.getAttribute('aria-label')||'')); if(b) b.click(); return 1;})()`);
  await sleep(700);
  const hiTiles = JSON.parse(
    (await ev(`JSON.stringify([...document.querySelectorAll('.home-desk__row')].map(a=>a.innerText.split('\\n')[0]))`)) || "[]",
  );
  rec("home tool tiles are translated in Hindi", hiTiles.includes("ट्रेन") && hiTiles.includes("फ़्लाइट स्टेटस"), hiTiles.join(" | "));
  await goto("/", { width: 1280 });

  // ---------- 5. Insurance chips land on their own section ----------
  await goto("/", { width: 1280 });
  const chips = JSON.parse(
    (await ev(`JSON.stringify([...document.querySelectorAll('a[href^="/insurance#"]')].map(a=>a.getAttribute('href')))`)) || "[]",
  );
  rec("home exposes insurance chips", chips.length >= 3, chips.join(","));
  for (const href of chips) {
    await goto(href, { width: 1280, height: 900 });
    const frag = href.split("#")[1];
    const top = await settleAnchor(frag);
    const info = JSON.parse(
      (await ev(`(()=>{const el=document.getElementById(${JSON.stringify(frag)}); if(!el) return JSON.stringify({found:false});
        const r=el.getBoundingClientRect(); const head=el.querySelector('h2,h3,summary'); const cs=getComputedStyle(el);
        return JSON.stringify({found:true, h:Math.round(r.height), display:cs.display,
          label:((head&&head.innerText)||el.innerText||'').trim().slice(0,70)});})()`)) || "{}",
    );
    const landed = info.found && info.h > 0 && info.display !== "none" && typeof top === "number" && Math.abs(top) < 240;
    rec(`insurance chip ${href} lands on its section`, landed, `settledTop=${top} h=${info.h} label="${info.label}"`);
  }

  // ---------- 6. Pilgrimage cards land on the named pilgrimage ----------
  await goto("/", { width: 1280 });
  const pilLinks = JSON.parse(
    (await ev(`JSON.stringify([...document.querySelectorAll('a[href*="/pilgrimages#pilgrimage-"]')].map(a=>a.getAttribute('href')))`)) || "[]",
  );
  rec("home pilgrimage cards are deep links", pilLinks.length > 0, `${pilLinks.length} links`);
  for (const href of pilLinks) {
    const slug = href.split("#")[1];
    await goto(href, { width: 1280, height: 900 });
    const top = await settleAnchor(slug);
    const info = JSON.parse(
      (await ev(`(()=>{const el=document.getElementById(${JSON.stringify(slug)}); if(!el) return JSON.stringify({found:false});
        const r=el.getBoundingClientRect();
        return JSON.stringify({found:true, h:Math.round(r.height), id:el.id,
          label:(el.querySelector('h2,h3,h4')||{}).innerText||''});})()`)) || "{}",
    );
    const landed = info.found && info.h > 40 && typeof top === "number" && Math.abs(top) < 240;
    rec(`pilgrimage card ${href} lands on ${slug}`, landed, `settledTop=${top} h=${info.h} heading="${String(info.label).slice(0, 50)}"`);
  }

  // ---------- 7. External links: safe attributes ----------
  for (const path of ["/hotels", "/insurance", "/destinations/agra"]) {
    await goto(path, { width: 1280 });
    const bad = JSON.parse(
      (await ev(`(()=>{const bad=[];for(const a of document.querySelectorAll('a[href^="http"]')){const rel=a.getAttribute('rel')||'';const t=a.getAttribute('target');
        if(t!=='_blank'||!/noopener/.test(rel)||!/noreferrer/.test(rel)) bad.push(a.getAttribute('href').slice(0,50)+'|'+t+'|'+rel);}
        return JSON.stringify(bad.slice(0,5));})()`)) || "[]",
    );
    rec(`external links on ${path} are target=_blank + noopener noreferrer`, bad.length === 0, bad.join(" ; "));
  }

  // ---------- 8. Planner submit -> result -> itinerary -> download ----------
  await goto("/plan", { width: 1280, height: 1000 });
  const setup = await ev(`(()=>{
    const sel=document.querySelectorAll('.planner-form select');
    if(sel.length<2) return 'no-selects';
    const setSel=(el,v)=>{const s=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('change',{bubbles:true}));};
    const setIn=(el,v)=>{const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
    const originOpts=[...sel[0].options].filter(o=>o.value);
    setSel(sel[0], originOpts[0].value);
    const destOpts=[...sel[1].options].filter(o=>o.value);
    const agra=destOpts.find(o=>/agra/i.test(o.text))||destOpts[1]||destOpts[0];
    setSel(sel[1], agra.value);
    const nums=[...document.querySelectorAll('.planner-form input[type=number]')];
    setIn(nums[0],'3'); setIn(nums[1],'2'); setIn(nums[2],'1');
    const date=document.querySelector('.planner-form input[type=date]');
    if(date) setIn(date,'2027-02-10');
    return JSON.stringify({origin:sel[0].value,dest:agra.value,destText:agra.text});
  })()`);
  rec("planner form is filled from its own options", typeof setup === "string" && setup.startsWith("{"), String(setup).slice(0, 120));
  await ev(`document.querySelector('.planner-form button[type=submit]').click(), 1`);
  const gotResult = await waitFor(`!!document.querySelector('#plan-result')`, 20000);
  const resultBody = gotResult ? String(await text()) : "";
  rec("planner submit renders a result", gotResult && resultBody.length > 200, `len=${resultBody.length}`);
  const hits = bannedHits(resultBody);
  rec("plan result carries no synthetic supplier facts", hits.length === 0, hits.join(","));
  const planId = (resultBody.match(/plan_[a-z0-9]+/i) || [])[0] || "";
  rec("plan result exposes its plan id", !!planId, planId);

  const dlHref = await ev(`(()=>{const a=document.querySelector('#plan-result a[href*="/download"]'); return a?a.getAttribute('href'):'';})()`);
  rec("plan result offers the itinerary download", /^\/api\/itinerary\/plan_[a-z0-9]+\/download$/.test(String(dlHref)), String(dlHref));
  const itinHref = await ev(`(()=>{const a=document.querySelector('#plan-result a[href^="/itinerary/"]'); return a?a.getAttribute('href'):'';})()`);
  rec("plan result offers the full itinerary", /^\/itinerary\/plan_[a-z0-9]+$/.test(String(itinHref)), String(itinHref));

  if (itinHref) {
    const itStatus = (await fetch(BASE + itinHref)).status;
    rec("the itinerary link in the result resolves", itStatus === 200, `status=${itStatus}`);

    await goto(itinHref, { width: 1280, height: 1000 });
    const itBody = String(await text());
    const itHits = bannedHits(itBody);
    const notBooked = /Nothing is booked here/i.test(itBody);
    rec("itinerary page renders the plan", itBody.length > 400 && !/could not be found/i.test(itBody), `len=${itBody.length}`);
    rec("itinerary page carries no synthetic supplier facts", itHits.length === 0, itHits.join(","));
    rec("itinerary page states it is a plan only", notBooked);

    const dl = await fetch(BASE + dlHref);
    const dlText = await dl.text();
    const dlHits = bannedHits(dlText);
    rec("itinerary download returns 200", dl.status === 200, `status=${dl.status} type=${dl.headers.get("content-type")}`);
    rec("itinerary download carries no synthetic supplier facts", dlHits.length === 0, dlHits.join(","));
    rec("itinerary download states it is a plan only", /Nothing is booked here/i.test(dlText));

    const legacyPage = await fetch(`${BASE}/itinerary/plan_c8d66083`);
    const legacyDl = await fetch(`${BASE}/api/itinerary/plan_c8d66083/download`);
    rec("legacy plan page refuses to render", legacyPage.status === 404, `status=${legacyPage.status}`);
    rec("legacy plan download refuses", legacyDl.status === 404, `status=${legacyDl.status}`);
  }

  // ---------- 9. Footer / metadata promise ----------
  await goto("/", { width: 1280 });
  const footer = String(await ev(`document.body.innerText`));
  rec("no 'one bill' promise anywhere on home", !/on one bill/i.test(footer));

  // ---------- 10. Landmark trails: home → World → UAE → Dubai → Burj Khalifa ----------
  const backUntil = async (pred, tries = 5) => {
    for (let i = 0; i < tries; i++) {
      if (await ev(pred)) return await ev("location.pathname + location.hash");
      await ev(`history.back(), 1`);
      await sleep(900);
    }
    return await ev("location.pathname + location.hash");
  };

  const freshHome = async () => {
    // Start from a blank page so Back has a known, unpolluted history stack.
    await send("Page.navigate", { url: "about:blank" });
    await sleep(400);
    await goto("/", { width: 1280, height: 900 });
    await waitFor(`location.pathname === '/' && !!document.querySelector('.home-hero')`, 12000);
  };

  await freshHome();
  await ev(`document.querySelector('button[data-region="world"]')?.click(), 1`);
  // A click before hydration does nothing, so ask again until the world rail exists.
  for (let i = 0; i < 8 && !(await ev(`!!document.querySelector('a[href="/world/uae#city-dubai"]')`)); i++) {
    await ev(
      `(()=>{const b=document.querySelector('button[data-region="world"]'); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); return 1;})()`,
    );
    await sleep(600);
  }
  const dubaiHref = await ev(
    `(()=>{const a=document.querySelector('a[href="/world/uae#city-dubai"]'); return a?a.getAttribute('href'):'';})()`,
  );
  const worldState = await ev(
    `(()=>{const b=[...document.querySelectorAll('button[aria-pressed]')].map(x=>(x.textContent||'').trim()+':'+x.getAttribute('aria-pressed'));
      return JSON.stringify({buttons:b, worldLinks:document.querySelectorAll('a[href^="/world/"]').length,
        hero:!!document.querySelector('.home-hero'), path:location.pathname});})()`,
  );
  rec("home world rail links straight to the Dubai block", dubaiHref === "/world/uae#city-dubai", `${dubaiHref} | ${worldState}`);

  if (dubaiHref) {
    await ev(`(()=>{const a=document.querySelector('a[href="/world/uae#city-dubai"]'); a.click(); return 1;})()`);
    await waitFor(`location.pathname === '/world/uae'`, 12000);
    await sleep(400);
    const path = await ev(`location.pathname + location.hash`);
    const dubaiTop = await settleAnchor("city-dubai");
    rec("home → UAE page keeps the #city-dubai hash", path === "/world/uae#city-dubai", String(path));
    rec("Dubai block is at the top of the viewport, not the page top", typeof dubaiTop === "number" && Math.abs(dubaiTop) < 240, `top=${dubaiTop}`);

    const burj = await ev(
      `(()=>{const el=document.getElementById('world-dubai-burj-khalifa'); return el?el.innerText.slice(0,40):'no-id';})()`,
    );
    rec("Burj Khalifa place has the anchor the deep link uses", String(burj).includes("Burj Khalifa"), String(burj));
    await ev(`location.hash = '#world-dubai-burj-khalifa', 1`);
    const burjTop = await settleAnchor("world-dubai-burj-khalifa");
    rec("Burj Khalifa deep link lands on the place", typeof burjTop === "number" && Math.abs(burjTop) < 240, `top=${burjTop}`);

    const backPath = await backUntil(`location.pathname === '/'`);
    rec("browser Back returns from the Dubai block to home", backPath === "/", String(backPath));
  }

  // ---------- 11. Landmark trail: home → India → Agra → Taj Mahal ----------
  await freshHome();
  for (let i = 0; i < 8 && !(await ev(`!!document.querySelector('a[href="/india/uttar-pradesh/agra"]')`)); i++) {
    await ev(
      `(()=>{const b=document.querySelector('button[data-region="india"]'); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); return 1;})()`,
    );
    await sleep(600);
  }
  const agraHref = await ev(
    `(()=>{const a=document.querySelector('a[href="/india/uttar-pradesh/agra"]'); return a?a.getAttribute('href'):'';})()`,
  );
  rec("home India rail links to the Agra city page", agraHref === "/india/uttar-pradesh/agra", String(agraHref));
  if (agraHref) {
    await ev(`(()=>{document.querySelector('a[href="/india/uttar-pradesh/agra"]').click(); return 1;})()`);
    await waitFor(`location.pathname === '/india/uttar-pradesh/agra'`, 12000);
    await sleep(400);
    const taj = await ev(
      `(()=>{const el=document.getElementById('india-agra-taj-mahal'); return el?el.innerText.slice(0,40):'no-id';})()`,
    );
    rec("Taj Mahal place has its anchor on the Agra page", String(taj).includes("Taj Mahal"), String(taj));
    await ev(`location.hash = '#india-agra-taj-mahal', 1`);
    const tajTop = await settleAnchor("india-agra-taj-mahal");
    rec("Taj Mahal deep link lands on the place row", typeof tajTop === "number" && Math.abs(tajTop) < 240, `top=${tajTop}`);
    const agraBack = await backUntil(`location.pathname === '/'`);
    rec("browser Back returns from Agra to home", agraBack === "/", String(agraBack));
  }

  // ---------- 12. Attraction players at both widths ----------
  // YouTube is outside this workspace's network allowlist, so here the frame
  // cannot fetch the player. That is exactly the case the UI must not call
  // "playing": mounting a frame is not playback.
  for (const [w, h, mob] of [
    [390, 844, true],
    [1280, 900, false],
  ]) {
    await goto("/india/uttar-pradesh/agra", { width: w, height: h, mobile: mob });
    const poster = JSON.parse(
      (await ev(`(()=>{const b=document.querySelector('.attraction-video__play');
        if(!b) return JSON.stringify({found:false});
        const r=b.getBoundingClientRect(); const img=b.querySelector('img');
        return JSON.stringify({found:true,w:Math.round(r.width),h:Math.round(r.height),poster:!!(img&&img.naturalWidth>0),label:b.getAttribute('aria-label')||''});})()`)) || "{}",
    );
    rec(`Agra player poster renders with a real image @${w}`, poster.found && poster.h >= 44 && poster.poster, JSON.stringify(poster).slice(0, 140));

    await ev(`window.__ytMsgs = 0; window.addEventListener('message', (e) => { if (String(e.origin).includes('youtube')) window.__ytMsgs++; }); 1`);
    await ev(`document.querySelector('.attraction-video__play')?.click(), 1`);
    await sleep(1200);
    const frame = JSON.parse(
      (await ev(`(()=>{const f=document.querySelector('.attraction-video__iframe');
        return JSON.stringify({src:f?f.getAttribute('src'):'', state:document.querySelector('.attraction-video')?.getAttribute('data-player-state')||''});})()`)) || "{}",
    );
    rec(`player frame mounts on click @${w}`, /youtube-nocookie\.com\/embed\//.test(frame.src || ""), String(frame.src).slice(0, 90));
    rec(`embed asks the player to report back @${w}`, /enablejsapi=1/.test(frame.src || "") && /origin=/.test(frame.src || ""));
    const early = frame.state;
    let finalState = early;
    for (let i = 0; i < 24; i++) {
      await sleep(700);
      finalState = await ev(`document.querySelector('.attraction-video')?.getAttribute('data-player-state') || ''`);
      if (finalState === "silent" || finalState === "playing") break;
    }
    const ytMsgs = await ev(`window.__ytMsgs || 0`);
    rec(
      `mounted frame is not reported as playback @${w}`,
      finalState !== "playing" || ytMsgs > 0,
      `state=${early}→${finalState} youtubeMessages=${ytMsgs}`,
    );
    rec(
      `player ends in a stated state (ready, playing or silent) @${w}`,
      ["ready", "playing", "silent", "mounted", "mounting"].includes(String(finalState)),
      `final=${finalState} poster=${poster.poster ? "yes" : "no"}`,
    );
    const status = String(
      await ev(`document.querySelector('.attraction-video__status')?.innerText || ''`),
    );
    rec(`status line explains the player state @${w}`, status.trim().length > 0, status.slice(0, 110));
  }

  await goto("/world/uae", { width: 1280, height: 900 });
  const dubaiPoster = await ev(
    `(()=>{const f=document.querySelector('[data-video-id="enVn-8GKu6c"]'); if(!f) return 'no-video'; const img=f.querySelector('img'); return JSON.stringify({poster:!!(img&&img.naturalWidth>0),btn:!!f.querySelector('.attraction-video__play')});})()`,
  );
  rec("Dubai player uses the city photo as its poster", String(dubaiPoster).includes('"poster":true'), String(dubaiPoster));
  const ytReachable = await fetch("https://www.youtube-nocookie.com/embed/enVn-8GKu6c").then(
    () => true,
    () => false,
  );
  console.log(`INFO  youtube-nocookie.com reachable from this workspace: ${ytReachable}`);

  ws.close();
  chrome.kill();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log("FAILED:");
    for (const f of failed) console.log(` - ${f.name}${f.detail ? " :: " + f.detail : ""}`);
  }
  process.exit(failed.length ? 1 : 0);
}

run().catch((e) => {
  console.error("smoke crashed:", e);
  try {
    chrome.kill();
  } catch {}
  process.exit(2);
});
