# Cloudflare checklist

- DNS proxied (orange cloud); DNSSEC enabled.
- SSL/TLS: Full (strict); Minimum TLS 1.2; TLS 1.3 on.
- Always Use HTTPS; HSTS on after subdomains verified.
- WAF managed rules; OWASP core ruleset.
- Rate limit `/api/*`: 10 req/min/IP, burst 20; challenge/block.
- Bot Fight Mode: on, but allow verified bots and AI crawlers.
- Cache: assets immutable; HTML short TTL; purge on deploy.
- Security Level: medium/high; Under Attack only during incident.
- Access: preview deployments behind Cloudflare Access; production public.
- Logs: retain 7-30 days; no PII.
- Turnstile: invisible, hostname-locked.
- Email Routing: not used for production; MX explicit.
- CAA: letsencrypt.org / cloudflare.com only.
