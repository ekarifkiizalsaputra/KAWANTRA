import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const PRIMARY_ADMIN_EMAIL = 'ekarifkiizalsaputra@gmail.com';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
  projectId: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const publicUploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(publicUploadsDir, { recursive: true });

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Serve uploaded media files directly from public/uploads
  app.use('/uploads', express.static(publicUploadsDir));

  // Authenticated Admin Media Upload Endpoint
  app.post('/api/upload', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Token autentikasi diperlukan.' });
        return;
      }

      const idToken = authHeader.slice('Bearer '.length).trim();
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (!decoded.email_verified || decoded.email !== PRIMARY_ADMIN_EMAIL) {
        res.status(403).json({ error: 'Hanya admin terverifikasi yang dapat mengunggah media.' });
        return;
      }

      const body = req.body as { dataUrl?: unknown };
      if (!body || typeof body.dataUrl !== 'string') {
        res.status(400).json({ error: 'Format gambar tidak valid.' });
        return;
      }

      const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
        body.dataUrl
      );
      if (!match) {
        res.status(400).json({
          error: 'Hanya file gambar PNG, JPG/JPEG, atau WebP yang diperbolehkan.',
        });
        return;
      }

      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
        res.status(400).json({ error: 'Ukuran gambar maksimal 5 MB.' });
        return;
      }

      const filename = `kawantra-${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(publicUploadsDir, filename);
      if (!targetPath.startsWith(publicUploadsDir + path.sep)) {
        res.status(400).json({ error: 'Lokasi file tidak valid.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);

      const distUploadsDir = path.resolve(process.cwd(), 'dist', 'uploads');
      if (fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
        fs.mkdirSync(distUploadsDir, { recursive: true });
        fs.writeFileSync(path.resolve(distUploadsDir, filename), buffer);
      }

      res.status(201).json({ url: `/uploads/${filename}` });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Gagal memproses unggahan gambar.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KAWANTRA server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
