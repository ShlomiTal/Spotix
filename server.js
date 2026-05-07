// Binance relay through Fixie static IPs.
// Forwards any request at /<path> to https://fapi.binance.com/<path>
// using the FIXIE_URL HTTP proxy so Binance sees Fixie's whitelisted IP.

const express = require("express");
const { HttpsProxyAgent } = require("https-proxy-agent");
const fetch = require("node-fetch");

const app = express();
app.use(express.raw({ type: "*/*", limit: "2mb" }));

const FIXIE_URL = process.env.FIXIE_URL;
const RELAY_SECRET = process.env.RELAY_SECRET; // shared secret with edge function
const TARGET_HOST = process.env.TARGET_HOST || "fapi.binance.com";

if (!FIXIE_URL) {
  console.error("FIXIE_URL env var is required");
  process.exit(1);
}

const agent = new HttpsProxyAgent(FIXIE_URL);

app.get("/health", (_req, res) => res.json({ ok: true, target: TARGET_HOST }));

app.all("/*", async (req, res) => {
  try {
    if (RELAY_SECRET && req.header("x-relay-secret") !== RELAY_SECRET) {
      return res.status(401).json({ error: "unauthorized" });
    }

    const url = `https://${TARGET_HOST}${req.originalUrl}`;

    // Forward Binance-relevant headers, strip hop-by-hop ones.
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) {
      const lk = k.toLowerCase();
      if (["host", "connection", "content-length", "x-relay-secret", "accept-encoding"].includes(lk)) continue;
      headers[k] = v;
    }

    const init = {
      method: req.method,
      headers,
      agent,
      redirect: "manual",
    };
    if (!["GET", "HEAD"].includes(req.method) && req.body && req.body.length) {
      init.body = req.body;
    }

    const upstream = await fetch(url, init);
    const buf = Buffer.from(await upstream.arrayBuffer());

    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      if (["content-encoding", "transfer-encoding", "connection"].includes(key.toLowerCase())) return;
      res.setHeader(key, value);
    });
    res.send(buf);
  } catch (err) {
    console.error("relay error", err);
    res.status(502).json({ error: "relay_failed", message: String(err?.message || err) });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`Binance relay listening on :${PORT} -> ${TARGET_HOST} via Fixie`));
