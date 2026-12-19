"use strict";
// Recipes live in localStorage on this device. Export/Import makes a JSON backup.
// In the ingredient and step lists, a line starting with "#" is a section heading.

const KEY = "recipes.v1";
const view = document.getElementById("view");

const SEED = [{
  id: "kartoshka-tolchenka",
  title: "Варёная картошка и толчёнка",
  description: "Базовая варёная картошка, а из неё — нежное пюре-толчёнка без комков.",
  category: "Гарниры",
  servings: "4 порции",
  time: "35 минут",
  tags: ["картошка", "гарнир", "просто"],
  ingredients: [
    "# Варёная картошка",
    "Картофель — 1 кг (лучше рассыпчатых, крахмалистых сортов)",
    "Вода — столько, чтобы покрыть картошку на 1–2 см",
    "Соль — 1 ст. л. на 2 л воды",
    "Лавровый лист — 1 шт. (по желанию)",
    "# Для толчёнки",
    "Молоко — 150–200 мл",
    "Сливочное масло — 50–60 г",
    "Соль — по вкусу",
    "Укроп или зелёный лук — по желанию"
  ],
  steps: [
    "# Варим картошку",
    "Почистите картофель и промойте. Крупные клубни разрежьте пополам или на 3–4 части, чтобы все куски были примерно одного размера (4–5 см) — тогда они сварятся одновременно.",
    "Сложите в кастрюлю и залейте холодной водой так, чтобы она покрывала картошку на 1–2 см. Поставьте на сильный огонь.",
    "Когда вода закипит, посолите, добавьте лавровый лист и убавьте огонь до среднего. Варите под приоткрытой крышкой 15–20 минут (молодую — 10–15).",
    "Проверьте готовность ножом: он должен входить в картофелину легко, без сопротивления.",
    "Слейте воду (стакан отвара можно оставить — пригодится для пюре). Верните кастрюлю на выключенную, но ещё горячую плиту на 1–2 минуты, чтобы лишняя влага испарилась.",
    "Если нужна просто варёная картошка — добавьте кусочек масла, посыпьте укропом и подавайте.",
    "# Делаем толчёнку",
    "Пока картошка варится, нагрейте молоко с маслом почти до кипения (не кипятите).",
    "Разомните горячую картошку толкушкой до однородности. Не используйте блендер — пюре станет клейким.",
    "Вливайте горячее молоко с маслом частями, каждый раз хорошо вымешивая, пока пюре не станет нужной густоты. Если молока не хватает — добавьте немного отвара.",
    "Попробуйте и досолите. Подавайте сразу, по желанию с зеленью и кусочком масла сверху."
  ],
  notes: [
    "Холодное молоко делает пюре серым и комковатым — молоко всегда горячее.",
    "Картошку кладут в холодную воду, а не в кипяток: так она прогревается равномерно и не разваливается снаружи, оставаясь сырой внутри.",
    "Для более нежной толчёнки можно взмахнуть пюре венчиком в самом конце 20–30 секунд.",
    "Если варить заранее — держите пюре под крышкой, а перед подачей добавьте ложку горячего молока и перемешайте."
  ].join("\n"),
  created: Date.now(),
  updated: Date.now()
}];

// ---------- storage ----------
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fall through to seed */ }
  save(SEED);
  return structuredClone(SEED);
}
function save(list) { localStorage.setItem(KEY, JSON.stringify(list)); }
let recipes = load();
const byId = (id) => recipes.find((r) => r.id === id);

function makeId(title) {
  const base = (title || "recipe").toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40) || "recipe";
  let id = base, n = 2;
  while (byId(id)) id = `${base}-${n++}`;
  return id;
}

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHead = (line) => line.trim().startsWith("#");
const headText = (line) => line.trim().replace(/^#+\s*/, "");
const lines = (text) => String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}
function metaLine(r) {
  return [r.category, r.time && `⏱ ${r.time}`, r.servings && `🍽 ${r.servings}`].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join("");
}

// ---------- views ----------
let filter = { q: "", cat: "" };

function renderList() {
  document.title = "Мои рецепты";
  const cats = [...new Set(recipes.map((r) => r.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  view.innerHTML = `
    <input class="search" id="q" type="search" placeholder="Поиск по названию, ингредиентам, тегам…" value="${esc(filter.q)}" aria-label="Поиск">
    ${cats.length > 1 ? `<div class="chips" role="group" aria-label="Категории">
      <button class="chip" data-cat="" aria-pressed="${!filter.cat}">Все</button>
      ${cats.map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${filter.cat === c}">${esc(c)}</button>`).join("")}
    </div>` : ""}
    <div class="grid" id="grid"></div>
    <div class="footer-tools">
      <button class="btn" id="export">Сохранить копию (.json)</button>
      <button class="btn" id="import">Загрузить из файла</button>
    </div>
    <p class="note-small">Рецепты хранятся в этом браузере на этом устройстве.</p>`;
  const q = view.querySelector("#q");
  q.addEventListener("input", () => { filter.q = q.value; renderGrid(); });
  view.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => {
    filter.cat = b.dataset.cat;
    view.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === b));
    renderGrid();
  }));
  view.querySelector("#export").addEventListener("click", exportJSON);
  view.querySelector("#import").addEventListener("click", importJSON);
  renderGrid();
}

function renderGrid() {
  const grid = view.querySelector("#grid");
  const q = filter.q.trim().toLowerCase();
  const list = recipes
    .filter((r) => !filter.cat || r.category === filter.cat)
    .filter((r) => !q || [r.title, r.description, r.category, ...(r.tags || []), ...(r.ingredients || [])].join(" ").toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
  if (!recipes.length) { grid.innerHTML = `<div class="empty">Пока нет ни одного рецепта.<br><br><a class="btn primary" href="#/new">Добавить первый</a></div>`; return; }
  if (!list.length) { grid.innerHTML = `<div class="empty">Ничего не нашлось.</div>`; return; }
  grid.innerHTML = list.map((r) => `
    <a class="rc" href="#/r/${encodeURIComponent(r.id)}">
      <h2>${esc(r.title)}</h2>
      ${r.description ? `<p>${esc(r.description)}</p>` : ""}
      <div class="meta" style="margin-top:8px">${metaLine(r)}</div>
    </a>`).join("");
}

function renderRecipe(id) {
  const r = byId(id);
  if (!r) { location.hash = "#/"; return; }
  document.title = `${r.title} · Мои рецепты`;
  const ingHtml = (r.ingredients || []).map((l) => isHead(l)
    ? `<h3>${esc(headText(l))}</h3>`
    : `<li><input type="checkbox" tabindex="-1" aria-hidden="true"><span>${esc(l)}</span></li>`).join("");
  const stepHtml = (r.steps || []).map((l) => isHead(l) ? `<h3>${esc(headText(l))}</h3>` : `<li>${esc(l)}</li>`).join("");
  const notes = lines(r.notes);
  view.innerHTML = `
    <a class="back" href="#/">← Все рецепты</a>
    <div class="r-head">
      <h1>${esc(r.title)}</h1>
      ${r.description ? `<p class="desc">${esc(r.description)}</p>` : ""}
      <div class="meta">${metaLine(r)}</div>
      ${(r.tags || []).length ? `<div class="tags">${r.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
    </div>
    ${ingHtml ? `<section class="section"><h2>Ингредиенты</h2><p class="hint">Нажмите, чтобы отметить, что уже есть.</p><ul class="ing">${ingHtml}</ul></section>` : ""}
    ${stepHtml ? `<section class="section"><h2>Приготовление</h2><p class="hint">Нажмите на шаг, когда он сделан.</p><ol class="steps">${stepHtml}</ol></section>` : ""}
    ${notes.length ? `<section class="section"><h2>Советы</h2>${notes.length > 1
      ? `<ul class="notes-list">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`
      : `<p class="notes">${esc(r.notes)}</p>`}</section>` : ""}
    <div class="actions">
      <a class="btn" href="#/edit/${encodeURIComponent(r.id)}">Изменить</a>
      <button class="btn" id="share">Поделиться</button>
      <button class="btn ghost danger" id="del">Удалить</button>
    </div>`;
  view.querySelectorAll(".ing li").forEach((li) => li.addEventListener("click", () => {
    li.classList.toggle("done"); li.querySelector("input").checked = li.classList.contains("done");
  }));
  view.querySelectorAll(".steps li").forEach((li) => li.addEventListener("click", () => li.classList.toggle("done")));
  view.querySelector("#del").addEventListener("click", () => {
    if (!confirm(`Удалить рецепт «${r.title}»?`)) return;
    recipes = recipes.filter((x) => x.id !== r.id); save(recipes);
    location.hash = "#/"; toast("Рецепт удалён");
  });
  view.querySelector("#share").addEventListener("click", () => shareRecipe(r));
}

function recipeAsText(r) {
  const out = [r.title, ""];
  if (r.description) out.push(r.description, "");
  const meta = [r.time, r.servings].filter(Boolean).join(" · ");
  if (meta) out.push(meta, "");
  if ((r.ingredients || []).length) {
    out.push("ИНГРЕДИЕНТЫ");
    r.ingredients.forEach((l) => out.push(isHead(l) ? `\n${headText(l)}:` : `• ${l}`));
    out.push("");
  }
  if ((r.steps || []).length) {
    out.push("ПРИГОТОВЛЕНИЕ"); let n = 0;
    r.steps.forEach((l) => out.push(isHead(l) ? `\n${headText(l)}:` : `${++n}. ${l}`));
    out.push("");
  }
  if (r.notes) out.push("СОВЕТЫ", ...lines(r.notes).map((l) => `– ${l}`));
  return out.join("\n");
}
async function shareRecipe(r) {
  const text = recipeAsText(r);
  try {
    if (navigator.share) { await navigator.share({ title: r.title, text }); return; }
    await navigator.clipboard.writeText(text); toast("Рецепт скопирован");
  } catch (e) { if (e.name !== "AbortError") toast("Не удалось поделиться"); }
}

function renderForm(id) {
  const r = id ? byId(id) : null;
  if (id && !r) { location.hash = "#/"; return; }
  document.title = r ? "Изменить рецепт" : "Новый рецепт";
  const v = r || { title: "", description: "", category: "", servings: "", time: "", tags: [], ingredients: [], steps: [], notes: "" };
  const cats = [...new Set(recipes.map((x) => x.category).filter(Boolean))];
  view.innerHTML = `
    <a class="back" href="${r ? `#/r/${encodeURIComponent(r.id)}` : "#/"}">← Отмена</a>
    <form class="form" id="f" autocomplete="off">
      <h1>${r ? "Изменить рецепт" : "Новый рецепт"}</h1>
      <label class="field"><span>Название *</span><input name="title" required value="${esc(v.title)}" placeholder="Например: Блины на молоке"></label>
      <label class="field"><span>Короткое описание</span><input name="description" value="${esc(v.description)}"></label>
      <div class="row">
        <label class="field"><span>Категория</span><input name="category" list="cats" value="${esc(v.category)}" placeholder="Супы, Гарниры…">
          <datalist id="cats">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label>
        <label class="field"><span>Время</span><input name="time" value="${esc(v.time)}" placeholder="30 минут"></label>
        <label class="field"><span>Порции</span><input name="servings" value="${esc(v.servings)}" placeholder="4 порции"></label>
      </div>
      <label class="field"><span>Теги</span><input name="tags" value="${esc((v.tags || []).join(", "))}" placeholder="через запятую"></label>
      <label class="field"><span>Ингредиенты</span><textarea name="ingredients" rows="8" placeholder="Мука — 200 г&#10;Молоко — 500 мл">${esc((v.ingredients || []).join("\n"))}</textarea>
        <small>По одному на строку. Строка, начинающаяся с «#», — подзаголовок (например «# Для соуса»).</small></label>
      <label class="field"><span>Шаги приготовления</span><textarea name="steps" rows="10">${esc((v.steps || []).join("\n"))}</textarea>
        <small>Один шаг — одна строка. «#» в начале — подзаголовок.</small></label>
      <label class="field"><span>Советы и заметки</span><textarea name="notes" rows="4">${esc(v.notes)}</textarea></label>
      <div class="actions"><button class="btn primary" type="submit">Сохранить</button><a class="btn ghost" href="${r ? `#/r/${encodeURIComponent(r.id)}` : "#/"}">Отмена</a></div>
    </form>`;
  view.querySelector("#f").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const data = {
      title: d.title.trim(), description: d.description.trim(), category: d.category.trim(),
      time: d.time.trim(), servings: d.servings.trim(),
      tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean),
      ingredients: lines(d.ingredients), steps: lines(d.steps), notes: d.notes.trim(), updated: Date.now()
    };
    if (!data.title) return;
    let target;
    if (r) { Object.assign(r, data); target = r; }
    else { target = { id: makeId(data.title), created: Date.now(), ...data }; recipes.push(target); }
    save(recipes);
    location.hash = `#/r/${encodeURIComponent(target.id)}`;
    toast("Сохранено");
  });
  view.querySelector("[name=title]").focus();
}

// ---------- backup ----------
function exportJSON() {
  const blob = new Blob([JSON.stringify({ app: "recipes", version: 1, recipes }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `recipes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importJSON() {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "application/json,.json";
  inp.onchange = async () => {
    try {
      const data = JSON.parse(await inp.files[0].text());
      const incoming = Array.isArray(data) ? data : data.recipes;
      if (!Array.isArray(incoming)) throw new Error("bad file");
      let added = 0, updated = 0;
      for (const x of incoming) {
        if (!x || !x.title) continue;
        const cur = x.id && byId(x.id);
        if (cur) { Object.assign(cur, x); updated++; }
        else { recipes.push({ ...x, id: x.id || makeId(x.title) }); added++; }
      }
      save(recipes); renderList();
      toast(`Добавлено: ${added}, обновлено: ${updated}`);
    } catch (e) { toast("Это не файл с рецептами"); }
  };
  inp.click();
}

// ---------- router ----------
function route() {
  const h = decodeURIComponent(location.hash.slice(1) || "/");
  let m;
  if ((m = h.match(/^\/r\/(.+)$/))) renderRecipe(m[1]);
  else if (h === "/new") renderForm(null);
  else if ((m = h.match(/^\/edit\/(.+)$/))) renderForm(m[1]);
  else renderList();
  document.getElementById("add-btn").hidden = h === "/new" || h.startsWith("/edit/");
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
