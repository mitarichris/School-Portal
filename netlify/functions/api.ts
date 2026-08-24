import serverlessHttp from 'serverless-http';
import { schoolhubApp, connectDB } from '../../server/src/app';

declare global {
  // eslint-disable-next-line no-var
  var __schoolhubReady: Promise<unknown> | undefined;
}

async function getApp() {
  if (!global.__schoolhubReady) {
    global.__schoolhubReady = connectDB().then(() => schoolhubApp);
  }
  return global.__schoolhubReady;
}

export const handler = async (event: unknown, context: unknown) => {
  const app = await getApp();
  // Netlify passes the original path (/api/...) for _redirects rewrites,
  // but /.netlify/functions/api/... on direct invocation.
  const reqPath = (event as { path?: string }).path ?? '';
  const basePath = reqPath.startsWith('/api') ? '/api' : '/.netlify/functions/api';
  return serverlessHttp(app as never, { basePath })(event as never, context as never);
};
