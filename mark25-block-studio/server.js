/**
 * Custom Node server: boots Next.js + mDNS responder together.
 * Serves the app at localhost, LAN IP, and mark25.local:PORT on the local network.
 */

import { createServer } from 'http';
import { parse } from 'url';
import os from 'os';
import fs from 'fs';
import next from 'next';
import mdns from 'multicast-dns';
import { initDb } from './lib/db.js';
import { ensureSuperAdminExists } from './lib/auth.js';

// Load .env.local if present (simple inline loader — no dotenv dependency yet)
try {
  fs.readFileSync('.env.local', 'utf8').split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eq = trimmed.indexOf('=');
    if (eq === -1) return;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  });
} catch {
  // .env.local is optional at scaffold stage
}

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);
const mdnsHostname = (process.env.MDNS_HOSTNAME || 'mark25').toLowerCase();
const mdnsFqdn = `${mdnsHostname}.local`;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

/** Return the first non-internal IPv4 address, or 127.0.0.1 as fallback. */
function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

/** Start an mDNS responder that answers A-record queries for mark25.local. */
function startMdnsResponder(localIp) {
  const responder = mdns();

  const respond = () => {
    responder.respond([
      { name: mdnsFqdn, type: 'A', ttl: 120, data: localIp },
    ]);
  };

  responder.on('query', (query) => {
    const match = query.questions.some(
      (q) => q.name === mdnsFqdn && (q.type === 'A' || q.type === 'ANY')
    );
    if (match) respond();
  });

  // Periodically announce presence on the local network
  const interval = setInterval(respond, 5000);
  respond();

  return () => {
    clearInterval(interval);
    responder.destroy();
  };
}

app.prepare().then(async () => {
  try {
    await initDb();
    await ensureSuperAdminExists();
  } catch (err) {
    console.error('Failed to initialize database or auth:', err);
    process.exit(1);
  }

  const localIp = getLocalIp();
  const stopMdns = startMdnsResponder(localIp);

  createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Request error:', err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  }).listen(port, hostname, () => {
    console.log('');
    console.log('  Mark25 Block Studio');
    console.log('  ─────────────────────────────────────────');
    console.log(`  Local:    http://localhost:${port}`);
    console.log(`  Network:  http://${localIp}:${port}`);
    console.log(`  mDNS:     http://${mdnsFqdn}:${port}`);
    console.log('  ─────────────────────────────────────────');
    console.log(`  Mode: ${dev ? 'development' : 'production'}`);
    console.log('');
  });

  process.on('SIGINT', () => {
    stopMdns();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    stopMdns();
    process.exit(0);
  });
});
