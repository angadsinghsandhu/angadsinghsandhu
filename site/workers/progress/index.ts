import {
  callbackPath,
  githubCallback,
  githubLogin,
  githubLogout,
  logoutPath,
  verifySession,
  type GitHubEnv,
} from "./github.ts";
import {
  createProgressRepository,
  type ProgressDatabase,
  type ProgressRow,
} from "./repository.ts";

interface ProgressEnv extends GitHubEnv {
  PROGRESS: ProgressDatabase;
}

type ProgressChange = Parameters<
  ReturnType<typeof createProgressRepository>["save"]
>[1];

const maxBodyBytes = 1024;
const accountPath = "/account/";
const apiPath = "/api/progress/";
const exportPath = "/api/progress/export/";

function privateHeaders(headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "private, no-store");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  return responseHeaders;
}

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(body, { status, headers: privateHeaders(headers) });
}

function lessonNumber(value: unknown) {
  if (typeof value !== "string") return null;
  const match = /^leetcode:([1-9][0-9]{0,3})(?![\s\S])/u.exec(value);
  return match && Number(match[1]) <= 2000 ? match[1]! : null;
}

function parseProgressChange(input: unknown): ProgressChange | null {
  if (
    !input ||
    typeof input !== "object" ||
    Object.keys(input).length !== 4 ||
    !("problemId" in input) ||
    !("studied" in input) ||
    !("lessonRevision" in input) ||
    !("expectedVersion" in input)
  )
    return null;

  const { problemId, studied, lessonRevision, expectedVersion } = input;
  if (
    typeof problemId !== "string" ||
    lessonNumber(problemId) === null ||
    typeof studied !== "boolean" ||
    typeof lessonRevision !== "string" ||
    !/^[a-f0-9]{64}(?![\s\S])/u.test(lessonRevision) ||
    typeof expectedVersion !== "number" ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0
  )
    return null;

  return { problemId, studied, lessonRevision, expectedVersion };
}

async function readProgressChange(request: Request) {
  const contentType = request.headers.get("Content-Type");
  if (
    contentType?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json"
  )
    return json({ error: "Expected application/json" }, 415);
  if (Number(request.headers.get("Content-Length")) > maxBodyBytes)
    return json({ error: "Progress update too large" }, 413);
  if (!request.body) return json({ error: "Invalid progress update" }, 400);

  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBodyBytes);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return json({ error: "Progress update too large" }, 413);
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const text = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(0, length),
    );
    return (
      parseProgressChange(JSON.parse(text)) ??
      json({ error: "Invalid progress update" }, 400)
    );
  } catch {
    return json({ error: "Invalid progress update" }, 400);
  } finally {
    reader.releaseLock();
  }
}

// Wrangler does not load CSS modules by default. Keep this subset aligned with src/styles/tokens.css.
const accountStyles = `
:root {
  color-scheme: dark;
  --obsidian: #0d0d0f;
  --graphite: #161618;
  --rule: #303034;
  --ink: #f4f1ee;
  --muted: #b6b0b4;
  --brand: oklch(52.768% 0.21534 29.097);
  --accent: color-mix(in oklab, var(--brand) 59%, #fff);
  --font: "Geist Variable", Geist, system-ui, sans-serif;
  --page-inset: clamp(18px, 5vw, 54px);
  --target: 44px;
  --radius: 3px;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--obsidian);
  color: var(--ink);
  font: 400 1rem/1.55 var(--font);
}
main {
  width: min(100%, 760px);
  margin-inline: auto;
  padding: clamp(32px, 9vw, 88px) var(--page-inset);
}
h1 {
  margin: 0 0 16px;
  font-size: clamp(2.4rem, 6.6vw, 4.25rem);
  line-height: 1;
  letter-spacing: -0.072em;
}
h2 { font-size: 1.35rem; }
p { color: var(--muted); }
a, button {
  display: inline-flex;
  min-block-size: var(--target);
  align-items: center;
  color: var(--accent);
  text-underline-offset: 0.24em;
}
button {
  padding-inline: 14px;
  border: 1px solid var(--rule);
  border-radius: var(--radius);
  background: var(--graphite);
  font: inherit;
  cursor: pointer;
}
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.primary {
  padding-inline: 14px;
  border-radius: var(--radius);
  background: var(--brand);
  color: white;
  font-weight: 650;
  text-decoration: none;
}
.primary:hover { background: color-mix(in oklab, var(--brand) 93%, #fff); }
section, nav {
  margin-block-start: 24px;
  padding-block-start: 12px;
  border-block-start: 1px solid var(--rule);
}
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
}
ul { margin: 0; padding: 0; list-style: none; }
li { border-block-end: 1px solid var(--rule); }
`;

async function accountPage(body: string, status = 200) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(accountStyles),
  );
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Study progress · Angad Sandhu</title>
<style>${accountStyles}</style>
</head>
<body>
<main>
<h1>Study progress</h1>
<a class="primary" href="/practice/leetcode/">Back to LeetCode practice</a>
${body}
</main>
</body>
</html>`,
    {
      status,
      headers: privateHeaders({
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'sha256-${hash}'`,
      }),
    },
  );
}

function account(rows: ProgressRow[]) {
  const studied = rows
    .flatMap((row) => {
      const number = lessonNumber(row.problemId);
      return row.studied && number ? [number] : [];
    })
    .sort((a, b) => Number(a) - Number(b));
  const links = studied
    .map(
      (number) =>
        `<li><a href="/practice/leetcode/${number}/">LeetCode ${number}</a></li>`,
    )
    .join("");
  return accountPage(`<section aria-labelledby="saved-lessons">
<h2 id="saved-lessons">Saved lessons</h2>
${links ? `<p>${studied.length} studied ${studied.length === 1 ? "lesson" : "lessons"}</p><ul>${links}</ul>` : "<p>No lessons marked studied yet.</p>"}
</section>
<nav aria-label="Account actions">
<a href="${exportPath}">Download progress (JSON)</a>
<form action="${logoutPath}" method="post"><button type="submit">Sign out</button></form>
</nav>`);
}

export default {
  async fetch(request: Request, env: ProgressEnv): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (
      url.protocol !== "https:" ||
      url.origin !== env.PRIVATE_ORIGIN ||
      ![apiPath, exportPath, accountPath, callbackPath, logoutPath].includes(
        path,
      )
    )
      return json({ error: "Not found" }, 404);

    if (path === callbackPath)
      return request.method === "GET"
        ? githubCallback(request, env)
        : json({ error: "Method not allowed" }, 405, { Allow: "GET" });
    if (path === logoutPath) {
      if (request.method !== "POST")
        return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
      if (request.headers.get("Origin") !== url.origin)
        return json({ error: "A same-origin write is required" }, 403);
      return githubLogout();
    }

    const ownerId = await verifySession(request, env).catch(() => null);
    if (!ownerId || ownerId !== env.GITHUB_OWNER_ID)
      return path === accountPath && request.method === "GET"
        ? githubLogin(env)
        : json({ error: "Authentication required" }, 401);

    const writing = path === apiPath && request.method === "PUT";
    if (request.method !== "GET" && !writing)
      return json({ error: "Method not allowed" }, 405, {
        Allow: path === apiPath ? "GET, PUT" : "GET",
      });

    try {
      if (writing) {
        if (request.headers.get("Origin") !== url.origin)
          return json({ error: "A same-origin write is required" }, 403);
        const change = await readProgressChange(request);
        if (change instanceof Response) return change;
        const result = await createProgressRepository(env.PROGRESS).save(
          ownerId,
          change,
          Date.now(),
        );
        return json(
          { row: result.row },
          result.kind === "conflict" ? 409 : 200,
        );
      }

      const rows = await createProgressRepository(env.PROGRESS).list(ownerId);
      if (path === accountPath) return account(rows);
      const headers =
        path === exportPath
          ? {
              "Content-Disposition":
                'attachment; filename="portfolio-progress-v1.json"',
            }
          : undefined;
      return json({ version: 1, rows }, 200, headers);
    } catch {
      if (path === accountPath)
        return accountPage(
          `<section aria-label="Progress unavailable">
<p>Progress is temporarily unavailable.</p>
<a href="${accountPath}">Try again</a>
</section>`,
          503,
        );
      return json({ error: "Progress is temporarily unavailable" }, 503);
    }
  },
};
