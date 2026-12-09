# Security Policy — Holy Protection UGCC Vancouver

## Implemented Cybersecurity Controls (OWASP 2025–2026)

1. **Password Storage (OWASP ASVS / Password Storage Cheat Sheet)**
   - All passwords are hashed using **Argon2id** (`argon2-cffi`, `memory_cost=65536` [64 MiB], `time_cost=3`, `parallelism=2`, 16-byte random salt).
   - No plaintext or default passwords are committed to Git or embedded in frontend code.
   - Server-enforced password complexity (min 12 chars for clergy/admin, min 10 chars with upper/lower/digit for parishioners).

2. **Authentication, Session & Brute-Force Protection**
   - Web & Clergy Admin sessions use **`HttpOnly; SameSite=Strict`** cookies (mitigating XSS token theft) plus `X-Requested-With` CSRF protection on all mutating endpoints.
   - Native Apple (SwiftUI) and Android (Jetpack Compose) clients authenticate via short-lived Bearer JWTs (8h expiry, `jti` + `token_version` revocation).
   - Server-side session revocation: `/api/v1/auth/logout` and `/api/v1/auth/change-password` increment `user.token_version`, immediately invalidating all previously issued tokens.
   - Sliding-window per-IP rate limiting + **5-attempt account lockout (15 min)** returning `429 Too Many Requests` with `Retry-After`.

3. **File Upload & Media Hardening**
   - Strict extension allowlists, hard size caps (50 MB audio, 15 MB PDF), and **magic-byte file signature validation** (`%PDF-`, `ID3`/MPEG, `ftyp`, `RIFF/WAVE`, `OggS`, `fLaC`) to block disguised scripts or executables.
   - Uploaded files are stored under randomized UUID names and served with `Content-Security-Policy: default-src 'none'; sandbox` and `X-Content-Type-Options: nosniff`.

4. **HTTP Security Headers & Reverse Proxy Isolation**
   - Caddy sets strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and strips `Server` / `X-Powered-By`.
   - PostgreSQL, FastAPI, and Next.js run on an isolated internal Podman network; only Caddy exposes port `80` (or `443` with TLS).

5. **Container Hardening (Podman / Fedora SELinux)**
   - Backend (`appuser`, UID 10001) and Web (`node`) run as **non-root** users.
   - `no-new-privileges:true` and `cap_drop: [ALL]` on application containers.
   - Next.js upgraded to patched `15.5+` (remediating `CVE-2025-66478` and `CVE-2025-29927`).
   - Swagger UI (`/docs`, `/openapi.json`) is disabled by default in production (`ENABLE_API_DOCS=false`).

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories for `LEO2008k/UGKC_Parish_Vancouver` rather than opening a public issue.
