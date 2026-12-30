const $ = (id) => document.getElementById(id);
const el = {
  base: $("baseUrl"),
  src: $("src"),
  med: $("med"),
  camp: $("camp"),
  term: $("term"),
  cont: $("cont"),
  ref: $("ref"),
  preview: $("preview"),
  a: $("previewAnchor"),
  status: $("urlStatus"),
  copy: $("copyBtn"),
  open: $("openBtn"),
  clear: $("clearBtn"),
  wipe: $("wipeBtn"),
  hist: $("history"),
  export: $("exportBtn"),
  share: $("shareBtn"),
  share2: $("shareBtn2"),
  toast: $("toast"),
};

const HISTORY_KEY = "utmHistoryV2";

function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.toast.classList.remove("show"), 1400);
}

function coerceUrl(value) {
  if (!value || !value.trim()) return null;
  try {
    const candidate = new URL(value);
    return /^https?:$/.test(candidate.protocol) && !candidate.username && !candidate.password ? candidate : null;
  } catch {
    try {
      if (/^[a-z][a-z0-9+.-]*:|@/i.test(value.trim())) return null;
      return new URL("https://" + value.trim());
    } catch {
      return null;
    }
  }
}

function buildUrl() {
  const url = coerceUrl(el.base.value);
  if (!url) {
    el.preview.textContent = "Your UTM link will appear here";
    el.a.removeAttribute("href");
    el.status.innerHTML =
      '<span class="dot warn"></span>Waiting for a valid URL';
    return null;
  }
  const params = new URLSearchParams(url.search);
  const add = (k, v) => {
    if (v && v.trim()) params.set(k, v.trim());
    else params.delete(k);
  };
  add("utm_source", el.src.value);
  add("utm_medium", el.med.value);
  add("utm_campaign", el.camp.value);
  add("utm_term", el.term.value);
  add("utm_content", el.cont.value);
  add("ref", el.ref.value);
  const out =
    url.origin +
    url.pathname +
    (params.toString() ? "?" + params.toString() : "") +
    url.hash;
  el.preview.textContent = out;
  el.a.href = out;
  el.status.innerHTML = '<span class="dot ok"></span>Looks valid';
  return out;
}

["input", "change"].forEach((evt) => {
  ["base", "src", "med", "camp", "term", "cont", "ref"].forEach((k) =>
    el[k].addEventListener(evt, buildUrl)
  );
});

function readCampaignHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return list.filter(item => typeof item?.link === "string" && /^https?:\/\//i.test(item.link) && coerceUrl(item.link));
  } catch { return []; }
}

function saveHistory(link) {
  const now = new Date();
  const item = {
    link,
    when: now.toISOString(),
    source: el.src.value.trim(),
    medium: el.med.value.trim(),
    campaign: el.camp.value.trim(),
    term: el.term.value.trim(),
    content: el.cont.value.trim(),
  };
  const list = readCampaignHistory();
  list.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 100)));
  renderHistory();
}

function renderHistory() {
  const list = readCampaignHistory();
  el.hist.innerHTML = "";
  if (!list.length) {
    el.hist.innerHTML = '<div class="small">No history yet</div>';
    return;
  }
  list.forEach((it, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "hist";
    const head = document.createElement("div");
    head.className = "hist-head";
    const left = document.createElement("div");
    left.innerHTML = `<div class="small">${new Date(
      it.when
    ).toLocaleString()}</div>`;
    const b1 = btn("Copy", () =>
      navigator.clipboard.writeText(it.link).then(() => toast("Copied"))
    );
    const b2 = btn("Open", () => window.open(it.link, "_blank"));
    const b3 = btn(
      "Delete",
      () => {
        delAt(idx);
        toast("Deleted");
      },
      "danger"
    );
    const right = document.createElement("div");
    right.className = "toolbar";
    right.append(b1, b2, b3);
    head.append(left, right);
    const url = document.createElement("a");
    url.href = it.link;
    url.target = "_blank";
    url.rel = "noopener";
    url.className = "link";
    url.textContent = it.link;
    const meta = document.createElement("div");
    meta.className = "small";
    meta.textContent = [
      it.source && "source " + it.source,
      it.medium && "medium " + it.medium,
      it.campaign && "campaign " + it.campaign,
      it.term && "term " + it.term,
      it.content && "content " + it.content,
    ]
      .filter(Boolean)
      .join("  ");
    wrap.append(head, url, meta);
    el.hist.append(wrap);
  });
}

function delAt(i) {
  const list = readCampaignHistory();
  list.splice(i, 1);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  renderHistory();
}

function btn(label, onClick, tone) {
  const b = document.createElement("button");
  b.className = "btn" + (tone ? " " + tone : "");
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

el.copy.addEventListener("click", async () => {
  const url = buildUrl();
  if (!url) return;
  await navigator.clipboard.writeText(url);
  saveHistory(url);
  toast("Link copied");
});

el.open.addEventListener("click", () => {
  const url = buildUrl();
  if (url) window.open(url, "_blank");
});

el.clear.addEventListener("click", () => {
  ["src", "med", "camp", "term", "cont", "ref"].forEach(
    (k) => (el[k].value = "")
  );
  buildUrl();
  toast("Cleared");
});

el.wipe.addEventListener("click", () => {
  if (confirm("Clear history on this device")) {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    toast("History cleared");
  }
});

el.export.addEventListener("click", () => {
  const list = readCampaignHistory();
  if (!list.length) {
    toast("No history");
    return;
  }
  const rows = [
    [
      "when",
      "link",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
    ],
  ].concat(
    list.map((it) => [
      it.when,
      it.link,
      it.source,
      it.medium,
      it.campaign,
      it.term,
      it.content,
    ])
  );
  const csv = rows
    .map((r) =>
      r.map((v) => '"' + String(v || "").replaceAll('"', '""') + '"').join(",")
    )
    .join("\\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "utm_history.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast("CSV exported");
});

function shareCurrent() {
  const url = buildUrl();
  if (!url) return;
  if (navigator.share) {
    navigator.share({ title: "UTM link", url }).catch(() => {});
  } else {
    navigator.clipboard.writeText(url).then(() => toast("Link copied"));
  }
}
el.share?.addEventListener("click", shareCurrent);
el.share2.addEventListener("click", shareCurrent);

// initial
buildUrl();
renderHistory();
