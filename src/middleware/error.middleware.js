const { Prisma } = require('@prisma/client');
const config = require('../config/env');

const errorHandler = (error, _req, res, _next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let errors = error.errors;

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      statusCode = 409;
      message = 'A record with the supplied value already exists';
    } else if (error.code === 'P2025') {
      statusCode = 404;
      message = 'The requested record was not found';
    }
  } else if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    statusCode = 400;
    message = 'Malformed JSON request body';
  }

  if (statusCode >= 500) {
    console.error(error);
    if (config.isProduction) message = 'Internal server error';
  }

  const response = { success: false, message };
  if (errors) response.errors = errors;
  if (!config.isProduction && statusCode >= 500) response.stack = error.stack;
  res.status(statusCode).json(response);
};

module.exports = errorHandler;
