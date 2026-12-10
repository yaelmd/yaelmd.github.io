const CONTENT_PATHS = {
  highlights: "content/highlights.txt",
  publications: "content/publications.bib",
  teaching: "content/teaching.txt",
};

const splitLine = (line) => line.split("|").map((part) => part.trim());

function contentLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

function makeLink(href, text) {
  const link = makeElement("a", "", text);
  link.href = href;
  if (/^https?:\/\//i.test(href)) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  return link;
}

// Builds an element whose text may contain Markdown-style links: [text](https://...)
function makeRichElement(tag, className, text) {
  const element = makeElement(tag, className);
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const match of (text || "").matchAll(pattern)) {
    element.append(document.createTextNode(text.slice(last, match.index)));
    const [whole, label, href] = match;
    element.append(SAFE_URL.test(href) ? makeLink(href, label) : document.createTextNode(whole));
    last = match.index + whole.length;
  }
  element.append(document.createTextNode((text || "").slice(last)));
  return element;
}

function renderHighlights(text) {
  const container = document.querySelector("[data-highlights]");
  const entries = contentLines(text).map(splitLine).filter((entry) => entry.length >= 2);
  if (!container || !entries.length) return;

  container.replaceChildren(
    ...entries.map(([date, highlight]) => {
      const article = makeElement("article", "highlight-item");
      article.append(makeElement("p", "item-meta", date), makeRichElement("p", "", highlight));
      return article;
    }),
  );
}

function setupPublicationSearch() {
  const input = document.querySelector("[data-publication-search]");
  const container = document.querySelector("[data-publications]");
  const count = document.querySelector("[data-publication-count]");
  const emptyState = document.querySelector("[data-no-publications]");
  if (!input || !container || !count || !emptyState) return;

  const normalize = (value) =>
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .trim();

  const update = () => {
    const query = normalize(input.value);
    const items = [...container.querySelectorAll(".publication-item")];
    let visible = 0;

    items.forEach((item) => {
      const matches = !query || normalize(item.textContent).includes(query);
      item.hidden = !matches;
      if (matches) visible += 1;
    });

    const noun = items.length === 1 ? "publication" : "publications";
    count.textContent = query ? `${visible} of ${items.length} ${noun}` : `${items.length} ${noun}`;
    emptyState.hidden = visible !== 0;
  };

  input.addEventListener("input", update);
  document.addEventListener("publicationsrendered", update);
  update();
}

function renderTeaching(text) {
  const container = document.querySelector("[data-teaching]");
  const entries = contentLines(text).map(splitLine).filter((entry) => entry.length >= 3);
  if (!container || !entries.length) return;

  container.replaceChildren(
    ...entries.map(([category, period, title, detail]) => {
      const article = makeElement("article", "teaching-item");
      const content = document.createElement("div");
      content.append(makeElement("p", "item-kicker", category), makeRichElement("h2", "", title));
      if (detail) content.append(makeRichElement("p", "", detail));
      article.append(makeElement("p", "item-meta", period), content);
      return article;
    }),
  );
}

function splitBibtexEntries(text) {
  const entries = [];
  let start = -1;
  let depth = 0;

  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "@" && depth === 0) start = index;
    if (start === -1) continue;
    if (text[index] === "{") depth += 1;
    if (text[index] === "}") {
      depth -= 1;
      if (depth === 0) {
        entries.push(text.slice(start, index + 1).trim());
        start = -1;
      }
    }
  }

  return entries;
}

function bibtexFields(raw) {
  const fields = {};
  const bodyStart = raw.indexOf("{");
  const comma = raw.indexOf(",", bodyStart);
  if (bodyStart < 0 || comma < 0) return fields;

  let index = comma + 1;
  while (index < raw.length - 1) {
    while (/[\s,]/.test(raw[index])) index += 1;
    const keyMatch = raw.slice(index).match(/^([\w-]+)\s*=\s*/);
    if (!keyMatch) break;

    const key = keyMatch[1].toLowerCase();
    index += keyMatch[0].length;
    let value = "";

    if (raw[index] === "{") {
      let depth = 1;
      index += 1;
      const start = index;
      while (index < raw.length && depth > 0) {
        if (raw[index] === "{") depth += 1;
        if (raw[index] === "}") depth -= 1;
        index += 1;
      }
      value = raw.slice(start, index - 1);
    } else if (raw[index] === '"') {
      index += 1;
      const start = index;
      while (index < raw.length && raw[index] !== '"') index += 1;
      value = raw.slice(start, index);
      index += 1;
    } else {
      const end = raw.indexOf(",", index);
      value = raw.slice(index, end < 0 ? raw.length - 1 : end).trim();
      index = end < 0 ? raw.length - 1 : end;
    }

    fields[key] = value.replace(/[{}]/g, "").trim();
  }

  return fields;
}

function personName(name) {
  const parts = name.split(",").map((part) => part.trim());
  return parts.length > 1 ? `${parts.slice(1).join(" ")} ${parts[0]}` : name.trim();
}

function appendAuthors(element, authorField) {
  const authors = authorField.split(/\s+and\s+/i).map(personName);
  authors.forEach((author, index) => {
    if (index > 0) {
      const separator = index === authors.length - 1 ? (authors.length === 2 ? " and " : ", and ") : ", ";
      element.append(document.createTextNode(separator));
    }
    const isYael = /Yael\s+Moros-Daval/i.test(author);
    element.append(isYael ? makeElement("strong", "", author) : document.createTextNode(author));
  });
}

function renderPublications(text) {
  const container = document.querySelector("[data-publications]");
  const entries = splitBibtexEntries(text)
    .filter((entry) => !entry.toLowerCase().startsWith("@comment"))
    .map((raw) => ({ raw, fields: bibtexFields(raw) }))
    .filter(({ fields }) => fields.title)
    .sort((a, b) => Number(b.fields.year || 0) - Number(a.fields.year || 0));
  if (!container || !entries.length) return;

  container.replaceChildren(
    ...entries.map(({ raw, fields }) => {
      const article = makeElement("article", "publication-item");
      const content = document.createElement("div");
      const authors = makeElement("p", "authors");
      const venue = makeElement("p", "venue");
      const details = makeElement("details", "bibtex");
      const citation = makeElement("pre", "", raw);
      const publication = fields.journal || fields.booktitle || fields.publisher || "";
      const volume = fields.volume && fields.number ? `${fields.volume}(${fields.number})` : fields.volume;
      const venueDetails = [volume, fields.pages?.replace(/--/g, "–")].filter(Boolean);

      appendAuthors(authors, fields.author || "");
      venue.append(makeElement("cite", "", publication));
      if (venueDetails.length) venue.append(document.createTextNode(`, ${venueDetails.join(", ")}`));
      details.append(makeElement("summary", "", "BibTeX"), citation);
      const doi = fields.doi?.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
      const href = fields.url || (doi ? `https://doi.org/${doi}` : "");
      const title = makeElement("h2");
      title.append(SAFE_URL.test(href) ? makeLink(href, fields.title) : document.createTextNode(fields.title));
      content.append(title, authors, venue, details);
      article.append(makeElement("p", "publication-year", fields.year || "—"), content);
      return article;
    }),
  );
  container.dispatchEvent(new CustomEvent("publicationsrendered", { bubbles: true }));
}

async function loadContent(path, render) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Could not load ${path}`);
    render(await response.text());
  } catch (error) {
    console.warn(error.message);
  }
}

document.querySelectorAll("[data-year]").forEach((year) => {
  year.textContent = new Date().getFullYear();
});

setupPublicationSearch();

if (document.querySelector("[data-highlights]")) {
  loadContent(CONTENT_PATHS.highlights, renderHighlights);
}
if (document.querySelector("[data-publications]")) {
  loadContent(CONTENT_PATHS.publications, renderPublications);
}
if (document.querySelector("[data-teaching]")) {
  loadContent(CONTENT_PATHS.teaching, renderTeaching);
}
