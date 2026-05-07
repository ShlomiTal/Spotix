import express from 'express';
import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';

const app = express();
const FIXIE_URL = process.env.FIXIE_URL;
const RELAY_SECRET = process.env.RELAY_SECRET;
const agent = FIXIE_URL ? new HttpsProxyAgent(FIXIE_URL) : undefined;

// Auth middleware
app.use((req, res, next) => {
  if (req.path === '/health') return next();
  if (req.headers['x-relay-secret'] !== RELAY_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
});

app.get('/health', (_, res) => res.json({ ok: true }));

// Forward everything else to Binance through Fixie
app.all('*', async (req, res) => {
  try {
    const url = 'https://fapi.binance.com' + req.originalUrl;
    const headers = {};
    if (req.headers['x-mbx-apikey']) headers['X-MBX-APIKEY'] = req.headers['x-mbx-apikey'];

    const r = await fetch(url, { method: req.method, headers, agent });
    const text = await r.text();
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(text);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(process.env.PORT || 3000);
