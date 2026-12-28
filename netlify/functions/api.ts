import serverlessHttp from 'serverless-http';
import { schoolhubApp, connectDB } from '../../server/src/app';

declare global {
  // eslint-disable-next-line no-var
  var __schoolhubReady: Promise<unknown> | undefined;
}

async function getApp() {
  if (!global.__schoolhubReady) {
    global.__schoolhubReady = connectDB()
      .then(() => schoolhubApp)
      .catch((err) => {
        global.__schoolhubReady = undefined;
        throw err;
      });
  }
  return global.__schoolhubReady;
}

export const handler = async (event: unknown, context: unknown) => {
  let app;
  try {
    app = await getApp();
  } catch (err) {
    console.error('Database connection failed:', err);
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Database connection failed. Check DATABASE_URL and Atlas network access.' }),
    };
  }
  // Netlify passes the original path (/api/...) for _redirects rewrites,
  // but /.netlify/functions/api/... on direct invocation.
  const reqPath = (event as { path?: string }).path ?? '';
  const basePath = reqPath.startsWith('/api') ? '/api' : '/.netlify/functions/api';
  return serverlessHttp(app as never, { basePath })(event as never, context as never);
};
