# fetch-handler

A zero-dependency, fetch-native HTTP client with a chainable API, extensible error registry, stackable interceptors, and instance forking — designed for modern JS runtimes.

---

## Why Not Axios / ky / got?

| Feature | fetch-handler | Axios | ky | got |
|---|---|---|---|---|
| Zero dependencies | ✅ | ❌ (needs `form-data`, `follow-redirects`, etc.) | ✅ | ✅ |
| Native `fetch` (no XHR) | ✅ | ❌ (XHR in browser) | ✅ | ❌ (Node-only) |
| Works in Edge Workers / Deno / Bun | ✅ | ⚠️ partial | ✅ | ❌ |
| Per-call interceptor override | ✅ | ❌ | ❌ | ❌ |
| Instance forking with inheritance | ✅ | ❌ | ❌ | ❌ |
| Error handler by status code/range | ✅ | ❌ | ❌ | ❌ |
| Error recovery inside interceptors | ✅ | ✅ | ✅ | ✅ |
| Auto `Content-Type` + body detection | ✅ | ✅ | ✅ | ✅ |
| Timeout via `AbortController` | ✅ | ✅ | ✅ | ✅ |
| Chainable fluent header API | ✅ | ❌ | ❌ | ❌ |

### The three things no other library does

1. **Per-call interceptors** — pass `interceptors: { request: [...], response: [...] }` inline. They run after instance interceptors, no global state mutation.
2. **`fork()`** — spin up a child instance that inherits the parent's headers and interceptors. Perfect for role-scoped clients (admin, guest) or multi-tenant apps.
3. **Error handler registry** — map status codes or ranges to handler functions without wrapping every call in a try/catch. Register once, reuse everywhere.

---

## Installation

```bash
# Copy the two files into your project:
src/services/api-error-handler.js
src/services/api-handler.js

# Or if published to npm:
npm install fetch-handler
```

---

## Quick Start

```js
import { api } from './services/api-handler.js';

// Configure once at app startup
api.baseURL = 'https://api.example.com/v1';
api.setAuthToken('my-jwt-token');

// Make requests
const { data } = await api.get('/users');
const { data: user } = await api.post('/users', { name: 'Alice', role: 'admin' });
await api.delete(`/users/${user.id}`);
```

---

## API Reference

### `new ApiHandler(baseURL?, options?)`

```js
import { ApiHandler } from './services/api-handler.js';

const client = new ApiHandler('https://api.example.com', {
  timeout: 10_000,               // ms; 0 = disabled (default)
  headers: { 'X-App': 'v2' },   // applied to every request
  credentials: 'include',        // fetch credentials mode
  mode: 'cors',                  // fetch mode
  errorHandler: myErrorRegistry, // ApiErrorHandler instance
  json: true,                    // auto Content-Type: application/json (default: true)
});
```

---

### Header management (all methods return `this`)

```js
api.setHeader('X-Custom', 'value')     // add or overwrite one header
   .setHeaders({ A: '1', B: '2' })     // add multiple at once
   .removeHeader('X-Custom')           // remove one header
   .clearHeaders();                    // remove all headers

api.setAuthToken('token');             // Authorization: Bearer token
api.setAuthToken('token', 'Token');    // Authorization: Token token
api.clearAuth();                       // remove Authorization header

api.getHeaders();                      // → { 'Content-Type': '…', … }
```

---

### HTTP methods

All methods return `Promise<ApiResponse>`.

```js
// ApiResponse shape:
// { data, status, statusText, headers, url, ok }

api.get('/path', opts)
api.post('/path', body, opts)
api.put('/path', body, opts)
api.patch('/path', body, opts)
api.delete('/path', opts)
api.head('/path', opts)         // data is null; headers only
api.options('/path', opts)
```

You can always use `api.request(method, path, opts)` directly for custom verbs.

---

### `RequestOptions`

Accepted by every method and `request()`:

| Option | Type | Description |
|---|---|---|
| `data` | `any` | Request body. Objects → JSON; `FormData`/`Blob`/`string` → sent as-is |
| `params` | `Record<string, any>` | Query string. Arrays → repeated keys: `?tags=a&tags=b` |
| `headers` | `Record<string, string\|null>` | Per-call headers. Pass `null` to **remove** an instance header for this call |
| `timeout` | `number` | Override instance timeout for this call |
| `signal` | `AbortSignal` | External cancellation signal; combined with timeout if both are set |
| `skipInterceptors` | `boolean` | Skip instance interceptors (per-call ones still run) |
| `interceptors` | `CallInterceptors` | Per-call interceptors appended after instance interceptors |
| `credentials` | `string` | Override `credentials` for this call |
| `mode` | `string` | Override `mode` for this call |

```js
// Query string with array
api.get('/posts', { params: { tags: ['js', 'ts'], page: 2 } });
// → GET /posts?tags=js&tags=ts&page=2

// Remove the Content-Type header only for this multipart upload
api.post('/upload', formData, { headers: { 'Content-Type': null } });

// 5-second timeout only for this call
api.get('/slow-endpoint', { timeout: 5000 });
```

---

### Interceptors

Interceptors run in insertion order, chained as a pipeline.
Each interceptor receives the current value and may return a modified version.
Returning `undefined` passes the value unchanged to the next interceptor.

```js
// ── Request interceptor ──────────────────────────────────────────────────────
// Receives RequestConfig, must return RequestConfig.
const id = api.addRequestInterceptor(config => {
  config.headers['X-Request-Id'] = crypto.randomUUID();
  config.headers['X-Timestamp']  = Date.now().toString();
  return config;
});

// Remove it later
api.removeRequestInterceptor(id);

// ── Response interceptor ─────────────────────────────────────────────────────
// Receives ApiResponse, must return ApiResponse.
api.addResponseInterceptor(res => {
  console.log(`[${res.status}] ${res.url} (${res.headers['x-response-time']})`);
  return res;
});

// ── Error interceptor ────────────────────────────────────────────────────────
// Receives ApiError. Return a non-Error value to RECOVER (it becomes the response).
// Return/throw an error to propagate.
api.addErrorInterceptor(async err => {
  if (err.status === 401) {
    const newToken = await auth.refreshToken();
    api.setAuthToken(newToken);
    return api.request(err.method, err.url); // retry → recovered ✅
  }
  // fall through to next interceptor or error handler
});
```

#### Per-call interceptors

Supplemental interceptors scoped to a single request:

```js
const { data } = await api.get('/secure', {
  interceptors: {
    request:  [cfg  => { cfg.headers['X-Nonce'] = '…'; return cfg; }],
    response: [res  => { auditLog(res); return res; }],
    error:    [err  => { if (err.status === 503) return fallbackData; }],
  },
});
```

To **skip** all instance interceptors and use only per-call ones:

```js
await api.get('/raw', { skipInterceptors: true, interceptors: { response: [myFn] } });
```

---

### `fork()` — Instance Inheritance

Create a child instance that inherits all headers and interceptors from the parent.
Mutations on the child (headers, interceptors) never affect the parent.

```js
const api = new ApiHandler('https://api.example.com');
api.setAuthToken(userToken);
api.addResponseInterceptor(loggingInterceptor);

// Admin client: same base URL, extra header, same logging
const adminApi = api.fork({ headers: { 'X-Admin': 'true' } });

// Different base URL, different token, inherits logging
const legacyApi = api.fork('https://legacy.example.com');
legacyApi.setAuthToken(legacyToken);

// Per-service clients
const usersApi = api.fork({ baseURL: 'https://users.example.com' });
const paymentsApi = api.fork({ baseURL: 'https://payments.example.com', timeout: 15_000 });
```

---

### Error Handling

#### `ApiError`

All non-2xx responses and network failures throw `ApiError`:

```js
import { ApiError } from './services/api-handler.js';

try {
  await api.get('/protected');
} catch (err) {
  if (err instanceof ApiError) {
    console.log(err.status);        // 401
    console.log(err.data);          // parsed response body
    console.log(err.isAuthError()); // true
    console.log(err.isTimeout);     // false
    console.log(err.isNetworkError); // false
  }
}
```

| Property | Type | Description |
|---|---|---|
| `status` | `number\|null` | HTTP status, or `null` for network errors |
| `statusText` | `string` | HTTP status text |
| `data` | `any` | Parsed response body |
| `headers` | `object` | Response headers |
| `url` | `string` | Final request URL |
| `method` | `string` | HTTP method |
| `isTimeout` | `boolean` | Timed out via `timeout` option |
| `isNetworkError` | `boolean` | DNS / connectivity failure |
| `isClientError()` | `boolean` | 4xx |
| `isServerError()` | `boolean` | 5xx |
| `isAuthError()` | `boolean` | 401 or 403 |

#### `ApiErrorHandler` — Error Registry

Attach a registry to handle errors without try/catch at every call site:

```js
import { ApiErrorHandler } from './services/api-error-handler.js';

const registry = new ApiErrorHandler()
  .on(401, err => auth.logout())
  .on(404, err => ({ data: null, status: 404 }))     // recover: return default
  .onRange(500, 599, err => notify('Server error'))
  .onType('ApiError', err => Sentry.captureException(err))
  .onAny(err => console.error('Unhandled API error', err));

const api = new ApiHandler('https://api.example.com', { errorHandler: registry });

// Now this never throws on 4xx/5xx — it goes through the registry instead
await api.get('/users');
```

You can also update the registry at runtime:

```js
registry.off(404);                    // remove the 404 handler
registry.offRange(500, 599);          // remove a range handler
registry.clear();                     // remove everything
registry.on(429, retryAfterDelay);    // add a new one anytime
```

---

### Timeout & Cancellation

```js
// Global timeout on the instance
const api = new ApiHandler('https://api.example.com', { timeout: 8000 });

// Per-call override
await api.get('/slow', { timeout: 30_000 });

// Manual cancellation
const controller = new AbortController();
setTimeout(() => controller.abort(), 3000);
await api.get('/stream', { signal: controller.signal });

// Both timeout AND signal: request aborts on whichever fires first
await api.get('/endpoint', { timeout: 5000, signal: controller.signal });
```

---

### Body serialization

| `data` type | Sent as | `Content-Type` |
|---|---|---|
| Plain object / array | `JSON.stringify(data)` | `application/json` (auto) |
| `string` | raw string | unchanged |
| `FormData` | multipart | **removed** (browser sets with boundary) |
| `URLSearchParams` | url-encoded | `application/x-www-form-urlencoded` |
| `Blob` | raw binary | from `Blob.type` |
| `ArrayBuffer` / TypedArray | raw binary | unchanged |

---

### Full Recipe: Auth + Logging + Retry

```js
import { ApiHandler, ApiErrorHandler } from './services/api-handler.js';

// 1. Error registry
const errors = new ApiErrorHandler()
  .on(404, () => null)                               // silent 404s
  .onRange(500, 599, err => reportToSentry(err));    // log server errors

// 2. Base instance
const base = new ApiHandler('https://api.example.com/v2', {
  timeout: 10_000,
  errorHandler: errors,
});

// 3. Logging
base.addResponseInterceptor(res => {
  console.debug(`→ ${res.status} ${res.url}`);
  return res;
});

// 4. Auto-retry on 401
base.addErrorInterceptor(async err => {
  if (err.status === 401 && !err._retried) {
    err._retried = true;
    const token = await auth.refresh();
    base.setAuthToken(token);
    return base.request(err.method, err.url);
  }
});

// 5. Scoped clients
export const userApi    = base.fork({ baseURL: 'https://api.example.com/v2/users' });
export const paymentApi = base.fork({ baseURL: 'https://payments.example.com', timeout: 20_000 });

// 6. Usage
const { data: users } = await userApi.get('/', { params: { page: 1, limit: 20 } });
await paymentApi.post('/charge', { amount: 100, currency: 'USD' });
```

---

### The Default Instance

```js
import { api } from './services/api-handler.js';

// api is a pre-created ApiHandler('') instance.
// Configure it at startup and share it across your app.
api.baseURL = 'https://api.example.com';
api.setAuthToken(getStoredToken());
```

---

## File Reference

| File | Exports |
|---|---|
| `api-error-handler.js` | `ApiError`, `ApiErrorHandler`, `errorHandler` (default instance) |
| `api-handler.js` | `ApiHandler`, `api` (default instance), re-exports `ApiError` + `ApiErrorHandler` |
