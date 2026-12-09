// Синхронизация GitHub Issue в BookStack по методологии KCS.
// Запускается из GitHub Actions (события issues: opened, edited, closed) или локально.
import fs from "node:fs";
import { marked } from "marked";

const API = process.env.BOOKSTACK_URL?.replace(/\/$/, "");
const TOKEN_ID = process.env.BOOKSTACK_TOKEN_ID;
const TOKEN_SECRET = process.env.BOOKSTACK_TOKEN_SECRET;
const CHAPTER_ID = process.env.BOOKSTACK_CHAPTER_ID;
const REPO = process.env.GITHUB_REPOSITORY || "Taksik1337/taskflow-kb";
const ISSUE_NUMBER = process.env.ISSUE_NUMBER;
const EVENT_ACTION = process.env.EVENT_ACTION || "opened";
const GH_TOKEN = process.env.GITHUB_TOKEN || "";

const required = { BOOKSTACK_URL: API, BOOKSTACK_TOKEN_ID: TOKEN_ID, BOOKSTACK_TOKEN_SECRET: TOKEN_SECRET, BOOKSTACK_CHAPTER_ID: CHAPTER_ID, ISSUE_NUMBER: ISSUE_NUMBER };
for (const [name, value] of Object.entries(required)) {
  if (!value) {
    console.error(`Не задана переменная окружения ${name}`);
    process.exit(1);
  }
}

const headers = {
  Authorization: `Token ${TOKEN_ID}:${TOKEN_SECRET}`,
  "Content-Type": "application/json",
  Accept: "application/json",
};

async function getIssue() {
  if (process.env.GITHUB_EVENT_PATH && fs.existsSync(process.env.GITHUB_EVENT_PATH)) {
    const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
    if (event.issue) return event.issue;
  }
  const ghHeaders = { Accept: "application/vnd.github+json", "User-Agent": "issue-to-bookstack" };
  if (GH_TOKEN) ghHeaders.Authorization = `Bearer ${GH_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}/issues/${ISSUE_NUMBER}`, { headers: ghHeaders });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  return res.json();
}

function buildHtml(issue) {
  const labels = (issue.labels || []).map((l) => (typeof l === "string" ? l : l.name));
  const state = issue.state === "closed" ? "закрыто" : "открыто";
  const bodyHtml = marked.parse(issue.body || "_Описание не заполнено_");
  return `
    <p><strong>Статус:</strong> ${state} · <strong>Автор:</strong> ${issue.user?.login || "—"} ·
    <strong>Создано:</strong> ${new Date(issue.created_at).toLocaleString("ru-RU")} ·
    <strong>Обновлено:</strong> ${new Date(issue.updated_at).toLocaleString("ru-RU")}</p>
    <p><strong>Ссылка на Issue:</strong>
      <a href="${issue.html_url}">${issue.html_url}</a></p>
    ${bodyHtml}
    <hr>
    <h2>Метки</h2>
    <p>${labels.length ? labels.join(", ") : "—"}</p>
  `;
}

async function findPage(name) {
  const url = `${API}/api/pages?filter[name]=${encodeURIComponent(name)}&count=10`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`BookStack search ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.data || []).find((p) => p.name === name) || null;
}

async function main() {
  const issue = await getIssue();
  const name = `[Issue #${issue.number}] ${issue.title}`;
  const html = buildHtml(issue);
  const tags = [{ name: "kcs", value: EVENT_ACTION }, ...(issue.labels || []).map((l) => ({
    name: "issue-label",
    value: typeof l === "string" ? l : l.name,
  }))];

  const existing = await findPage(name);
  let page;
  if (existing) {
    const res = await fetch(`${API}/api/pages/${existing.id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ name, html, tags }),
    });
    if (!res.ok) throw new Error(`BookStack update ${res.status}: ${await res.text()}`);
    page = await res.json();
    console.log(`Обновлена статья #${page.id}: ${name}`);
  } else {
    const res = await fetch(`${API}/api/pages`, {
      method: "POST",
      headers,
      body: JSON.stringify({ chapter_id: Number(CHAPTER_ID), name, html, tags }),
    });
    if (!res.ok) throw new Error(`BookStack create ${res.status}: ${await res.text()}`);
    page = await res.json();
    console.log(`Создана статья #${page.id}: ${name}`);
  }
  console.log(`URL: ${API}/books/${page.book_id}/page/${page.slug}`);
  fs.writeFileSync("bookstack-page.json", JSON.stringify({ id: page.id, name: page.name, url: `${API}/books/${page.book_id}/page/${page.slug}` }, null, 2));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
