import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import superadminRoutes from './routes/superadmin.js';
import companyRoutes from './routes/company.js';
import workspaceRoutes from './routes/workspace.js';
import crmRoutes from './routes/crm.js';
import operationsRoutes from './routes/operations.js';
import collaborationRoutes from './routes/collaboration.js';

dotenv.config();

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN === '*' ? true : (process.env.CORS_ORIGIN || '').split(',').filter(Boolean),
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'MyOffice API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/company', workspaceRoutes);
app.use('/api/company', crmRoutes);
app.use('/api/company', operationsRoutes);
app.use('/api/company', collaborationRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

export default app;
