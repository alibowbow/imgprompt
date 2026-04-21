const DATA = window.PROMPT_ENCYCLOPEDIA_DATA;
const prompts = DATA.prompts;
const categories = DATA.categories;

const state = {
  query: "",
  category: "전체 카테고리",
  style: "전체",
  ratio: "전체",
  sort: "popular",
  special: null,
  visible: 24,
  selectedPrompt: null,
  bookmarks: new Set(JSON.parse(localStorage.getItem("imagePromptBookmarks") || "[]")),
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const els = {
  searchInput: $("#searchInput"),
  heroSearchInput: $("#heroSearchInput"),
  heroSearchButton: $("#heroSearchButton"),
  categoryNav: $("#categoryNav"),
  styleFilters: $("#styleFilters"),
  quickTopics: $("#quickTopics"),
  hotTopics: $("#hotTopics"),
  categoryGrid: $("#categoryGrid"),
  promptGrid: $("#promptGrid"),
  promptTable: $("#promptTable"),
  resultSummary: $("#resultSummary"),
  sortSelect: $("#sortSelect"),
  ratioSelect: $("#ratioSelect"),
  emptyState: $("#emptyState"),
  loadMore: $("#loadMore"),
  clearFilters: $("#clearFilters"),
  shuffleTopics: $("#shuffleTopics"),
  statPrompts: $("#statPrompts"),
  statCategories: $("#statCategories"),
  statStyles: $("#statStyles"),
  statBookmarks: $("#statBookmarks"),
  dailyTitle: $("#dailyTitle"),
  dailyPrompt: $("#dailyPrompt"),
  copyDaily: $("#copyDaily"),
  randomPrompt: $("#randomPrompt"),
  showBookmarks: $("#showBookmarks"),
  themeButton: $("#themeButton"),
  modal: $("#promptModal"),
  modalClose: $("#modalClose"),
  modalHero: $("#modalHero"),
  modalEmoji: $("#modalEmoji"),
  modalMeta: $("#modalMeta"),
  modalTitle: $("#modalTitle"),
  modalPrompt: $("#modalPrompt"),
  modalNegative: $("#modalNegative"),
  modalTags: $("#modalTags"),
  copyModalPrompt: $("#copyModalPrompt"),
  modalBookmark: $("#modalBookmark"),
  toast: $("#toast"),
};

const formatter = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });
const normal = (value) => String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

function countBy(list, key) {
  return list.reduce((acc, item) => {
    const value = item[key];
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function getStyles() {
  return ["전체", ...Array.from(new Set(prompts.map((prompt) => prompt.style))).sort((a, b) => a.localeCompare(b, "ko"))];
}

function getCategoryCount(category) {
  return prompts.filter((prompt) => prompt.category === category).length;
}

function formatPromptForCopy(prompt) {
  return `${prompt.prompt}\n\n비율: ${prompt.ratio}\n스타일: ${prompt.style}\n제외 요소: ${prompt.negative}`;
}

function saveBookmarks() {
  localStorage.setItem("imagePromptBookmarks", JSON.stringify([...state.bookmarks]));
}

function showToast(message = "복사했어요.") {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 1700);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    textArea.remove();
  }
  showToast("프롬프트를 복사했어요 ✨");
}

function setQuery(query) {
  state.query = query.trim();
  els.searchInput.value = state.query;
  els.heroSearchInput.value = state.query;
  state.visible = 24;
  render();
}

function setCategory(category) {
  state.category = category;
  state.special = null;
  state.visible = 24;
  render();
  document.querySelector("#promptTitle")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setSpecial(special) {
  state.special = special;
  state.category = "전체 카테고리";
  state.visible = 24;
  render();
  document.querySelector("#promptTitle")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function getFilteredPrompts() {
  let list = [...prompts];

  if (state.query) {
    const q = normal(state.query);
    list = list.filter((prompt) => {
      const haystack = normal([
        prompt.title,
        prompt.category,
        prompt.style,
        prompt.level,
        prompt.ratio,
        prompt.prompt,
        prompt.negative,
        prompt.tags.join(" "),
      ].join(" "));
      return haystack.includes(q);
    });
  }

  if (state.category !== "전체 카테고리") {
    list = list.filter((prompt) => prompt.category === state.category);
  }

  if (state.style !== "전체") {
    list = list.filter((prompt) => prompt.style === state.style);
  }

  if (state.ratio !== "전체") {
    list = list.filter((prompt) => prompt.ratio === state.ratio);
  }

  if (state.special === "featured") list = list.filter((prompt) => prompt.featured);
  if (state.special === "new") list = list.filter((prompt) => prompt.new);
  if (state.special === "bookmarks") list = list.filter((prompt) => state.bookmarks.has(prompt.id));
  if (state.special === "popular") list = list.filter((prompt) => prompt.score > 1300 || prompt.views > 12000);

  list.sort((a, b) => {
    if (state.sort === "new") return Number(b.id.split("-")[1]) - Number(a.id.split("-")[1]);
    if (state.sort === "likes") return b.likes - a.likes;
    if (state.sort === "az") return a.title.localeCompare(b.title, "ko");
    return b.score - a.score;
  });

  return list;
}

function renderStats() {
  const styles = new Set(prompts.map((prompt) => prompt.style));
  els.statPrompts.textContent = prompts.length.toLocaleString("ko-KR") + "+";
  els.statCategories.textContent = categories.length.toLocaleString("ko-KR") + "개";
  els.statStyles.textContent = styles.size.toLocaleString("ko-KR") + "종";
  els.statBookmarks.textContent = state.bookmarks.size.toLocaleString("ko-KR") + "개";
}

function renderSidebar() {
  els.categoryNav.innerHTML = categories.map((category) => `
    <button class="category-link ${state.category === category.name ? "active" : ""}" data-category="${escapeHtml(category.name)}" type="button">
      <span>${category.icon}</span>
      ${escapeHtml(category.name)}
      <small>${getCategoryCount(category.name).toLocaleString("ko-KR")}</small>
    </button>
  `).join("");

  const styleCounts = countBy(prompts, "style");
  els.styleFilters.innerHTML = getStyles().map((style) => `
    <button class="style-pill ${state.style === style ? "active" : ""}" data-style="${escapeHtml(style)}" data-count="${style === "전체" ? prompts.length : styleCounts[style] || 0}" type="button">${escapeHtml(style)}</button>
  `).join("");

  $$(".side-link").forEach((button) => {
    const category = button.dataset.category;
    const special = button.dataset.special;
    button.classList.toggle("active", category ? state.category === category && !state.special : state.special === special);
  });
}

function renderQuickTopics() {
  els.quickTopics.innerHTML = DATA.quickTopics.map((topic) => `
    <button class="quick-chip" data-topic="${escapeHtml(topic)}" type="button">${escapeHtml(topic)}</button>
  `).join("");
}

function getHotTopics() {
  const tagScores = new Map();
  prompts.forEach((prompt) => {
    prompt.tags.forEach((tag) => {
      tagScores.set(tag, (tagScores.get(tag) || 0) + prompt.likes + Math.round(prompt.views / 10));
    });
  });
  return [...tagScores.entries()]
    .filter(([tag]) => tag.length > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14);
}

function renderHotTopics(topics = getHotTopics()) {
  els.hotTopics.innerHTML = topics.map(([topic, score], index) => `
    <button class="topic-chip" data-topic="${escapeHtml(topic)}" type="button">
      ${escapeHtml(topic)} <span class="trend">+${formatter.format(Math.max(245, Math.round(score / 90)))}</span>
    </button>
  `).join("");
}

function renderCategoryGrid() {
  els.categoryGrid.innerHTML = categories.map((category) => {
    const count = getCategoryCount(category.name);
    return `
      <button class="category-card" data-category="${escapeHtml(category.name)}" type="button">
        <span class="category-thumb" data-accent="${category.accent}">${category.icon}</span>
        <span>
          <strong>${escapeHtml(category.name)}</strong>
          <p>${escapeHtml(category.desc)}</p>
          <small>${count.toLocaleString("ko-KR")} 프롬프트</small>
        </span>
      </button>
    `;
  }).join("");
}

function renderPromptCard(prompt) {
  const isSaved = state.bookmarks.has(prompt.id);
  return `
    <article class="prompt-card" data-prompt-id="${prompt.id}">
      <div class="badges">
        ${prompt.new ? `<span class="badge">NEW</span>` : ""}
        ${prompt.featured ? `<span class="badge">추천</span>` : ""}
      </div>
      <button class="bookmark-button ${isSaved ? "saved" : ""}" data-bookmark="${prompt.id}" type="button" aria-label="북마크">${isSaved ? "♥" : "♡"}</button>
      <button class="prompt-thumb" data-open="${prompt.id}" data-accent="${prompt.accent}" type="button" aria-label="${escapeHtml(prompt.title)} 자세히 보기">
        <span>${prompt.emoji}</span>
      </button>
      <div class="prompt-body">
        <h3>${escapeHtml(prompt.title)}</h3>
        <p>${escapeHtml(prompt.prompt)}</p>
        <div class="card-tags">
          ${prompt.tags.slice(0, 3).map((tag) => `<button class="tag" data-topic="${escapeHtml(tag)}" type="button">${escapeHtml(tag)}</button>`).join("")}
        </div>
        <div class="card-footer">
          <button data-copy="${prompt.id}" type="button">복사</button>
          <span class="card-stats"><span>♡ ${formatter.format(prompt.likes)}</span><span>👁 ${formatter.format(prompt.views)}</span></span>
        </div>
      </div>
    </article>
  `;
}

function renderPrompts() {
  const list = getFilteredPrompts();
  const visibleList = list.slice(0, state.visible);
  els.resultSummary.textContent = `${list.length.toLocaleString("ko-KR")}개의 프롬프트를 찾았어요${state.query ? ` · 검색어 “${state.query}”` : ""}.`;
  els.promptGrid.innerHTML = visibleList.map(renderPromptCard).join("");
  els.emptyState.hidden = list.length > 0;
  els.loadMore.hidden = state.visible >= list.length;

  els.promptTable.innerHTML = list.slice(0, 12).map((prompt) => `
    <tr>
      <td>
        <button class="table-title-button" data-open="${prompt.id}" type="button">${escapeHtml(prompt.title)}</button>
        <small>${escapeHtml(prompt.prompt)}</small>
      </td>
      <td>${escapeHtml(prompt.category)}</td>
      <td>${escapeHtml(prompt.style)}</td>
      <td>${escapeHtml(prompt.ratio)}</td>
      <td>♡ ${formatter.format(prompt.likes)} · 👁 ${formatter.format(prompt.views)}</td>
    </tr>
  `).join("");
}

function pickDailyPrompt() {
  const index = Math.floor((Date.now() / 86400000) % prompts.length);
  const prompt = prompts[index];
  els.dailyTitle.textContent = prompt.title;
  els.dailyPrompt.textContent = prompt.prompt;
  els.copyDaily.dataset.promptId = prompt.id;
}

function openPrompt(id) {
  const prompt = prompts.find((item) => item.id === id);
  if (!prompt) return;
  state.selectedPrompt = prompt;
  const isSaved = state.bookmarks.has(prompt.id);

  els.modalHero.dataset.accent = prompt.accent;
  els.modalEmoji.textContent = prompt.emoji;
  els.modalMeta.innerHTML = [prompt.category, prompt.model, prompt.style, prompt.level, prompt.ratio]
    .map((item) => `<span class="meta-pill">${escapeHtml(item)}</span>`)
    .join("");
  els.modalTitle.textContent = prompt.title;
  els.modalPrompt.textContent = prompt.prompt;
  els.modalNegative.textContent = prompt.negative;
  els.modalTags.innerHTML = prompt.tags.map((tag) => `<button class="tag" data-topic="${escapeHtml(tag)}" type="button">${escapeHtml(tag)}</button>`).join("");
  els.modalBookmark.textContent = isSaved ? "북마크 해제" : "북마크";
  els.modal.showModal();
}

function toggleBookmark(id) {
  if (state.bookmarks.has(id)) {
    state.bookmarks.delete(id);
    showToast("북마크를 해제했어요.");
  } else {
    state.bookmarks.add(id);
    showToast("북마크에 저장했어요 ♥");
  }
  saveBookmarks();
  render();
  if (state.selectedPrompt?.id === id) {
    els.modalBookmark.textContent = state.bookmarks.has(id) ? "북마크 해제" : "북마크";
  }
}

function render() {
  renderStats();
  renderSidebar();
  renderCategoryGrid();
  renderPrompts();
}

function bindEvents() {
  els.searchInput.addEventListener("input", (event) => setQuery(event.target.value));
  els.heroSearchInput.addEventListener("input", (event) => setQuery(event.target.value));
  els.heroSearchButton.addEventListener("click", () => setQuery(els.heroSearchInput.value));

  els.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    state.visible = 24;
    renderPrompts();
  });

  els.ratioSelect.addEventListener("change", (event) => {
    state.ratio = event.target.value;
    state.visible = 24;
    renderPrompts();
  });

  els.loadMore.addEventListener("click", () => {
    state.visible += 24;
    renderPrompts();
  });

  els.clearFilters.addEventListener("click", () => {
    state.query = "";
    state.category = "전체 카테고리";
    state.style = "전체";
    state.ratio = "전체";
    state.special = null;
    state.visible = 24;
    els.searchInput.value = "";
    els.heroSearchInput.value = "";
    els.ratioSelect.value = "전체";
    render();
  });

  els.shuffleTopics.addEventListener("click", () => {
    const shuffled = getHotTopics().sort(() => Math.random() - 0.5).slice(0, 14);
    renderHotTopics(shuffled);
  });

  els.copyDaily.addEventListener("click", () => {
    const prompt = prompts.find((item) => item.id === els.copyDaily.dataset.promptId);
    if (prompt) copyText(formatPromptForCopy(prompt));
  });

  els.randomPrompt.addEventListener("click", () => {
    const prompt = prompts[Math.floor(Math.random() * prompts.length)];
    openPrompt(prompt.id);
  });

  els.showBookmarks.addEventListener("click", () => setSpecial("bookmarks"));

  els.themeButton.addEventListener("click", () => {
    const isDark = document.documentElement.dataset.theme === "dark";
    document.documentElement.dataset.theme = isDark ? "light" : "dark";
    localStorage.setItem("imagePromptTheme", isDark ? "light" : "dark");
    els.themeButton.textContent = isDark ? "☼" : "☾";
  });

  els.modalClose.addEventListener("click", () => els.modal.close());
  els.modal.addEventListener("click", (event) => {
    if (event.target === els.modal) els.modal.close();
  });
  els.copyModalPrompt.addEventListener("click", () => {
    if (state.selectedPrompt) copyText(formatPromptForCopy(state.selectedPrompt));
  });
  els.modalBookmark.addEventListener("click", () => {
    if (state.selectedPrompt) toggleBookmark(state.selectedPrompt.id);
  });

  document.addEventListener("click", (event) => {
    const categoryButton = event.target.closest("[data-category]");
    if (categoryButton && !categoryButton.classList.contains("side-link")) {
      setCategory(categoryButton.dataset.category);
      return;
    }
    if (categoryButton && categoryButton.classList.contains("side-link")) {
      setCategory(categoryButton.dataset.category);
      return;
    }

    const specialButton = event.target.closest("[data-special]");
    if (specialButton) {
      setSpecial(specialButton.dataset.special);
      return;
    }

    const styleButton = event.target.closest("[data-style]");
    if (styleButton) {
      state.style = styleButton.dataset.style;
      state.visible = 24;
      render();
      return;
    }

    const topicButton = event.target.closest("[data-topic]");
    if (topicButton) {
      setQuery(topicButton.dataset.topic);
      return;
    }

    const openButton = event.target.closest("[data-open]");
    if (openButton) {
      openPrompt(openButton.dataset.open);
      return;
    }

    const copyButton = event.target.closest("[data-copy]");
    if (copyButton) {
      const prompt = prompts.find((item) => item.id === copyButton.dataset.copy);
      if (prompt) copyText(formatPromptForCopy(prompt));
      return;
    }

    const bookmarkButton = event.target.closest("[data-bookmark]");
    if (bookmarkButton) {
      toggleBookmark(bookmarkButton.dataset.bookmark);
    }
  });

  document.addEventListener("keydown", (event) => {
    const isSearchShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
    if (isSearchShortcut) {
      event.preventDefault();
      els.searchInput.focus();
    }
  });
}

function init() {
  const savedTheme = localStorage.getItem("imagePromptTheme");
  if (savedTheme) {
    document.documentElement.dataset.theme = savedTheme;
    els.themeButton.textContent = savedTheme === "dark" ? "☾" : "☼";
  }
  renderQuickTopics();
  renderHotTopics();
  pickDailyPrompt();
  render();
  bindEvents();
}

init();
