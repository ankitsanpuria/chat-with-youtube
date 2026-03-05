/**
 * @file api-handler.js
 * Zero-dependency fetch wrapper with interceptors, error registry, and instance forking.
 */

import { ApiError, ApiErrorHandler } from './api-error-handler.js';

// ---------------------------------------------------------------------------
// Types (JSDoc)
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} RequestConfig
 * Internal config object passed through the request interceptor pipeline.
 * @property {string}                  url
 * @property {string}                  method
 * @property {Record<string, string>}  headers
 * @property {any}                     [body]
 * @property {string}                  [credentials]  - 'include' | 'same-origin' | 'omit'
 * @property {string}                  [mode]         - 'cors' | 'no-cors' | 'same-origin'
 */

/**
 * @typedef {Object} ApiResponse
 * Resolved value of every successful request.
 * @property {any}                     data
 * @property {number}                  status
 * @property {string}                  statusText
 * @property {Record<string, string>}  headers
 * @property {string}                  url
 * @property {boolean}                 ok
 */

/**
 * @typedef {Object} CallInterceptors
 * Per-call interceptor overrides (supplement the instance interceptors).
 * @property {Array<(config: RequestConfig) => RequestConfig|Promise<RequestConfig>>}    [request]
 * @property {Array<(response: ApiResponse) => ApiResponse|Promise<ApiResponse>>}        [response]
 * @property {Array<(error: ApiError) => ApiError|any|Promise<ApiError|any>>}            [error]
 */

/**
 * @typedef {Object} RequestOptions
 * Options accepted by every HTTP method and `request()`.
 * @property {any}                     [data]             - Request body (auto-serialised to JSON unless FormData/Blob/string)
 * @property {Record<string, any>}     [params]           - Query-string parameters (arrays append multiple values)
 * @property {Record<string, string|null>} [headers]      - Extra headers; pass `null` as value to remove an instance header
 * @property {number}                  [timeout]          - Override instance timeout (ms). 0 = disabled.
 * @property {AbortSignal}             [signal]           - External AbortSignal for cancellation
 * @property {boolean}                 [skipInterceptors] - Skip instance interceptors (per-call ones still run)
 * @property {CallInterceptors}        [interceptors]     - Per-call interceptors appended after instance interceptors
 * @property {string}                  [credentials]
 * @property {string}                  [mode]
 */

/**
 * @typedef {Object} ApiHandlerOptions
 * Constructor options for ApiHandler.
 * @property {Record<string, string>}  [headers]          - Default headers applied to every request
 * @property {number}                  [timeout]          - Global request timeout in ms (default: 0 = disabled)
 * @property {ApiErrorHandler}         [errorHandler]     - Error registry used when no error interceptor handles an error
 * @property {string}                  [credentials]      - fetch `credentials` default
 * @property {string}                  [mode]             - fetch `mode` default
 * @property {boolean}                 [json]             - Set false to skip auto Content-Type: application/json header
 */

// ---------------------------------------------------------------------------
// ApiHandler
// ---------------------------------------------------------------------------

export class ApiHandler {
  /**
   * @param {string}           [baseURL='']
   * @param {ApiHandlerOptions} [options={}]
   */
  constructor(baseURL = '', options = {}) {
    this.baseURL      = baseURL.replace(/\/+$/, '');
    this._timeout     = options.timeout     ?? 0;
    this._errorHandler = options.errorHandler ?? null;
    this._credentials = options.credentials ?? undefined;
    this._mode        = options.mode        ?? undefined;

    /**
     * Keyed by lowercase header name for O(1) dedup; value stores original casing.
     * @type {Map<string, { name: string, value: string }>}
     */
    this._headers = new Map();

    /**
     * @type {{ request: Array<{id:symbol, fn:Function}>, response: Array<{id:symbol, fn:Function}>, error: Array<{id:symbol, fn:Function}> }}
     */
    this._interceptors = { request: [], response: [], error: [] };

    // Seed default headers
    if (options.headers) {
      Object.entries(options.headers).forEach(([k, v]) => this.setHeader(k, v));
    }
    if (options.json !== false && !this._headers.has('content-type')) {
      this.setHeader('Content-Type', 'application/json');
    }
  }

  // ── Header management ──────────────────────────────────────────────────────

  /**
   * Set (or overwrite) a default header sent with every request from this instance.
   * @param {string} name
   * @param {string} value
   * @returns {this}
   */
  setHeader(name, value) {
    this._headers.set(name.toLowerCase(), { name, value });
    return this;
  }

  /**
   * Set multiple headers at once.
   * @param {Record<string, string>} headers
   * @returns {this}
   */
  setHeaders(headers) {
    Object.entries(headers).forEach(([k, v]) => this.setHeader(k, v));
    return this;
  }

  /**
   * Remove a default header by name (case-insensitive).
   * @param {string} name
   * @returns {this}
   */
  removeHeader(name) {
    this._headers.delete(name.toLowerCase());
    return this;
  }

  /** Remove all default headers. */
  clearHeaders() {
    this._headers.clear();
    return this;
  }

  /**
   * Set the `Authorization` header.
   * @param {string} token
   * @param {'Bearer'|'Basic'|'Token'|string} [scheme='Bearer']
   * @returns {this}
   */
  setAuthToken(token, scheme = 'Bearer') {
    return this.setHeader('Authorization', `${scheme} ${token}`);
  }

  /**
   * Remove the `Authorization` header.
   * @returns {this}
   */
  clearAuth() {
    return this.removeHeader('Authorization');
  }

  /** @returns {Record<string, string>} Snapshot of current default headers */
  getHeaders() {
    const out = {};
    this._headers.forEach(({ name, value }) => { out[name] = value; });
    return out;
  }

  // ── Interceptors ───────────────────────────────────────────────────────────

  /**
   * Add a **request** interceptor. Receives and must return the `RequestConfig`.
   * Returning `undefined` keeps the previous config unchanged.
   *
   * @param {(config: RequestConfig) => RequestConfig|Promise<RequestConfig>} fn
   * @returns {symbol} ID that can be passed to `removeRequestInterceptor()`
   *
   * @example
   * const id = api.addRequestInterceptor(cfg => {
   *   cfg.headers['X-Request-Id'] = crypto.randomUUID();
   *   return cfg;
   * });
   */
  addRequestInterceptor(fn) {
    return this._addInterceptor('request', fn);
  }

  /** @param {symbol} id */
  removeRequestInterceptor(id) {
    return this._removeInterceptor('request', id);
  }

  /**
   * Add a **response** interceptor. Receives and must return the `ApiResponse`.
   *
   * @param {(res: ApiResponse) => ApiResponse|Promise<ApiResponse>} fn
   * @returns {symbol}
   *
   * @example
   * api.addResponseInterceptor(res => {
   *   console.log(`[${res.status}] ${res.url}`);
   *   return res;
   * });
   */
  addResponseInterceptor(fn) {
    return this._addInterceptor('response', fn);
  }

  /** @param {symbol} id */
  removeResponseInterceptor(id) {
    return this._removeInterceptor('response', id);
  }

  /**
   * Add an **error** interceptor. Receives an `ApiError`.
   * - Return a non-Error value to recover (becomes the resolved response).
   * - Return / re-throw an error to propagate it.
   * - Return `undefined` to pass the error unchanged to the next interceptor.
   *
   * @param {(err: ApiError) => any|Promise<any>} fn
   * @returns {symbol}
   *
   * @example
   * api.addErrorInterceptor(async err => {
   *   if (err.status === 401) {
   *     const token = await auth.refresh();
   *     api.setAuthToken(token);
   *     return api.request(err.method, err.url); // retry
   *   }
   * });
   */
  addErrorInterceptor(fn) {
    return this._addInterceptor('error', fn);
  }

  /** @param {symbol} id */
  removeErrorInterceptor(id) {
    return this._removeInterceptor('error', id);
  }

  // ── Fork ───────────────────────────────────────────────────────────────────

  /**
   * Create a child instance that **inherits** all headers and interceptors from this
   * instance. Useful for scoped clients (e.g. one per API domain or user role).
   * Changes to the child do not affect the parent.
   *
   * @param {string|ApiHandlerOptions & { baseURL?: string }} [overrides]
   * @returns {ApiHandler}
   *
   * @example
   * const adminApi = api.fork({ baseURL: '/admin', headers: { 'X-Role': 'admin' } });
   */
  fork(overrides = {}) {
    const opts = typeof overrides === 'string' ? { baseURL: overrides } : overrides;

    const child = new ApiHandler(opts.baseURL ?? this.baseURL, {
      timeout:      opts.timeout      ?? this._timeout,
      errorHandler: opts.errorHandler ?? this._errorHandler,
      credentials:  opts.credentials  ?? this._credentials,
      mode:         opts.mode         ?? this._mode,
      json: false,  // we'll copy headers manually
    });

    // Inherit headers, then apply overrides
    this._headers.forEach(({ name, value }) => child.setHeader(name, value));
    if (opts.headers) {
      Object.entries(opts.headers).forEach(([k, v]) => child.setHeader(k, v));
    }

    // Shallow-copy interceptor arrays so child can add/remove independently
    child._interceptors.request  = [...this._interceptors.request];
    child._interceptors.response = [...this._interceptors.response];
    child._interceptors.error    = [...this._interceptors.error];

    return child;
  }

  // ── Core request ───────────────────────────────────────────────────────────

  /**
   * The single entry point for all HTTP requests.
   *
   * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'|'HEAD'|'OPTIONS'|string} method
   * @param {string} path  - Absolute URL or path relative to `baseURL`
   * @param {RequestOptions} [options={}]
   * @returns {Promise<ApiResponse>}
   */
  async request(method, path, options = {}) {
    const {
      data,
      params,
      headers: callHeaders,
      timeout: callTimeout,
      signal: externalSignal,
      skipInterceptors = false,
      interceptors: callInterceptors = {},
      credentials = this._credentials,
      mode = this._mode,
      ...restFetchOpts
    } = options;

    const url = this._buildURL(path, params);

    // ── Merge headers ────────────────────────────────────────────────────────
    // Instance defaults first, then call-level (null = remove that header)
    const mergedHeaders = { ...this.getHeaders() };
    if (callHeaders) {
      Object.entries(callHeaders).forEach(([k, v]) => {
        if (v === null) {
          // Remove any casing variant
          const lower = k.toLowerCase();
          Object.keys(mergedHeaders).forEach(h => {
            if (h.toLowerCase() === lower) delete mergedHeaders[h];
          });
        } else {
          mergedHeaders[k] = v;
        }
      });
    }

    // ── Serialize body ───────────────────────────────────────────────────────
    let body;
    if (data !== undefined && data !== null) {
      if (
        data instanceof FormData ||
        data instanceof Blob ||
        data instanceof URLSearchParams ||
        data instanceof ArrayBuffer ||
        ArrayBuffer.isView(data) ||
        typeof data === 'string'
      ) {
        body = data;
        // FormData: let the browser set Content-Type (includes boundary)
        if (data instanceof FormData) {
          Object.keys(mergedHeaders).forEach(h => {
            if (h.toLowerCase() === 'content-type') delete mergedHeaders[h];
          });
        }
      } else {
        body = JSON.stringify(data);
      }
    }

    // ── Build config for interceptors ────────────────────────────────────────
    /** @type {RequestConfig} */
    let config = {
      url,
      method: method.toUpperCase(),
      headers: mergedHeaders,
      ...(body !== undefined ? { body } : {}),
      ...(credentials !== undefined ? { credentials } : {}),
      ...(mode !== undefined ? { mode } : {}),
      ...restFetchOpts,
    };

    // ── Request interceptors ─────────────────────────────────────────────────
    const reqChain = [
      ...(skipInterceptors ? [] : this._interceptors.request),
      ...(callInterceptors.request?.map(fn => ({ fn })) ?? []),
    ];
    config = await this._pipeline(reqChain, config);

    // ── Timeout / AbortController ────────────────────────────────────────────
    const timeout = callTimeout ?? this._timeout;
    let timeoutId = null;
    let signal    = externalSignal ?? null;

    if (timeout > 0) {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), timeout);

      if (externalSignal) {
        if (typeof AbortSignal.any === 'function') {
          signal = AbortSignal.any([externalSignal, controller.signal]);
        } else {
          const combined = new AbortController();
          const onAbort  = () => combined.abort();
          externalSignal.addEventListener('abort', onAbort, { once: true });
          controller.signal.addEventListener('abort', onAbort, { once: true });
          signal = combined.signal;
        }
      } else {
        signal = controller.signal;
      }
    }

    // ── Fetch ────────────────────────────────────────────────────────────────
    try {
      const { url: reqUrl, method: reqMethod, headers, body: reqBody, ...fetchRest } = config;

      const response = await fetch(reqUrl, {
        method:  reqMethod,
        headers,
        ...(reqBody !== undefined ? { body: reqBody } : {}),
        ...(signal ? { signal } : {}),
        ...fetchRest,
      });

      if (timeoutId) clearTimeout(timeoutId);

      // ── Parse response body ────────────────────────────────────────────────
      let responseData = null;
      if (reqMethod !== 'HEAD') {
        const ct = response.headers.get('content-type') ?? '';
        if (ct.includes('application/json')) {
          responseData = await response.json();
        } else if (ct.includes('text/')) {
          responseData = await response.text();
        } else {
          responseData = await response.blob();
        }
      }

      // ── Throw on non-2xx ───────────────────────────────────────────────────
      if (!response.ok) {
        throw new ApiError(
          `${reqMethod} ${reqUrl} → ${response.status} ${response.statusText}`,
          {
            status:     response.status,
            statusText: response.statusText,
            data:       responseData,
            headers:    Object.fromEntries(response.headers),
            url:        reqUrl,
            method:     reqMethod,
          }
        );
      }

      // ── Build result ───────────────────────────────────────────────────────
      /** @type {ApiResponse} */
      let result = {
        data:       responseData,
        status:     response.status,
        statusText: response.statusText,
        headers:    Object.fromEntries(response.headers),
        url:        reqUrl,
        ok:         true,
      };

      // ── Response interceptors ──────────────────────────────────────────────
      const resChain = [
        ...(skipInterceptors ? [] : this._interceptors.response),
        ...(callInterceptors.response?.map(fn => ({ fn })) ?? []),
      ];
      result = await this._pipeline(resChain, result);

      return result;

    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);

      // ── Normalise to ApiError ───────────────────────────────────────────────
      let apiError;
      if (err instanceof ApiError) {
        apiError = err;
      } else if (err.name === 'AbortError') {
        apiError = new ApiError(
          timeout > 0 ? `Request timed out after ${timeout}ms` : 'Request was aborted',
          { url: config.url, method: config.method, isTimeout: timeout > 0 }
        );
      } else {
        apiError = new ApiError(err.message || 'Network error', {
          url: config.url, method: config.method, isNetworkError: true,
        });
      }

      // ── Error interceptors ─────────────────────────────────────────────────
      const errChain = [
        ...(skipInterceptors ? [] : this._interceptors.error),
        ...(callInterceptors.error?.map(fn => ({ fn })) ?? []),
      ];

      if (errChain.length > 0) {
        try {
          const result = await this._pipeline(errChain, apiError);
          // If an interceptor returned a non-Error, treat it as a recovered response
          if (!(result instanceof Error)) return result;
          apiError = result;
        } catch (innerErr) {
          apiError = innerErr instanceof ApiError ? innerErr : apiError;
        }
      }

      // ── Delegate to error handler registry ────────────────────────────────
      if (this._errorHandler) {
        return await this._errorHandler.handle(apiError);
      }

      throw apiError;
    }
  }

  // ── HTTP method shortcuts ───────────────────────────────────────────────────

  /**
   * @param {string} path
   * @param {Omit<RequestOptions,'data'>} [opts]
   * @returns {Promise<ApiResponse>}
   */
  get(path, opts = {}) {
    return this.request('GET', path, opts);
  }

  /**
   * @param {string} path
   * @param {any} [data]
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  post(path, data, opts = {}) {
    return this.request('POST', path, { ...opts, data });
  }

  /**
   * @param {string} path
   * @param {any} [data]
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  put(path, data, opts = {}) {
    return this.request('PUT', path, { ...opts, data });
  }

  /**
   * @param {string} path
   * @param {any} [data]
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  patch(path, data, opts = {}) {
    return this.request('PATCH', path, { ...opts, data });
  }

  /**
   * @param {string} path
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  delete(path, opts = {}) {
    return this.request('DELETE', path, opts);
  }

  /**
   * Returns only headers (no body is parsed).
   * @param {string} path
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  head(path, opts = {}) {
    return this.request('HEAD', path, opts);
  }

  /**
   * @param {string} path
   * @param {RequestOptions} [opts]
   * @returns {Promise<ApiResponse>}
   */
  options(path, opts = {}) {
    return this.request('OPTIONS', path, opts);
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  /** @param {'request'|'response'|'error'} type  @param {Function} fn  @returns {symbol} */
  _addInterceptor(type, fn) {
    const id = Symbol('interceptor');
    this._interceptors[type].push({ id, fn });
    return id;
  }

  /** @param {'request'|'response'|'error'} type  @param {symbol} id  @returns {this} */
  _removeInterceptor(type, id) {
    this._interceptors[type] = this._interceptors[type].filter(i => i.id !== id);
    return this;
  }

  /**
   * Run `value` through a chain of `{ fn }` objects.
   * Each fn receives the current value; if it returns non-undefined, that becomes
   * the new value for the next fn in the chain.
   * @template T
   * @param {Array<{fn: Function}>} chain
   * @param {T} value
   * @returns {Promise<T>}
   */
  async _pipeline(chain, value) {
    let current = value;
    for (const { fn } of chain) {
      const next = await fn(current);
      if (next !== undefined) current = next;
    }
    return current;
  }

  /**
   * Build a full URL from a path and optional query params object.
   * @param {string} path
   * @param {Record<string, any>} [params]
   * @returns {string}
   */
  _buildURL(path, params) {
    const isAbsolute = /^https?:\/\//i.test(path);
    let url = isAbsolute ? path : `${this.baseURL}/${path.replace(/^\/+/, '')}`;

    if (params && typeof params === 'object') {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val === null || val === undefined) return;
        if (Array.isArray(val)) {
          val.forEach(v => qs.append(key, v));
        } else {
          qs.append(key, val);
        }
      });
      const str = qs.toString();
      if (str) url += (url.includes('?') ? '&' : '?') + str;
    }

    return url;
  }
}

// ---------------------------------------------------------------------------
// Default instance
// ---------------------------------------------------------------------------

/**
 * Ready-to-use default `ApiHandler` instance.
 * Configure it at app startup:
 *
 * @example
 * import { api } from './api-handler.js';
 * api.baseURL = 'https://api.example.com';
 * api.setAuthToken(localStorage.getItem('token'));
 *
 * @type {ApiHandler}
 */
export const api = new ApiHandler();

// Re-export error types so consumers only need one import
export { ApiError, ApiErrorHandler } from './api-error-handler.js';
