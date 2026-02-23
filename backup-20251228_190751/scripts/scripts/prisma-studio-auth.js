#!/usr/bin/env node

/**
 * Prisma Studio with Basic Authentication
 *
 * This script runs Prisma Studio behind a basic HTTP authentication proxy.
 * Credentials can be changed in: src/lib/db-credentials.ts
 *
 * Usage: node scripts/prisma-studio-auth.js
 * Or: npm run db:studio
 */

const http = require('http');
const httpProxy = require('http-proxy');
const { spawn } = require('child_process');
const path = require('path');

// Load credentials from TypeScript file
const fs = require('fs');
const credentialsPath = path.join(__dirname, '../src/lib/db-credentials.ts');
const credentialsContent = fs.readFileSync(credentialsPath, 'utf-8');

// Extract credentials using regex
const usernameMatch = credentialsContent.match(/username:\s*['"]([^'"]+)['"]/);
const passwordMatch = credentialsContent.match(/password:\s*['"]([^'"]+)['"]/);

const USERNAME = usernameMatch ? usernameMatch[1] : 'admin';
const PASSWORD = passwordMatch ? passwordMatch[1] : 'admin';

const PROXY_PORT = 5556;
const STUDIO_PORT = 5555;

console.log('\n🔐 Starting Prisma Studio with authentication...\n');

// Start Prisma Studio
const prismaStudio = spawn('npx', ['prisma', 'studio', '--port', STUDIO_PORT.toString()], {
  cwd: path.join(__dirname, '..'),
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
});

let studioReady = false;

prismaStudio.stdout.on('data', (data) => {
  const output = data.toString();
  if (output.includes('Started on')) {
    studioReady = true;
    console.log(`\n✅ Prisma Studio ready!`);
    console.log(`\n🔗 Access URL: http://localhost:${PROXY_PORT}`);
    console.log(`\n📋 Credentials:`);
    console.log(`   Username: ${USERNAME}`);
    console.log(`   Password: ${'*'.repeat(PASSWORD.length)}`);
    console.log(`\n💡 Change credentials in: src/lib/db-credentials.ts\n`);
  }
});

prismaStudio.stderr.on('data', (data) => {
  // Filter out noisy warnings
  const output = data.toString();
  if (!output.includes('ExperimentalWarning')) {
    console.error(output);
  }
});

prismaStudio.on('close', (code) => {
  console.log(`Prisma Studio exited with code ${code}`);
  process.exit(code);
});

// Wait a bit for Prisma Studio to start
setTimeout(() => {
  // Create proxy
  const proxy = httpProxy.createProxyServer({
    target: `http://localhost:${STUDIO_PORT}`,
    ws: true,
  });

  proxy.on('error', (err, req, res) => {
    console.error('Proxy error:', err.message);
    if (res.writeHead) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
      res.end('Prisma Studio is starting...');
    }
  });

  // Create authentication server
  const server = http.createServer((req, res) => {
    // Check for Basic Auth header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      res.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="Prisma Studio - Database Access"',
        'Content-Type': 'text/html',
      });
      res.end(`
        <!DOCTYPE html>
        <html>
        <head><title>Authentication Required</title></head>
        <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #1a1a1a; color: white;">
          <div style="text-align: center;">
            <h1>🔐 Database Access</h1>
            <p>Authentication required to access Prisma Studio</p>
          </div>
        </body>
        </html>
      `);
      return;
    }

    // Decode and verify credentials
    const base64Credentials = authHeader.slice(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [username, password] = credentials.split(':');

    if (username !== USERNAME || password !== PASSWORD) {
      res.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="Prisma Studio - Database Access"',
        'Content-Type': 'text/html',
      });
      res.end(`
        <!DOCTYPE html>
        <html>
        <head><title>Access Denied</title></head>
        <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #1a1a1a; color: #ff6b6b;">
          <div style="text-align: center;">
            <h1>❌ Access Denied</h1>
            <p>Invalid username or password</p>
          </div>
        </body>
        </html>
      `);
      return;
    }

    // Authentication successful - proxy the request
    proxy.web(req, res);
  });

  // Handle WebSocket upgrades (needed for Prisma Studio)
  server.on('upgrade', (req, socket, head) => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Basic ')) {
      const base64Credentials = authHeader.slice(6);
      const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
      const [username, password] = credentials.split(':');

      if (username === USERNAME && password === PASSWORD) {
        proxy.ws(req, socket, head);
        return;
      }
    }

    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
  });

  server.listen(PROXY_PORT, () => {
    console.log(`🔒 Auth proxy listening on port ${PROXY_PORT}`);
  });

}, 2000);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\nShutting down...');
  prismaStudio.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  prismaStudio.kill();
  process.exit(0);
});
