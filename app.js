const STORAGE_KEY = "rattles_shiloh_v3";
const SUPABASE_URL = "https://tembhygubmpmjfisicko.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_waGiOv5GwwzFcIzWpAm-9w_qUuClTqW";

const DEFAULT_MEMBERS = [
  "1. Chirchir",
  "2. Naomi",
  "3. Alvin",
  "4. Shaddy",
  "5. Makolo",
  "6. Abbie",
  "7. Peris",
  "8. Sandra",
  "9. Winnie",
  "10. Edwin",
  "11. Grace",
  "12. Mary Paul",
  "13. Mitchelle",
  "14. Dalvo",
  "15. Philgona",
  "16. James",
  "17. Shii"
];

function defaultMonth() {
  const now = new Date();
  if (now.getFullYear() === 2026 && now.getMonth() === 11) return "2027-01";
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.members)) return saved;
  } catch {}
  return {
    members: [...DEFAULT_MEMBERS],
    targetKes: 200,
    checkins: [],
    contributions: {}
  };
}

let state = loadState();
let selectedMonth = defaultMonth();

const saveState = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

function scorePractice(status) {
  if (status === "Excused") return { exp: 0, att: 0, punc: 0, early: 0 };
  if (status === "Absent") return { exp: 1, att: 0, punc: 0, early: 0 };
  if (status === "Late") return { exp: 1, att: 1, punc: 0, early: 0 };
  if (status === "On Time") return { exp: 1, att: 1, punc: 1, early: 0 };
  if (status === "Early") return { exp: 1, att: 1, punc: 1, early: 1 };
  return { exp: 0, att: 0, punc: 0, early: 0 };
}

function populateSelects() {
  for (const id of ["member-select", "contrib-member"]) {
    const sel = document.getElementById(id);
    const prev = sel.value;
    sel.innerHTML = state.members
      .map((m) => `<option value="${m}">${m}</option>`)
      .join("");
    if (state.members.includes(prev)) sel.value = prev;
  }
}

function loadFormForSelection() {
  const member = document.getElementById("member-select").value;
  const week = document.getElementById("week-select").value;
  const found = state.checkins.find(
    (c) => c.month === selectedMonth && c.week === week && c.member === member
  );

  document.querySelectorAll("#prayer-days input").forEach((cb) => {
    cb.checked = found ? found.prayerDays.includes(cb.value) : false;
  });
  document.getElementById("prayer-note").value = found?.prayerNote || "";
  document.getElementById("prac-mon").value = found?.prac?.Mon || "On Time";
  document.getElementById("prac-wed").value = found?.prac?.Wed || "On Time";
  document.getElementById("prac-sat").value = found?.prac?.Sat || "On Time";
  document.getElementById("bible-days").value = found?.bibleDays ?? 5;
  document.getElementById("bible-note").value = found?.bibleNote || "";
}

function renderLogs() {
  document.getElementById("month-label").textContent = selectedMonth;
  const list = document.getElementById("logs-list");
  const logs = state.checkins.filter((c) => c.month === selectedMonth);

  if (!logs.length) {
    list.innerHTML = `<p style="color:#666;font-size:0.88rem;">No check-ins logged for ${selectedMonth} yet.</p>`;
    return;
  }

  list.innerHTML = "";
  for (const log of logs) {
    const item = document.createElement("div");
    item.className = "log-item";
    item.innerHTML = `
      <div>
        <strong>${log.member} · ${log.week}</strong><br>
        <span style="color:#5e6778;">
          Prayers: ${log.prayerDays.length}/4 |
          Practice: Mon (${log.prac.Mon}), Wed (${log.prac.Wed}), Sat (${log.prac.Sat}) |
          Bible: ${log.bibleDays}/7d
        </span>
      </div>
    `;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.onclick = () => {
      state.checkins = state.checkins.filter((x) => x.id !== log.id);
      saveState();
      renderAll();
    };
    item.appendChild(del);
    list.appendChild(item);
  }
}

function renderContrib() {
  document.getElementById("target-display").textContent = state.targetKes;
  document.getElementById("contrib-amount").value = state.targetKes;
  const tbody = document.getElementById("contrib-tbody");
  tbody.innerHTML = "";

  for (const member of state.members) {
    const rec = state.contributions[`${selectedMonth}::${member}`] || {
      status: "Pending",
      amount: 0,
      ref: "—"
    };
    const cls = rec.status === "Paid" ? "good" : rec.status === "Partial" ? "warn" : "bad";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${member}</strong></td>
      <td><span class="badge ${cls}">${rec.status}</span></td>
      <td>KES ${Number(rec.amount).toLocaleString()}</td>
      <td>${rec.ref || "—"}</td>
    `;
    tbody.appendChild(tr);
  }
}

function renderBoard() {
  const tbody = document.getElementById("board-tbody");
  tbody.innerHTML = "";
  const monthLogs = state.checkins.filter((c) => c.month === selectedMonth);

  for (const member of state.members) {
    const logs = monthLogs.filter((c) => c.member === member);
    const contrib = state.contributions[`${selectedMonth}::${member}`]?.status || "Pending";
    const cCls = contrib === "Paid" ? "good" : contrib === "Partial" ? "warn" : "bad";

    if (!logs.length) {
      tbody.innerHTML += `
        <tr>
          <td><strong>${member}</strong></td>
          <td colspan="4" style="color:#666;">No weekly check-ins yet</td>
          <td><span class="badge ${cCls}">${contrib}</span></td>
        </tr>`;
      continue;
    }

    let pAtt = 0, pracExp = 0, pracAtt = 0, pracPunc = 0, pracEarly = 0, bible = 0;
    for (const l of logs) {
      pAtt += l.prayerDays.length;
      bible += Number(l.bibleDays) || 0;
      for (const d of ["Mon", "Wed", "Sat"]) {
        const s = scorePractice(l.prac[d]);
        pracExp += s.exp;
        pracAtt += s.att;
        pracPunc += s.punc;
        pracEarly += s.early;
      }
    }

    const pExp = logs.length * 4;
    const bExp = logs.length * 7;
    const pPct = Math.round((pAtt / pExp) * 100);
    const attPct = pracExp ? Math.round((pracAtt / pracExp) * 100) : 0;
    const puncPct = pracAtt ? Math.round((pracPunc / pracAtt) * 100) : 0;
    const bPct = Math.round((bible / bExp) * 100);

    tbody.innerHTML += `
      <tr>
        <td><strong>${member}</strong> (${logs.length}w)</td>
        <td>${pAtt}/${pExp} (${pPct}%)</td>
        <td>${pracAtt}/${pracExp} (${attPct}%)</td>
        <td>${pracPunc}/${pracAtt} (${puncPct}%) ${pracEarly ? `<span class="badge good">${pracEarly} Early</span>` : ""}</td>
        <td>${bible}/${bExp}d (${bPct}%)</td>
        <td><span class="badge ${cCls}">${contrib}</span></td>
      </tr>`;
  }
}

function renderMembersTab() {
  document.getElementById("setting-target").value = state.targetKes;
  const grid = document.getElementById("roster-grid");
  grid.innerHTML = state.members
    .map(
      (name, i) => `
      <div class="roster-row">
        <span>${i + 1}.</span>
        <input type="text" value="${name}" />
      </div>`
    )
    .join("");
}

function renderAll() {
  document.getElementById("month-select").value = selectedMonth;
  populateSelects();
  renderLogs();
  renderContrib();
  renderBoard();
  renderMembersTab();
}

// Events
document.getElementById("month-select").onchange = (e) => {
  if (e.target.value) {
    selectedMonth = e.target.value;
    loadFormForSelection();
    renderAll();
  }
};

document.querySelectorAll(".tab").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== `tab-${btn.dataset.tab}`));
    renderAll();
  };
});

document.getElementById("member-select").onchange = loadFormForSelection;
document.getElementById("week-select").onchange = loadFormForSelection;

document.getElementById("checkin-form").onsubmit = (e) => {
  e.preventDefault();
  const member = document.getElementById("member-select").value;
  const week = document.getElementById("week-select").value;
  const prayerDays = Array.from(document.querySelectorAll("#prayer-days input:checked")).map((c) => c.value);

  const entry = {
    id: `${selectedMonth}::${week}::${member}`,
    month: selectedMonth,
    week,
    member,
    prayerDays,
    prayerNote: document.getElementById("prayer-note").value.trim(),
    prac: {
      Mon: document.getElementById("prac-mon").value,
      Wed: document.getElementById("prac-wed").value,
      Sat: document.getElementById("prac-sat").value
    },
    bibleDays: Number(document.getElementById("bible-days").value) || 0,
    bibleNote: document.getElementById("bible-note").value.trim()
  };

  const idx = state.checkins.findIndex((c) => c.id === entry.id);
  if (idx >= 0) state.checkins[idx] = entry;
  else state.checkins.push(entry);

  saveState();
  renderAll();
  const msg = document.getElementById("checkin-msg");
  msg.textContent = `Saved ${member}'s ${week} check-in!`;
  setTimeout(() => (msg.textContent = ""), 3000);
};

document.getElementById("contrib-form").onsubmit = (e) => {
  e.preventDefault();
  const member = document.getElementById("contrib-member").value;
  state.contributions[`${selectedMonth}::${member}`] = {
    status: document.getElementById("contrib-status").value,
    amount: Number(document.getElementById("contrib-amount").value) || 0,
    ref: document.getElementById("contrib-ref").value.trim()
  };
  saveState();
  renderAll();
  const msg = document.getElementById("contrib-msg");
  msg.textContent = `Updated ${member}'s contribution!`;
  setTimeout(() => (msg.textContent = ""), 3000);
};

document.getElementById("save-members-btn").onclick = () => {
  const inputs = document.querySelectorAll("#roster-grid input");
  state.members = Array.from(inputs).map((inp, i) => inp.value.trim() || `Member ${String(i + 1).padStart(2, "0")}`);
  state.targetKes = Number(document.getElementById("setting-target").value) || 200;
  saveState();
  renderAll();
  const msg = document.getElementById("members-msg");
  msg.textContent = "Saved 17 members & target!";
setTimeout(() => (msg.textContent = ""), 3000);
};
renderAll();
loadFormForSelection();
