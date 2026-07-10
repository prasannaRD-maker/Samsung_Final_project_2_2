import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { spawn } from 'child_process';
import http from 'http';

// Load environment variables
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  // Spawn the Python Flask backend on port 5000 automatically on start
  try {
    console.log('Spawning Python Flask backend on port 5000...');
    const pythonExec = process.platform === 'win32' 
      ? path.join(process.cwd(), 'backend', '.venv', 'Scripts', 'python.exe')
      : path.join(process.cwd(), 'backend', '.venv', 'bin', 'python');
      
    const pythonProcess = spawn(pythonExec, [path.join(process.cwd(), 'backend', 'app.py')], {
      stdio: 'inherit',
      detached: false
    });
    
    pythonProcess.on('error', (err) => {
      console.error('Failed to start Python Flask process:', err);
    });
  } catch (err) {
    console.error('Exception when spawning Python process:', err);
  }

  const app = express();

  // Proxy all /api requests to the Flask backend
  app.use('/api', (req, res) => {
    // Modify headers if necessary (e.g., to preserve host)
    const headers = { ...req.headers };
    // Delete host header so the proxy request gets the correct one for localhost
    delete headers.host;

    const options = {
      hostname: 'localhost',
      port: 5000,
      path: req.originalUrl,
      method: req.method,
      headers: headers,
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });

    req.pipe(proxyReq, { end: true });

    proxyReq.on('error', (err) => {
      console.error('Proxy error:', err);
      res.status(502).json({ error: 'Bad Gateway. Flask backend is unreachable.' });
    });
  });

  // Serve static assets or mount Vite dev server as middleware
  if (process.env.NODE_ENV === 'production') {
    // In production, serve index.html and static assets from dist
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // In development, create programmatic Vite server in middlewareMode
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Node gateway server running at http://0.0.0.0:${port}`);
  });
}

startServer();
