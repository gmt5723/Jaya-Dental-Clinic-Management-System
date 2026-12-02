// Netlify Serverless Function wrapper for Jaya Dental Clinic Express API
const serverless = require('serverless-http');
const app = require('../../server');

const expressHandler = serverless(app);

exports.handler = async (event, context) => {
  // Normalize Netlify function path prefix so Express routes (/api/*) always match cleanly
  if (event && event.path && event.path.startsWith('/.netlify/functions/api')) {
    const stripped = event.path.replace(/^\/\.netlify\/functions\/api/, '');
    event.path = stripped.startsWith('/api') ? stripped : `/api${stripped}`;
  }
  return expressHandler(event, context);
};
