const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { PORT, CLIENT_ORIGIN, CLIENT_DIST } = require('./config');
const { seedDemoData } = require('./seed');

const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const taskRoutes = require('./routes/tasks');
const analyticsRoutes = require('./routes/analytics');

// Ensure demo account exists on first boot (never overwrites existing user data)
seedDemoData({ reset: false });

const app = express();

app.use(
  cors({
    origin: [CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173', `http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Smart Task Management System API', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Serve built React client in production
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'Smart Task Management System API is running. Run "npm run build" in root to serve the UI.',
      health: '/api/health',
    });
  });
}

// Global error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`Smart Task Management API listening on http://localhost:${PORT}`);
});

