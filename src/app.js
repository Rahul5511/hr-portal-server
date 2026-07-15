const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const ApiError = require('./utils/ApiError');
const authRoutes = require('./features/auth/auth.routes');
const notFound = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new ApiError(403, 'Origin is not allowed by CORS'));
  },
}));
app.use(morgan(config.logFormat));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => res.status(200).json({
  success: true,
  message: 'GovPrep AI API is healthy',
  data: { environment: config.nodeEnv, timestamp: new Date().toISOString() },
}));

app.use('/auth', authRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
