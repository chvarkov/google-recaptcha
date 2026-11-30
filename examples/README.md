# Examples

Runnable [NestJS 12](https://nestjs.com/) applications that use `@nestlab/google-recaptcha`.
Each example serves a small UI via [`@nestjs/serve-static`](https://github.com/nestjs/serve-static) and a REST API under `/api`.

| Example                      | reCAPTCHA type | What it shows                                                                                                    |
|------------------------------|----------------|------------------------------------------------------------------------------------------------------------------|
| [`v2`](./v2)                 | v2 checkbox    | `@Recaptcha()` guard, `@RecaptchaResult()`, token in a header                                                     |
| [`v3`](./v3)                 | v3 (score)     | `@Recaptcha({ action, score })` guard, `GoogleRecaptchaValidator` in a service, token in a header / body          |
| [`enterprise`](./enterprise) | Enterprise     | Same as v3 with `GoogleRecaptchaEnterpriseValidator` and risk analysis (`getEnterpriseRiskAnalytics()`)          |
| [`deferred`](./deferred)     | v2 / v3        | `forRootDeferred()`: no keys at startup, an admin form sets v2 / v3 keys via `RecaptchaConfigRef.setOptions()` / `clear()` |

All examples also include an exception filter that returns `GoogleRecaptchaException.errorCodes` to the client.

## Requirements

- Node.js `^22.12.0 || >=24`
- reCAPTCHA keys for `localhost`:
  - **v2** — works out of the box with [Google test keys](https://developers.google.com/recaptcha/docs/faq#id-like-to-run-automated-tests-with-recaptcha.-what-should-i-do) (already in `.env.example`; they accept any token, so the request always passes);
  - **v3** — [reCAPTCHA admin console](https://www.google.com/recaptcha/admin), type "Score based (v3)";
  - **deferred** — no keys in `.env`: they are set in the admin form on the page (v2 test keys are filled by a button, v3 needs your own keys);
  - **Enterprise** — [Google Cloud console](https://console.cloud.google.com/security/recaptcha): project ID, score-based site key and an API key with access to "reCAPTCHA Enterprise API".

## Run

```bash
cd examples/v2          # or examples/v3, examples/enterprise, examples/deferred
npm install
cp .env.example .env    # fill in the keys
npm start
```

Open http://localhost:3000.

Set `RECAPTCHA_DEBUG=true` in `.env` to log requests to Google and their results.

## Using a local build of the library

The examples depend on the published `@nestlab/google-recaptcha`. To try local changes:

```bash
# from the repository root
npm run build
cd examples/v3
npm install ../../dist
npm start
```

## Structure

```
examples/<type>/
├── public/index.html            # UI served by ServeStaticModule
├── src/
│   ├── main.ts                  # bootstrap
│   ├── app.module.ts            # GoogleRecaptchaModule.forRoot(...) + ServeStaticModule
│   ├── config.controller.ts     # GET /api/config -> public site key for the UI
│   ├── *.controller.ts          # protected endpoints
│   └── recaptcha-exception.filter.ts
└── .env.example
```
