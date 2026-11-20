// Local-only server for the labelling page. Node built-ins only.
import { createServer } from "node:http";
import { readFile, writeFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const LABELS = join(here, "labels.json");
const HOST = "127.0.0.1";
const FIRST_PORT = 4317;
const MAX_BODY = 1_000_000;

async function send(res, status, type, body) {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

/** Sections of PRD.md copied verbatim: section 4 and section 5, each up to the next level-2 heading or rule. */
async function prdSections() {
  const prd = await readFile(join(root, "PRD.md"), "utf8");
  const cut = (heading) => {
    const start = prd.indexOf(heading);
    if (start < 0) return null;
    const rest = prd.slice(start + heading.length);
    const ends = [rest.indexOf("\n---\n"), rest.indexOf("\n## ")].filter((i) => i >= 0);
    const end = ends.length ? Math.min(...ends) : rest.length;
    return (heading + rest.slice(0, end)).trimEnd();
  };
  return { sections: [cut("## 4. What good looks like"), cut("## 5. My red lines")].filter(Boolean) };
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) throw new Error("body too large");
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${HOST}`);
    const path = url.pathname;
    if (req.method === "GET" && (path === "/" || path === "/index.html")) {
      return send(res, 200, "text/html; charset=utf-8", await readFile(join(here, "index.html")));
    }
    if (req.method === "GET" && path === "/flags.json") {
      return send(res, 200, "application/json; charset=utf-8", await readFile(join(here, "flags.json")));
    }
    if (req.method === "GET" && path === "/prd.json") {
      return send(res, 200, "application/json; charset=utf-8", JSON.stringify(await prdSections()));
    }
    if (req.method === "GET" && path === "/api/ping") {
      return send(res, 200, "application/json", '{"ok":true}');
    }
    if (req.method === "GET" && path === "/api/labels") {
      try {
        return send(res, 200, "application/json; charset=utf-8", await readFile(LABELS));
      } catch (e) {
        if (e && e.code === "ENOENT") return send(res, 200, "application/json", "null");
        throw e;
      }
    }
    if (req.method === "PUT" && path === "/api/labels") {
      const body = await readBody(req);
      const parsed = JSON.parse(body);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("labels must be an object");
      const tmp = `${LABELS}.tmp`;
      await writeFile(tmp, JSON.stringify(parsed, null, 2) + "\n");
      await rename(tmp, LABELS);
      return send(res, 200, "application/json", '{"saved":true}');
    }
    return send(res, 404, "text/plain; charset=utf-8", "Not found");
  } catch (e) {
    console.error(`request failed: ${e instanceof Error ? e.message : e}`);
    return send(res, 500, "text/plain; charset=utf-8", "Server error");
  }
});

function listen(port) {
  server.once("error", (e) => {
    if (e.code === "EADDRINUSE" && port < FIRST_PORT + 50) return listen(port + 1);
    console.error(`could not start: ${e.message}`);
    process.exit(1);
  });
  server.listen(port, HOST, () => {
    console.log(`Labelling page: http://${HOST}:${port}/`);
    console.log(`Labels are saved to ${LABELS}`);
  });
}
listen(FIRST_PORT);
