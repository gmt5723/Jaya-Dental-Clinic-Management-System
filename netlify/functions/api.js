// Modern Netlify Functions v2 entry point for Jaya Dental Clinic API
// Uses .js (CommonJS package type) so esbuild bundles Express and all dependencies cleanly
// while exporting a v2 default handler so @netlify/database auto-configures NETLIFY_DB_URL.
import serverless from 'serverless-http';
import { getDatabase } from '@netlify/database';
import app from '../../server.js';

let db = null;

function ensureDatabaseConfigured() {
  if (db) return db;
  try {
    const connUrl =
      (typeof Netlify !== 'undefined' && Netlify.env && Netlify.env.get('NETLIFY_DB_URL')) ||
      process.env.NETLIFY_DB_URL;
    if (connUrl) {
      db = getDatabase();
      if (typeof app.configureNetlifyDatabase === 'function') {
        app.configureNetlifyDatabase(db);
      }
    }
  } catch (err) {
    console.error('Netlify Database init warning:', err?.message || err);
  }
  return db;
}

// Instantiate shared Postgres client once at module scope (reused across warm invocations)
ensureDatabaseConfigured();

const expressHandler = serverless(app);

export default async (req, context) => {
  ensureDatabaseConfigured();

  const url = new URL(req.url);
  const headers = {};
  req.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.length > 0) {
      body = buf.toString('utf8');
    }
  }

  const queryStringParameters = {};
  const multiValueQueryStringParameters = {};
  for (const [k, v] of url.searchParams.entries()) {
    queryStringParameters[k] = v;
    if (!multiValueQueryStringParameters[k]) multiValueQueryStringParameters[k] = [];
    multiValueQueryStringParameters[k].push(v);
  }

  let pathname = url.pathname;
  if (pathname.startsWith('/.netlify/functions/api')) {
    const stripped = pathname.replace(/^\/\.netlify\/functions\/api/, '');
    pathname = stripped.startsWith('/api') ? stripped : `/api${stripped}`;
  }

  const event = {
    httpMethod: req.method,
    path: pathname,
    headers,
    queryStringParameters,
    multiValueQueryStringParameters,
    body,
    isBase64Encoded: false,
    requestContext: {
      http: {
        method: req.method,
        path: pathname
      }
    }
  };

  const result = await expressHandler(event, {});
  const responseHeaders = new Headers();

  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      if (v !== undefined && v !== null) {
        responseHeaders.set(k, String(v));
      }
    }
  }
  if (result.multiValueHeaders) {
    for (const [k, vals] of Object.entries(result.multiValueHeaders)) {
      if (Array.isArray(vals)) {
        vals.forEach((v) => responseHeaders.append(k, String(v)));
      }
    }
  }

  // Ensure API responses are never cached by browsers or intermediaries
  if (!responseHeaders.has('cache-control')) {
    responseHeaders.set('cache-control', 'no-store, no-cache, must-revalidate, private');
  }

  const responseBody = result.isBase64Encoded
    ? Buffer.from(result.body || '', 'base64')
    : (result.body ?? '');

  return new Response(responseBody, {
    status: result.statusCode || 200,
    headers: responseHeaders
  });
};

export const config = {
  path: '/api/*'
};
