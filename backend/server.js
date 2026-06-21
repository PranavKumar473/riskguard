require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const vendorRoutes = require('./routes/vendorRoutes');
const exceptionRoutes = require('./routes/exceptionRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/vendors', vendorRoutes);
app.use('/api/exceptions', exceptionRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// generic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`RiskGuard backend running on port ${PORT}`));
});
