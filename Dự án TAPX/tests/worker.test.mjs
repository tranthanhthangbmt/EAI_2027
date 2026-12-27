import assert from "node:assert/strict";
import worker, { handleApiRequest } from "../src/index.js";

// Minimal Request/Response polyfill for Node < 18 so Worker unit tests run everywhere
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
    }
    async json() {
      return JSON.parse(this._body);
    }
    async text() {
      return String(this._body);
    }
  };
}

async function runTests() {

  // 1. Health check without API key
  {
    const req = new Request("https://speakmate.example/api/health", { method: "GET" });
    const res = await handleApiRequest(req, {});
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.aiConfigured, false);
  }

  // 2. Health check with API key
  {
    const req = new Request("https://speakmate.example/api/health", { method: "GET" });
    const res = await handleApiRequest(req, { GEMINI_API_KEY: "test-key" });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.aiConfigured, true);
  }

  // 3. Reject empty userAnswer
  {
    const req = new Request("https://speakmate.example/api/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: "my-family",
        level: "beginner",
        question: "How many people are there in your family?",
        userAnswer: "   "
      })
    });
    const res = await handleApiRequest(req, {});
    assert.equal(res.status, 400);
  }

  // 4. Demo fallback catches classic "My family have four people" from proposal
  {
    const req = new Request("https://speakmate.example/api/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: "my-family",
        level: "beginner",
        question: "How many people are there in your family?",
        userAnswer: "My family have four people"
      })
    });
    const res = await handleApiRequest(req, {});
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.mode, "demo");
    assert.match(body.correctedSentence, /My family has four people/i);
    assert.ok(body.reflexScore >= 1 && body.reflexScore <= 10);
    assert.ok(body.nextQuestion.length > 0);
  }

  // 5. Static asset delegation in default export
  {
    let delegated = false;
    const mockEnv = {
      ASSETS: {
        fetch: async () => {
          delegated = true;
          return new Response("<html></html>", { status: 200 });
        }
      }
    };
    const req = new Request("https://speakmate.example/", { method: "GET" });
    const res = await worker.fetch(req, mockEnv, {});
    assert.equal(delegated, true);
    assert.equal(res.status, 200);
  }

  console.log("All SpeakMate AI Worker tests passed!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
