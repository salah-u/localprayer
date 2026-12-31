// Shared by islah.html, lam.html and tciw.html
const JUMAH_TAB = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT2ZqzQeUkgZVlRrRFcjEbL8446n3U_are-5OModAasbsBjtMIyUWNHUmfxXLIdE18Fwm51e4K5SA1y/pub?gid=974862201&single=true&output=csv";
// Label shown, then the spellings accepted in the sheet
const PRAYERS = [["Fajr","fajr"],["Dhuhr","dhuhr","duhr","zuhr"],["Asr","asr"],["Maghrib","maghrib","magrib","sunset"],["Isha","isha"]];

const main = document.querySelector("main"), page = document.body.dataset;
const $ = id => document.getElementById(id);
main.innerHTML = `<div class="sky"></div>
  <h1></h1><p id="date"></p><div id="jumah" hidden></div>
  <table><thead><tr><th>Prayer</th><th>Today</th><th>Tomorrow</th></tr></thead><tbody id="body"></tbody></table>
  <p id="status">Loading times…</p>
  <a class="home" href="./">‹ Back to Home</a>`;
main.querySelector("h1").textContent = page.name;
const inWindsor = opts => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Toronto",...opts}).format(new Date());

// Reads CSV, including cells that contain commas or line breaks
function parse(text){
  const rows = [[""]]; let quoted = false;
  for(let i=0;i<text.length;i++){
    const c = text[i], row = rows[rows.length-1];
    if(c === '"'){ if(quoted && text[i+1] === '"'){ row[row.length-1] += '"'; i++; } else quoted = !quoted; }
    else if(c === "," && !quoted) row.push("");
    else if(c === "\n" && !quoted) rows.push([""]);
    else if(c !== "\r") row[row.length-1] += c;
  }
  return rows.map(r => r.map(v => v.trim()).filter(Boolean));
}
const get = url => fetch(url,{cache:"no-store"}).then(r => { if(!r.ok) throw new Error(r.status); return r.text(); }).then(parse);
const key = v => String(v || "").toLowerCase().replace(/[^a-z]/g,"");
function minutes(t){
  const m = /(\d{1,2}):(\d{2}).*?([AP])/i.exec(t || "");
  return m ? (m[1]%12 + (m[3].toUpperCase()==="P" ? 12 : 0))*60 + +m[2] : -1;
}
function el(tag, text){ const e = document.createElement(tag); e.textContent = text; return e; }

function showJumah(times){
  times = times.flatMap(t => t.split("\n")).map(t => t.replace(/^.*-/,"").trim()).filter(Boolean);
  if(!times.length) return;
  $("jumah").replaceChildren(el("strong","Jumu’ah"), ...times.map(t => el("b", /[ap]m/i.test(t) ? t : t + " PM")));
  $("jumah").hidden = false;
}

async function load(){
  try{
    const rows = await get(page.csv);
    const find = names => rows.find(r => names.includes(key(r[0])));
    $("date").textContent = inWindsor({weekday:"long",month:"long",day:"numeric"});
    const found = PRAYERS.map(([label,...names]) => {
      // try the spellings in order, so Maghrib wins over Sunset
      const row = names.map(n => find([n])).find(Boolean);
      return row && [label, row[1], row[2]];
    }).filter(Boolean);
    const [h,m] = inWindsor({hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).split(":");
    let next = found.findIndex(p => minutes(p[1]) > h*60 + +m);
    if(next < 0) next = 0;
    $("body").replaceChildren(...found.map((p,i) => {
      const tr = document.createElement("tr");
      if(i === next) tr.className = "next";
      tr.append(el("th",p[0]), el("td",p[1] || "–"), el("td",p[2] || "–"));
      return tr;
    }));
    const day = new Intl.DateTimeFormat("en-US",{timeZone:"America/Toronto",month:"short",day:"numeric"}).format(new Date()).replace(" ","-");
    $("status").textContent = !found.length ? "No prayer times found." : rows.some(r => r.includes(day)) ? "" : "These times may be out of date. Please confirm with the masjid.";

    const own = find(["jumah","jummah","jumuah","jummuah"]);
    if(own) showJumah(own.slice(1));
    else if(page.jumah){
      const row = (await get(JUMAH_TAB).catch(() => [])).find(r => key(r[0]).includes(key(page.jumah)));
      if(row) showJumah(row.slice(1));
    }
  }catch(e){
    $("status").textContent = "Couldn’t load the times. Please refresh the page.";
  }
}
load();
setInterval(load, 300000);
