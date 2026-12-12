"use strict";
/* AI 互動小遊戲 — standalone rebuild.
Optional OpenAI-compatible API (user-supplied key, stored only in localStorage).
Without a key every game runs on built-in scripted logic. */

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

/* ---------- settings / AI ---------- */
const PRESETS = {
openrouter: { label: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "deepseek/deepseek-chat"},
deepinfra: { label: "DeepInfra", base: "https://api.deepinfra.com/v1/openai", model: "deepseek-ai/DeepSeek-V3"},
novita: { label: "Novita", base: "https://api.novita.ai/v3/openai", model: "deepseek/deepseek_v3"},
deepseek: { label: "DeepSeek 官方", base: "https://api.deepseek.com/v1", model: "deepseek-chat"},
custom: { label: "自訂 OpenAI 相容端點", base: "", model: ""},
};
const settings = JSON.parse(localStorage.getItem("ai-mini-games-settings") || "{}");
settings.preset = settings.preset || "openrouter";
settings.base = settings.base || PRESETS[settings.preset].base;
settings.model = settings.model || PRESETS[settings.preset].model;
settings.key = settings.key || "";
const saveSettings = () => localStorage.setItem("ai-mini-games-settings", JSON.stringify(settings));

async function aiChat(system, user) {
if (!settings.key ||!settings.base ||!settings.model) return null;
try {
const r = await fetch(settings.base.replace(/\/$/, "") + "/chat/completions", {
method: "POST",
headers: { "Content-Type": "application/json", Authorization: "Bearer " + settings.key},
body: JSON.stringify({ model: settings.model, messages: [{ role: "system", content: system}, { role: "user", content: user}]}),
});
if (!r.ok) return null;
const j = await r.json();
return j.choices?.[0]?.message?.content?.trim() || null;
} catch { return null;}
}

/* ---------- tabs ---------- */
const TABS = [["pet", "🐱 AI 寵物"], ["topic", "📰 話題機器人"], ["werewolf", "🐺 狼人殺"], ["undercover", "🕵️ 誰是臥底"], ["twenty", "❓ 20 問猜謎"], ["settings", "⚙️ API 設定"]];
let tab = "pet";
function renderTabs() {
$("#tabs").innerHTML = TABS.map(([id, label]) =>
`<button class="${tab === id? "active": "ghost"}" data-tab="${id}">${label}</button>`).join("");
document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { tab = b.dataset.tab; render();});
}
function render() {
renderTabs();
({ pet: renderPet, topic: renderTopic, werewolf: renderWerewolf, undercover: renderUndercover, twenty: renderTwenty, settings: renderSettings})[tab]();
}

/* ---------- pet ---------- */
const pet = JSON.parse(localStorage.getItem("ai-mini-games-pet") || "null") ||
{ name: "喵吉", mood: 70, hunger: 60, energy: 80, log: "喵～我是喵吉，今天也要一起玩喔！"};
const savePet = () => localStorage.setItem("ai-mini-games-pet", JSON.stringify(pet));
function renderPet() {
const face = pet.energy < 25? "😴": pet.mood > 75? "😸": pet.mood > 45? "🐱": "😿";
$("#app").innerHTML = `<div class="card">
<div class="big">${face}</div>
<h2 style="text-align:center">${esc(pet.name)}</h2>
${[["心情", pet.mood], ["飽足", pet.hunger], ["體力", pet.energy]].map(([k, v]) =>
`<div class="stat"><span>${k}</span><div class="bar"><div style="width:${v}%"></div></div><span>${v}</span></div>`).join("")}
<div class="row" style="margin:12px 0">
<button data-act="feed">🍗 餵食</button><button data-act="play">🧶 玩耍</button>
<button data-act="pet">🤲 摸摸</button><button data-act="sleep">🌙 睡覺</button>
<button class="ghost" id="rename">改名</button>
</div>
<div class="log" id="petlog">${esc(pet.log)}</div>
<div class="row" style="margin-top:10px"><input type="text" id="petinput" placeholder="跟${esc(pet.name)}聊天…" /><button id="petsend">送出</button></div>
</div>`;
const say = (t) => { pet.log += "\n" + t; savePet(); renderPet();};
const acts = {
feed: () => { pet.hunger = Math.min(100, pet.hunger + 25); pet.mood = Math.min(100, pet.mood + 5); say(`${pet.name}：好吃好吃，謝謝投餵喵！`);},
play: () => { pet.mood = Math.min(100, pet.mood + 15); pet.energy = Math.max(0, pet.energy - 15); pet.hunger = Math.max(0, pet.hunger - 10); say(`${pet.name}：毛線球！再來一次喵！`);},
pet: () => { pet.mood = Math.min(100, pet.mood + 10); say(`${pet.name}：呼嚕呼嚕…最喜歡摸摸了。`);},
sleep: () => { pet.energy = 100; say(`${pet.name}：睡飽了，精神滿滿喵！`);},
};
document.querySelectorAll("[data-act]").forEach((b) => b.onclick = acts[b.dataset.act]);
$("#rename").onclick = () => { const n = prompt("幫寵物取新名字", pet.name); if (n?.trim()) { pet.name = n.trim().slice(0, 20); savePet(); renderPet();}};
$("#petsend").onclick = async () => {
const v = $("#petinput").value.trim(); if (!v) return;
pet.log += `\n你：${v}`; savePet(); renderPet();
const reply = await aiChat(`你是一隻名叫${pet.name}的可愛貓咪寵物，用繁體中文、撒嬌簡短地回覆，偶爾加「喵」。`, v)
|| rand([`喵嗚，我聽到了！「${v}」聽起來很有趣。`, "呼嚕呼嚕，陪我玩嘛喵。", "喵？再多跟我說一點。"]);
say(`${pet.name}：${reply}`);
};
}

/* ---------- topic robot ---------- */
const TOPICS = [
["科技", "AI 代理人走進日常", "能自己開瀏覽器、填表、排程的 AI 助理成為熱門話題。"],
["時尚", "復古風回潮", "寬褲、老爹鞋與膠片感色調持續出現在街頭穿搭。"],
["熱門", "療癒系小旅行", "週末短程旅行與在地小店探訪成為社群熱門分享。"],
];
function renderTopic() {
$("#app").innerHTML = TOPICS.map(([cat, title, body], i) => `<div class="card">
<div class="muted">${cat}</div><h3>${title}</h3><p>${body}</p>
<div class="log" id="topiclog${i}"></div>
<div class="row" style="margin-top:10px"><input type="text" id="topicinput${i}" placeholder="聊聊這個話題…" /><button data-topic="${i}">送出</button></div>
</div>`).join("") + `<p class="muted">註：獨立版內建示範話題；設定 API 後可自由聊，話題內容請以即時新聞來源為準。</p>`;
document.querySelectorAll("[data-topic]").forEach((b) => b.onclick = async () => {
const i = +b.dataset.topic, v = $(`#topicinput${i}`).value.trim(); if (!v) return;
const log = $(`#topiclog${i}`); log.textContent += `你：${v}\n`;
const reply = await aiChat("你是話題聊天機器人，用繁體中文輕鬆聊指定話題，不編造新聞細節。", `話題：${TOPICS[i][1]}（${TOPICS[i][2]}）\n使用者：${v}`)
|| `關於「${TOPICS[i][1]}」，${TOPICS[i][2]} 你最有興趣的是哪一部分？`;
log.textContent += `機器人：${reply}\n`;
});
}

/* ---------- werewolf (simplified, scripted AI) ---------- */
let ww = null;
const WW_NAMES = ["你", "阿哲", "小葵", "大雄", "小穗", "老陳"];
function renderWerewolf() {
if (!ww) {
$("#app").innerHTML = `<div class="card"><h3>🐺 狼人殺（6 人簡化版）</h3>
<p>你 + 5 位 AI。角色：狼人×1、預言家×1、女巫×1、村民×3。夜晚行動、白天討論投票，淘汰狼人獲勝；狼人活到最後則狼人勝。</p>
<button id="wwstart">開始遊戲</button></div>`;
$("#wwstart").onclick = () => {
const roles = shuffle(["狼人", "預言家", "女巫", "村民", "村民", "村民"]);
ww = { players: WW_NAMES.map((name, i) => ({ name, role: roles[i], alive: true})), day: 1, log: "", phase: "night", saved: false, poisoned: false};
ww.log = `你的身分是。第 1 夜降臨…`;
renderWerewolf();
};
return;
}
const alive = ww.players.filter((p) => p.alive);
const over =!ww.players.some((p) => p.alive && p.role === "狼人")? "🎉 好人獲勝，狼人被淘汰了！"
: alive.length <= 2 && ww.players.some((p) => p.alive && p.role === "狼人")? "🐺 狼人獲勝！": null;
let controls = "";
if (over) controls = `<p><b>${over}</b></p><button id="wwagain">再來一局</button>`;
else if (ww.phase === "night") {
const me = ww.players[0];
if (!me.alive) controls = `<button id="wwauto">觀戰：推進一夜</button>`;
else if (me.role === "狼人") controls = `<p>選今晚的獵物：</p><div class="row">${alive.filter((p) => p.name!== "你").map((p) => `<button data-kill="${p.name}">${p.name}</button>`).join("")}</div>`;
else if (me.role === "預言家") controls = `<p>查驗一位玩家：</p><div class="row">${alive.filter((p) => p.name!== "你").map((p) => `<button data-check="${p.name}">${p.name}</button>`).join("")}</div>`;
else controls = `<button id="wwsleep">閉眼睡覺，天亮揭曉</button>`;
} else {
controls = `<p>白天討論後投票淘汰一位：</p><div class="row">${alive.filter((p) => p.name!== "你").map((p) => `<button data-vote="${p.name}">投 ${p.name}</button>`).join("")}</div>`;
}
$("#app").innerHTML = `<div class="card"><h3>🐺 狼人殺・第 ${ww.day} 天（${ww.phase === "night"? "夜晚": "白天"}）</h3>
<p>${ww.players.map((p) => `${p.alive? "🙂": "💀"} ${p.name}${p.name === "你"? `（${p.role}）`: ""}`).join("　")}</p>
<div class="log">${esc(ww.log)}</div><div style="margin-top:12px">${controls}</div></div>`;
const nightResolve = (victimName) => {
const victim = ww.players.find((p) => p.name === victimName);
// witch (AI) may save once
const witch = ww.players.find((p) => p.role === "女巫" && p.alive && p.name!== "你");
if (witch &&!ww.saved && Math.random() < 0.6) { ww.saved = true; ww.log += `\n天亮了，昨晚平安無事（女巫救了人）。`;}
else if (victim) { victim.alive = false; ww.log += `\n天亮了，${victim.name} 昨晚遇害，身分是。`;}
ww.phase = "day";
ww.log += "\n大家發言：" + ww.players.filter((p) => p.alive && p.name!== "你")
.map((p) => `${p.name}：「我覺得${rand(ww.players.filter((q) => q.alive && q.name!== p.name)).name} 有點可疑。」`).join(" ");
renderWerewolf();
};
const aiNightVictim = () => rand(ww.players.filter((p) => p.alive && p.role!== "狼人")).name;
document.querySelectorAll("[data-kill]").forEach((b) => b.onclick = () => nightResolve(b.dataset.kill));
document.querySelectorAll("[data-check]").forEach((b) => b.onclick = () => {
const p = ww.players.find((q) => q.name === b.dataset.check);
ww.log += `\n🔮 查驗結果：${p.name} 是${p.role === "狼人"? "狼人！": "好人。"}`;
nightResolve(aiNightVictim());
});
const sleepBtn = $("#wwsleep") || $("#wwauto");
if (sleepBtn) sleepBtn.onclick = () => nightResolve(aiNightVictim());
document.querySelectorAll("[data-vote]").forEach((b) => b.onclick = () => {
const votes = {};
ww.players.filter((p) => p.alive && p.name!== "你").forEach((p) => {
const t = rand(ww.players.filter((q) => q.alive && q.name!== p.name)).name;
votes[t] = (votes[t] || 0) + 1;
});
votes[b.dataset.vote] = (votes[b.dataset.vote] || 0) + 1;
const out = Object.entries(votes).sort((a, b2) => b2[1] - a[1])[0][0];
const p = ww.players.find((q) => q.name === out); p.alive = false;
ww.log += `\n🗳️ 投票結果：${out} 被淘汰，身分是。`;
ww.day++; ww.phase = "night"; ww.log += `\n第 ${ww.day} 夜降臨…`;
renderWerewolf();
});
const again = $("#wwagain"); if (again) again.onclick = () => { ww = null; renderWerewolf();};
}

/* ---------- undercover ---------- */
const UC_PAIRS = [["蘋果", "水梨"], ["火鍋", "麻辣燙"], ["捷運", "公車"], ["貓", "老虎"], ["珍珠奶茶", "鮮奶茶"], ["手機", "平板"], ["海邊", "湖邊"], ["吉他", "烏克麗麗"], ["醫生", "護理師"], ["冬天", "秋天"], ["飛機", "直升機"], ["蛋糕", "麵包"]];
let uc = null;
function renderUndercover() {
if (!uc) {
$("#app").innerHTML = `<div class="card"><h3>🕵️ 誰是臥底</h3><p>你 + 5 位 AI，其中 1 位臥底拿到相近但不同的詞。每輪描述自己的詞、投票淘汰，抓出臥底獲勝。</p><button id="ucstart">開始遊戲</button></div>`;
$("#ucstart").onclick = () => {
const [a, b] = rand(UC_PAIRS);
const under = Math.floor(Math.random() * 6);
uc = { players: WW_NAMES.map((name, i) => ({ name, word: i === under? b: a, under: i === under, alive: true})), round: 1, log: ""};
uc.log = `你的詞是。第 1 輪：先描述你的詞（不要直接說出詞）。`;
renderUndercover();
};
return;
}
const alive = uc.players.filter((p) => p.alive);
const underAlive = uc.players.some((p) => p.under && p.alive);
const over =!underAlive? "🎉 抓到臥底了，你們贏了！": alive.length <= 2? "🕵️ 臥底獲勝！": null;
$("#app").innerHTML = `<div class="card"><h3>🕵️ 誰是臥底・第 ${uc.round} 輪</h3>
<p>你的詞：<b>${esc(uc.players[0].word)}</b>　存活：${alive.map((p) => p.name).join("、")}</p>
<div class="log">${esc(uc.log)}</div>
${over? `<p><b>${over}</b> 臥底是 ${uc.players.find((p) => p.under).name}。</p><button id="ucagain">再來一局</button>`
: `<div class="row" style="margin-top:10px"><input type="text" id="ucdesc" placeholder="描述你的詞…" /><button id="ucsend">送出描述</button></div>
<div id="ucvote" class="row" style="margin-top:10px"></div>`}
</div>`;
const again = $("#ucagain"); if (again) again.onclick = () => { uc = null; renderUndercover();};
const send = $("#ucsend");
if (send) send.onclick = () => {
const v = $("#ucdesc").value.trim(); if (!v) return;
uc.log += `\n你：「${v}」`;
uc.players.filter((p) => p.alive && p.name!== "你").forEach((p) => {
uc.log += `\n${p.name}：「${rand(["圓圓的，蠻常見的。", "生活中常遇到，大家應該都懂。", "有點甜甜的感覺。", "出門常常會碰到。", "大小適中，不難想像。"])}」`;
});
renderUndercover();
$("#ucvote").innerHTML = `<span>投票淘汰：</span>` + uc.players.filter((p) => p.alive && p.name!== "你")
.map((p) => `<button data-ucvote="${p.name}">投 ${p.name}</button>`).join("");
document.querySelectorAll("[data-ucvote]").forEach((b) => b.onclick = () => {
const votes = { [b.dataset.ucvote]: 1};
uc.players.filter((p) => p.alive && p.name!== "你").forEach((p) => {
const t = rand(uc.players.filter((q) => q.alive && q.name!== p.name)).name;
votes[t] = (votes[t] || 0) + 1;
});
const out = Object.entries(votes).sort((a, b2) => b2[1] - a[1])[0][0];
const p = uc.players.find((q) => q.name === out); p.alive = false;
uc.log += `\n🗳️ ${out} 被淘汰${p.under? "，正是臥底！": "，不是臥底…"}`;
uc.round++; renderUndercover();
});
};
}

/* ---------- 20 questions ---------- */
const TWENTY = [
{ name: "蘋果", tags: ["水果", "食物", "紅", "圓", "植物", "甜"]},
{ name: "貓", tags: ["動物", "寵物", "毛", "四隻腳", "活"]},
{ name: "飛機", tags: ["交通", "飛", "金屬", "大", "載人"]},
{ name: "珍珠奶茶", tags: ["飲料", "甜", "台灣", "珍珠", "喝"]},
{ name: "手機", tags: ["電子", "螢幕", "通訊", "小", "金屬"]},
{ name: "大象", tags: ["動物", "大", "鼻子長", "四隻腳", "活"]},
{ name: "吉他", tags: ["樂器", "木頭", "弦", "音樂"]},
{ name: "太陽", tags: ["天體", "熱", "亮", "圓", "大"]},
];
let tq = null;
function renderTwenty() {
if (!tq) {
$("#app").innerHTML = `<div class="card"><h3>❓ 20 問猜謎</h3><p>AI 心裡想了一個東西，你有 20 次機會問是非題，隨時可以猜答案。</p><button id="tqstart">開始遊戲</button></div>`;
$("#tqstart").onclick = () => { tq = { secret: rand(TWENTY), left: 20, log: "我已經想好一個東西了，開始問吧！（例：是動物嗎？可以吃嗎？）"}; renderTwenty();};
return;
}
$("#app").innerHTML = `<div class="card"><h3>❓ 20 問猜謎（剩 ${tq.left} 問）</h3>
<div class="log">${esc(tq.log)}</div>
${tq.done? `<button id="tqagain" style="margin-top:10px">再來一局</button>`: `
<div class="row" style="margin-top:10px"><input type="text" id="tqq" placeholder="問是非題…" /><button id="tqask">提問</button></div>
<div class="row" style="margin-top:8px"><input type="text" id="tqg" placeholder="猜答案…" /><button class="secondary" id="tqguess">猜！</button></div>`}
</div>`;
const again = $("#tqagain"); if (again) again.onclick = () => { tq = null; renderTwenty();};
const ask = $("#tqask");
if (ask) ask.onclick = async () => {
const v = $("#tqq").value.trim(); if (!v) return;
tq.left--;
let ans = null;
const ai = await aiChat(`你在玩20問猜謎，祕密答案是「${tq.secret.name}」。只能回答「是」或「不是」，可以加一句簡短提示但不能洩漏答案。`, v);
if (ai) ans = ai;
else ans = tq.secret.tags.some((t) => v.includes(t))? "是！": "不是。";
tq.log += `\n你問：${v}\nAI：${ans}`;
if (tq.left <= 0) { tq.done = true; tq.log += `\n⏰ 問完了！答案是。`;}
renderTwenty();
};
const guess = $("#tqguess");
if (guess) guess.onclick = () => {
const v = $("#tqg").value.trim(); if (!v) return;
if (v === tq.secret.name) { tq.done = true; tq.log += `\n🎉 猜對了！就是，還剩 ${tq.left} 問。`;}
else { tq.left--; tq.log += `\n你猜「${v}」…不對喔（剩 ${tq.left} 問）。`; if (tq.left <= 0) { tq.done = true; tq.log += `\n⏰ 答案是。`;}}
renderTwenty();
};
}

/* ---------- settings ---------- */
function renderSettings() {
$("#app").innerHTML = `<div class="card"><h3>⚙️ API 設定（OpenAI 相容）</h3>
<p class="muted">自備 API key（例如 OpenRouter）。key 只存在你的瀏覽器 localStorage，不會上傳到任何其他地方。留空則使用內建腳本模式。</p>
<div class="row"><label>供應商</label><select id="preset">${Object.entries(PRESETS).map(([k, v]) =>
`<option value="${k}" ${settings.preset === k? "selected": ""}>${v.label}</option>`).join("")}</select></div>
<div class="row" style="margin-top:8px"><label>Base URL</label><input type="text" id="base" value="${esc(settings.base)}" /></div>
<div class="row" style="margin-top:8px"><label>模型</label><input type="text" id="model" value="${esc(settings.model)}" /></div>
<div class="row" style="margin-top:8px"><label>API key</label><input type="password" id="key" value="${esc(settings.key)}" placeholder="sk-…" style="flex:1" /></div>
<div class="row" style="margin-top:12px"><button id="save">儲存</button><button class="secondary" id="test">測試連線</button><span id="testresult"></span></div>
</div>`;
$("#preset").onchange = (e) => {
settings.preset = e.target.value;
if (settings.preset!== "custom") { settings.base = PRESETS[settings.preset].base; settings.model = PRESETS[settings.preset].model;}
renderSettings();
};
const collect = () => { settings.base = $("#base").value.trim(); settings.model = $("#model").value.trim(); settings.key = $("#key").value.trim(); saveSettings();};
$("#save").onclick = () => { collect(); $("#testresult").textContent = "✅ 已儲存";};
$("#test").onclick = async () => {
collect();
$("#testresult").textContent = "測試中…";
try {
const r = await fetch(settings.base.replace(/\/$/, "") + "/models", { headers: { Authorization: "Bearer " + settings.key}});
$("#testresult").textContent = r.ok? "✅ 連線成功": `❌ HTTP ${r.status}`;
} catch (e) { $("#testresult").textContent = "❌ 連線失敗（可能是 CORS 或網路問題）";}
};
}

render();
