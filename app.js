
// Simple SPA state + persistence + notifications
const S = {
  key(k){ return `vida_${k}`; },
  get(k, fallback){ try{ return JSON.parse(localStorage.getItem(this.key(k))) ?? fallback; }catch{ return fallback; } },
  set(k, v){ localStorage.setItem(this.key(k), JSON.stringify(v)); toast("Guardado"); },
};

// Toast feedback
let toastTimer=null;
function toast(msg){
  const t = document.querySelector(".toast");
  if(!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove("show"), 1600);
}

// SPA navigation
function show(page){
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hide"));
  document.getElementById(page).classList.remove("hide");
  document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
  document.querySelector(`.tab[data-target='${page}']`).classList.add("active");
  history.replaceState({}, "", `#${page}`);
}

window.addEventListener("load",()=>{
  // Route
  const hash = location.hash?.replace("#","") || "home";
  show(hash);
  // register SW
  if ("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js");
  }
  // Notifications permission hint
  const had = S.get("notif_hint", false);
  if(!had){
    setTimeout(()=>{
      S.set("notif_hint", true);
      // Passive hint only
    }, 1200);
  }
  // init forms
  initLessons();
  initBitacora();
  initTasks();
  initReminders();
});

document.querySelectorAll(".tab").forEach(el=>{
  el.addEventListener("click", (e)=>{
    e.preventDefault();
    show(el.dataset.target);
  });
});

/* ---------- LECCIONES ---------- */
function initLessons(){
  const weeks = [1,2,3,4];
  weeks.forEach(w=>{
    const ns = `lesson_${w}`;
    const data = S.get(ns, { testimonios:"", lugar:"", hora:"" });
    const t = document.getElementById(`testimonios_${w}`);
    const l = document.getElementById(`lugar_${w}`);
    const h = document.getElementById(`hora_${w}`);
    if(t) t.value = data.testimonios;
    if(l) l.value = data.lugar;
    if(h) h.value = data.hora;
    const btn = document.getElementById(`save_${w}`);
    if(btn){
      btn.addEventListener("click", ()=>{
        const payload = { testimonios: t.value, lugar: l.value, hora: h.value };
        S.set(ns, payload);
      });
    }
  });
}

/* ---------- BITÁCORA ---------- */
const BIT_ITEMS = [
  "Fomento amistad y oración mutua entre los miembros.",
  "Mantengo el enfoque en Aprender (fe, visión, unidad).",
  "Descubro y animo los dones de cada persona.",
  "Delego pequeñas tareas para involucrar a todos.",
  "Transmito que la misión pertenece al equipo, no solo a mí.",
  "Motivo a invitar nuevos amigos y celebro sus esfuerzos.",
  "Acompaño a mi grupo en los entrenamientos de la iglesia.",
  "Oro por crecimiento espiritual y relaciones sanas."
];

function initBitacora(){
  const wrap = document.getElementById("bitacora_checks");
  wrap.innerHTML = "";
  const weekKey = currentWeekKey();
  const store = S.get("bitacora", {});
  const week = store[weekKey] || BIT_ITEMS.map(()=>({done:false, note:""}));
  BIT_ITEMS.forEach((label, idx)=>{
    const row = document.createElement("div");
    row.className = "checkrow";
    row.innerHTML = `
      <input type="checkbox" id="b_${idx}" ${week[idx].done ? "checked":""}/>
      <label for="b_${idx}" class="flex-1" style="flex:1">${label}</label>
    `;
    wrap.appendChild(row);
    row.querySelector("input").addEventListener("change", (e)=>{
      week[idx].done = e.target.checked;
      store[weekKey] = week;
      S.set("bitacora", store);
    });
  });
  // notes
  document.getElementById("bit_note").value = (S.get("bit_notes", {})[weekKey] || "");
  document.getElementById("save_bit").addEventListener("click", ()=>{
    const notes = S.get("bit_notes", {});
    notes[weekKey] = document.getElementById("bit_note").value.trim();
    S.set("bit_notes", notes);
  });
  renderHistory();
}

function currentWeekKey(){
  const d = new Date();
  // ISO week
  const onejan = new Date(d.getFullYear(),0,1);
  const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay()+1)/7);
  return `${d.getFullYear()}-W${week}`;
}

function renderHistory(){
  const hist = document.getElementById("bit_hist");
  const store = S.get("bitacora", {});
  const notes = S.get("bit_notes", {});
  const keys = Object.keys(store).sort().reverse().slice(0,8);
  hist.innerHTML = keys.map(k=>{
    const arr = store[k];
    const pct = Math.round(100 * (arr.filter(x=>x.done).length / arr.length));
    const note = (notes[k]||"").replace(/</g,"&lt;");
    return `<div class="card"><div class="row" style="align-items:center">
      <div class="col"><strong>${k}</strong><div class="caption">${pct}% completado</div></div>
      <div class="col small">${note||"<em>Sin notas</em>"}</div>
    </div></div>`;
  }).join("") || `<div class="card small">Sin histórico aún.</div>`;
}

/* ---------- TAREAS ---------- */
const DEFAULT_TASKS = [
  "Llamar a los miembros del grupo",
  "Orar por ellos",
  "Asistir a la reunión con su líder",
  "Llenar el libro de formatos",
  "Entregar ofrendas",
  "Asistir al servicio de miércoles",
  "Asistir al servicio de domingo"
];

function initTasks(){
  let tasks = S.get("tasks", null);
  if(!tasks){
    tasks = DEFAULT_TASKS.map(t=>({title:t, done:false}));
    S.set("tasks", tasks);
  }
  renderTasks(tasks);
  document.getElementById("add_task_btn").addEventListener("click", ()=>{
    const v = document.getElementById("add_task").value.trim();
    if(!v) return;
    tasks.push({title:v, done:false});
    S.set("tasks", tasks);
    document.getElementById("add_task").value="";
    renderTasks(tasks);
  });
  document.getElementById("reset_week").addEventListener("click", ()=>{
    tasks.forEach(t=>t.done=false);
    S.set("tasks", tasks);
    renderTasks(tasks);
  });
}

function renderTasks(tasks){
  const wrap = document.getElementById("tasks_list");
  wrap.innerHTML = "";
  tasks.forEach((t, i)=>{
    const row = document.createElement("div");
    row.className = "checkrow";
    row.innerHTML = `
      <input type="checkbox" id="t_${i}" ${t.done?"checked":""}/>
      <label for="t_${i}" style="flex:1">${t.title}</label>
      <button class="btn ghost" data-r="${i}" title="Eliminar">✕</button>
    `;
    wrap.appendChild(row);
    row.querySelector("input").addEventListener("change", (e)=>{
      t.done = e.target.checked;
      S.set("tasks", tasks);
    });
    row.querySelector("button").addEventListener("click", ()=>{
      tasks.splice(i,1);
      S.set("tasks", tasks);
      renderTasks(tasks);
    });
  });
}

/* ---------- RECORDATORIOS ---------- */
// We simulate local alarms by checking every minute and firing notifications 60/10 minutes before.
function initReminders(){
  const form = document.getElementById("reminders_form");
  const cfg = S.get("reminders", {
    grupo: { weekday: "3", time: "19:00" },           // Wednesday-like default
    miercoles: { time: "19:00" },
    domingo: { time: "10:00" },
    pre: [60,10]  // minutes before
  });
  // bind
  document.getElementById("r_grupo_day").value = cfg.grupo.weekday;
  document.getElementById("r_grupo_time").value = cfg.grupo.time;
  document.getElementById("r_mie_time").value = cfg.miercoles.time;
  document.getElementById("r_dom_time").value = cfg.domingo.time;
  document.getElementById("r_pre").value = cfg.pre.join(",");

  document.getElementById("save_reminders").addEventListener("click", async ()=>{
    cfg.grupo.weekday = document.getElementById("r_grupo_day").value;
    cfg.grupo.time = document.getElementById("r_grupo_time").value;
    cfg.miercoles.time = document.getElementById("r_mie_time").value;
    cfg.domingo.time = document.getElementById("r_dom_time").value;
    cfg.pre = document.getElementById("r_pre").value.split(",").map(x=>parseInt(x.trim())).filter(x=>!isNaN(x));
    S.set("reminders", cfg);
    // request notifications
    if ("Notification" in window){
      const p = await Notification.requestPermission();
      if (p === "granted"){
        toast("Notificaciones activadas");
      } else {
        toast("Notificaciones no autorizadas");
      }
    }
  });

  // Every minute check
  setInterval(()=>checkReminders(), 60000);
  // run now
  checkReminders();
}

function checkReminders(){
  const cfg = S.get("reminders", null);
  if(!cfg) return;
  const now = new Date();
  const events = [
    // Grupo semanal (weekday 0=Domingo..6=Sabado)
    nextWeekly(now, parseInt(cfg.grupo.weekday), cfg.grupo.time, cfg.pre, "Reunión de Grupo"),
    // Miércoles (3)
    nextWeekly(now, 3, cfg.miercoles.time, cfg.pre, "Servicio de Miércoles"),
    // Domingo (0)
    nextWeekly(now, 0, cfg.domingo.time, cfg.pre, "Servicio de Domingo"),
  ].flat().filter(Boolean);
  // find events due (within the last minute)
  events.forEach(ev=>{
    const diffMin = (ev.when - now) / 60000;
    if (diffMin <= 0 && diffMin > -1) {
      fireNotification(ev.title, ev.body);
    }
  });
}

// Compute notifications at minutes before
function nextWeekly(now, weekday, timeStr, pres, title){
  // target time next occurrence
  const [hh,mm] = timeStr.split(":").map(Number);
  let next = new Date(now);
  next.setHours(hh, mm, 0, 0);
  // Move to target weekday
  const day = next.getDay(); // 0..6
  let delta = (weekday - day);
  if (delta < 0 || (delta===0 && next <= now)) delta += 7;
  next.setDate(next.getDate() + delta);

  return pres.map(mins=>{
    const fireAt = new Date(next.getTime() - mins*60000);
    return { when: fireAt, title, body: `Recordatorio (${mins} min antes)` };
  });
}

async function fireNotification(title, body){
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted"){
    return;
  }
  // Try Service Worker showNotification
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({type:"notify", title, body});
  } else {
    // Fallback
    new Notification(title, { body });
  }
}
