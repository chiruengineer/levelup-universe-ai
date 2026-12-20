# Security and deployment boundaries

This release is for local development and private review. Report vulnerabilities privately to the repository owner without personal data or credentials.

- Argon2id stores passwords. A random seven-day session identifier is held in an HttpOnly SameSite=Lax cookie. Only its SHA-256 digest is stored. Use HTTPS and SECURE_COOKIE=1 before remote deployment. Leave cross-origin access disabled. Writes require a custom header and reject cross-site fetch metadata.
- Keep the API and PostgreSQL private. Place a trusted proxy in front of Next, strip untrusted forwarding headers, enforce body and connection limits and configure CSP, HSTS and same-origin framing. Replace the in-process per-client minute limits with shared rate limits keyed by account and verified address. Containers may share one proxy address.
- SQL requests use a separate SQLite connection, a strict authorizer, query length, expression depth, column, row, value and time limits. Only use fictional data. For public use isolate execution in a low-privilege worker with OS CPU and memory limits. Result matching cannot certify independent reasoning.
- Use a dedicated least-privilege application database role outside local Compose. Rotate secrets, test backups and deletion, clean up expired sessions, and audit access. Request logs are operational diagnostics. Add durable security audit records and recent reauthentication for sensitive operations before launch.
- Email ownership and recovery are pending. Implement reset requests with uniform responses, hashed single-use expiring tokens, verified email delivery and session revocation. No reset emails are sent today.
- Keep model keys on the server. Validate and escape every future generated field. Do not evaluate generated code. Review privacy, moderation, child safety, dependency updates and data retention before opening registration publicly.
