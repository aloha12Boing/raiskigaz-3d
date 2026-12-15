// Cloudflare Pages advanced-mode worker (dist/_worker.js via public/_worker.js).
//
// Preview deployments are public by default. This gates every non-production
// host behind a long random key: visit any preview URL with ?k=KEY once, the
// cookie is set, the site loads normally after that. Production hostnames pass
// straight through. No Zero Trust, no billing, no per-request latency.

const KEY = "a2822b63126a";
const PROD_HOSTS = new Set([
  "raiskigaz-3d.pages.dev",
  "raiskigazsofia.com",
  "www.raiskigazsofia.com",
]);

const COOKIE = "rz_preview";

function gatePage(ok) {
  return `<!doctype html><meta charset=utf-8><meta name=robots content=noindex>
<title>${ok ? "Preview unlocked" : "Preview locked"} — raiskigaz</title>
<style>body{font:16px/1.5 system-ui;margin:12vh auto;max-width:34rem;padding:0 1.2rem;background:#0f1115;color:#e6e6e6}
code{background:#1c2029;padding:.15em .45em;border-radius:4px}a{color:#7fb2ff}</style>
<h1>${ok ? "Unlocked" : "This preview is private"}</h1>
<p>${ok
    ? "The preview cookie is set for this host. <a href=\"/\">Open the site</a>."
    : "Open this URL with <code>?k=&lt;key&gt;</code> appended, once. The cookie lasts 30 days on this host."}</p>`;
}

function hasCookie(request) {
  return (request.headers.get("cookie") || "").split(/;\s*/).some((c) => c === `${COOKIE}=1`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (PROD_HOSTS.has(url.hostname)) return env.ASSETS.fetch(request);

    if (url.searchParams.get("k") === KEY) {
      // straight to the site with the cookie set: one hop, no page to misread
      const to = new URL(url);
      to.searchParams.delete("k");
      return new Response(null, {
        status: 302,
        headers: {
          location: to.pathname + to.search + to.hash,
          "set-cookie": `${COOKIE}=1; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
          "cache-control": "no-store",
        },
      });
    }

    if (hasCookie(request)) {
      const res = await env.ASSETS.fetch(request);
      const out = new Response(res.body, res);
      out.headers.set("x-robots-tag", "noindex");
      return out;
    }

    return new Response(gatePage(false), {
      status: 401,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" },
    });
  },
};
