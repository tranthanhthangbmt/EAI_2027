import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PORT = Number(process.env.PORT || 8787);

// Minimal Request/Response/fetch polyfills for Node < 18
if (typeof globalThis.Request === "undefined") {
  globalThis.Request = class Request {
    constructor(url, init = {}) {
      this.url = url;
      this.method = (init.method || "GET").toUpperCase();
      this._body = init.body || "";
      const rawHeaders = init.headers || {};
      this.headers = {
        get(name) {
          const key = Object.keys(rawHeaders).find(
            (k) => k.toLowerCase() === name.toLowerCase()
          );
          return key ? rawHeaders[key] : null;
        }
      };
    }
    async json() {
      return JSON.parse(this._body);
    }
  };
}

if (typeof globalThis.Response === "undefined") {
  globalThis.Response = class Response {
    constructor(body, init = {}) {
      this._body = body;
      this.status = init.status || 200;
      this.headers = init.headers || {};
      this.ok = this.status >= 200 && this.status < 300;
    }
    async json() {
      return JSON.parse(this._body);
    }
    async text() {
      return String(this._body ?? "");
    }
  };
}

if (typeof globalThis.fetch === "undefined") {
  globalThis.fetch = (targetUrl, init = {}) =>
    new Promise((resolve, reject) => {
      const parsed = new URL(targetUrl);
      const req = https.request(
        parsed,
        {
          method: init.method || "GET",
          headers: init.headers || {}
        },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            resolve(new globalThis.Response(text, { status: res.statusCode, headers: res.headers }));
          });
        }
      );
      req.on("error", reject);
      if (init.body) req.write(init.body);
      req.end();
    });
}

function loadDevVars() {
  const env = { GEMINI_MODEL: "gemini-3.5-flash-lite" };
  const devVarsPath = path.join(ROOT_DIR, ".dev.vars");
  if (fs.existsSync(devVarsPath)) {
    const lines = fs.readFileSync(devVarsPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim();
        if (val && val !== "your_google_gemini_api_key_here") {
          env[key] = val;
        }
      }
    }
  }
  if (process.env.GEMINI_API_KEY) {
    env.GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  }
  return env;
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const { handleApiRequest } = await import("../src/index.js");
const env = loadDevVars();

const server = http.createServer(async (req, res) => {
  const reqUrl = `http://localhost:${PORT}${req.url || "/"}`;

  if ((req.url || "").startsWith("/api/")) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyText = Buffer.concat(chunks).toString("utf8");

    const workerReq = new globalThis.Request(reqUrl, {
      method: req.method,
      headers: req.headers,
      body: bodyText
    });

    const workerRes = await handleApiRequest(workerReq, env);
    res.writeHead(workerRes.status, workerRes.headers);
    res.end(await workerRes.text());
    return;
  }

  // Serve static files from public/
  const cleanPath = (req.url || "/").split("?")[0];
  let filePath = path.join(PUBLIC_DIR, cleanPath === "/" ? "index.html" : cleanPath);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
    filePath = path.join(PUBLIC_DIR, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`SpeakMate AI dang chay cuc bo tai: http://localhost:${PORT}`);
  console.log(
    env.GEMINI_API_KEY
      ? "Trang thai AI: Da nap GEMINI_API_KEY (Che do AI that)."
      : "Trang thai AI: Chua co GEMINI_API_KEY trong .dev.vars (Dang chay Che do Demo)."
  );
  console.log("Nhan Ctrl+C de dung server.");
});
