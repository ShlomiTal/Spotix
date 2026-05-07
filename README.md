# Binance Relay (Fixie static IP)

Tiny Node/Express server. Receives a request, forwards it to `fapi.binance.com`
through the Fixie HTTP proxy so Binance sees one of Fixie's whitelisted static IPs.

## Deploy on Render

1. Push these 3 files to a new GitHub repo (e.g. `binance-relay`).
2. Render → **New → Web Service** → connect your GitHub → pick the repo.
3. Settings:
   - **Runtime**: Node
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Instance type**: Free is fine
4. **Environment variables** (Render → Environment):
   - `FIXIE_URL` = `http://fixie:k2uYIpHTTe2f2Kd@criterium.usefixie.com:80`
   - `RELAY_SECRET` = a long random string you generate (e.g. `openssl rand -hex 32`).
     Save this value — we'll store it in Lovable as `BINANCE_RELAY_SECRET`.
   - `TARGET_HOST` = `fapi.binance.com` (default; leave unset)
5. Deploy. Wait until status is **Live**.
6. Copy the public URL Render gives you, e.g. `https://binance-relay-xxxx.onrender.com`.
   - Test it: `curl https://<your-url>/health` → should return `{"ok":true,...}`.

## Whitelist Fixie IPs on Binance

In Binance API key settings, restrict the API key to Fixie's outbound IPs
(found in your Fixie dashboard, usually 2 IPs).

## Wire up in Lovable

Send me the Render URL and I'll save:
- `BINANCE_PROXY_URL` = `https://binance-relay-xxxx.onrender.com`
- `BINANCE_RELAY_SECRET` = the same value you set on Render

Then I'll update the Binance edge adapter to call the relay with the secret header.
