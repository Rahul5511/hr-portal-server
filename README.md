# GovPrep AI — Module 1 API

Production-oriented authentication and user-management foundation built with Node.js, Express, PostgreSQL, Prisma, JWT, and bcrypt.

## Setup

1. Install Node.js 20+ and PostgreSQL.
2. Copy `.env.example` to `.env` and replace the database URL, JWT secrets, and admin password.
3. Create the PostgreSQL database named in `DATABASE_URL`.
4. Run:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run dev
```

The API defaults to `http://localhost:5000`. Check it with `GET /health`.

## Authentication API

All responses use `{ "success": boolean, "message": string, "data"?: object, "errors"?: array }`.

| Method | Route | Authentication | Body |
|---|---|---|---|
| POST | `/auth/login` | Public | `email`, `password` |
| POST | `/auth/logout` | Refresh cookie or optional `refreshToken` body | optional `refreshToken` |
| POST | `/auth/refresh-token` | Refresh cookie or body | optional `refreshToken` |
| GET | `/auth/profile` | `Authorization: Bearer <accessToken>` | — |
| PUT | `/auth/change-password` | Bearer access token | `currentPassword`, `newPassword` |

Browser logins receive the refresh token as an `HttpOnly` cookie scoped to `/auth`. The access token is returned in JSON and should be sent in the bearer header. Refresh tokens rotate on use. Changing a password revokes all refresh sessions.

Example login:

```bash
curl -i -c cookies.txt -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@govprep.ai","password":"ChangeMe123!"}'
```

For cross-site browser deployments, configure `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, the exact comma-separated `CORS_ORIGIN` values, and HTTPS. Never use the example secrets or admin password in production.

## Architecture

```text
src/
├── config/                 # validated environment and Prisma singleton
├── features/auth/          # routes, validation, controller, service, repository
├── middleware/             # authentication, authorization, validation, errors
├── utils/                  # tokens, passwords, responses, async errors
├── app.js                  # Express composition
└── server.js               # database-aware process lifecycle
```

Controllers translate HTTP input/output, services own business rules, and repositories own database access. Role gates can be added to future routes with `authenticate` followed by `authorize('ADMIN')` or `authorize('STUDENT')`.

Multer is installed as part of the approved stack but intentionally has no upload route in Module 1. Student, Subject, Question, and AI modules are not included.
