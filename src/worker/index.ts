import type { WorkerEnv } from './env';
import { applySecurityHeaders } from './middleware/security.middleware';
import { handleApiRequest, runScheduledCleanup } from './router';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env);
    }
    const shortInviteMatch = url.pathname.match(/^\/i\/([^/]+)$/);
    if (shortInviteMatch?.[1]) {
      return Response.redirect(`${url.origin}/invite/${shortInviteMatch[1]}`, 302);
    }
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      return applySecurityHeaders(assetRes, false);
    }
    return new Response('Party Nest Worker Ready', { status: 200 });
  },

  async scheduled(_controller: ScheduledController, env: WorkerEnv): Promise<void> {
    await runScheduledCleanup(env);
  }
};
