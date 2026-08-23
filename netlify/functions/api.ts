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
  return serverlessHttp(app as never, { basePath: '/.netlify/functions/api' })(event as never, context as never);
};
