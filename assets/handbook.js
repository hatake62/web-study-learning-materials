(() => {
  const siteRoot = new URL("../", document.currentScript.src);

  function selectCode(code) {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  for (const pre of document.querySelectorAll("main pre")) {
    const code = pre.querySelector("code");
    if (!code) continue;
    const panel = document.createElement("div");
    panel.className = "code-window";
    pre.before(panel);
    panel.append(pre);
    pre.tabIndex = 0;
    const button = document.createElement("button");
    button.className = "code-copy";
    button.type = "button";
    button.textContent = "コピー";
    button.setAttribute("aria-label", "コードをコピー");
    panel.prepend(button);
    let reset;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = "コピー済み";
      } catch {
        selectCode(code);
        try {
          if (!document.execCommand("copy")) throw new Error("Copy unavailable");
          button.textContent = "コピー済み";
        } catch {
          button.textContent = "コードを選択しました";
        }
      }
      reset = setTimeout(() => { button.textContent = "コピー"; }, 2200);
    });
  }

  const search = document.querySelector("[data-search]");
  const opener = document.querySelector("[data-open-search]");
  const index = window.handbookSearchIndex;
  if (!search || !opener || typeof search.showModal !== "function" || !Array.isArray(index)) return;

  const input = search.querySelector("input");
  const status = search.querySelector("[data-search-status]");
  const results = search.querySelector("[data-search-results]");
  const normalize = (text) => text.normalize("NFKC").toLocaleLowerCase("ja");
  const records = index.map((record) => ({
    ...record,
    titleSearch: normalize([record.title, record.label].join(" ")),
    fullSearch: normalize([record.title, record.label, record.summary, record.terms].join(" ")),
  }));

  function updateSearch() {
    const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if (words.length === 0) {
      status.textContent = "章名や、知りたい用語を入力してください。";
      return;
    }

    const matches = records
      .filter((record) => words.every((word) => record.fullSearch.includes(word)))
      .sort((a, b) =>
        words.filter((word) => b.titleSearch.includes(word)).length -
        words.filter((word) => a.titleSearch.includes(word)).length
      );
    status.textContent = matches.length === 0
      ? "一致する項目はありません。"
      : matches.length + "件" + (matches.length > 16 ? "（先頭16件を表示）" : "");

    for (const record of matches.slice(0, 16)) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = new URL(record.href, siteRoot);
      link.textContent = record.title;
      item.append(link);
      if (record.summary) {
        const description = document.createElement("p");
        description.textContent = record.summary;
        item.append(description);
      }
      results.append(item);
    }
  }

  input.addEventListener("input", updateSearch);
  search.querySelector("[data-close-search]").addEventListener("click", () => search.close());
  opener.addEventListener("click", () => {
    search.showModal();
    input.focus();
    updateSearch();
  });
  opener.hidden = false;
})();
