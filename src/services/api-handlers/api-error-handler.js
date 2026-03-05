/**
 * @file api-error-handler.js
 * Extensible HTTP error handling registry.
 * Register handlers by status code, status range, or error type.
 */

// ---------------------------------------------------------------------------
// ApiError
// ---------------------------------------------------------------------------

/**
 * A structured error thrown by ApiHandler for any non-2xx or network failure.
 *
 * @property {number|null}  status         - HTTP status code, or null for network errors
 * @property {string}       statusText     - HTTP status text
 * @property {any}          data           - Parsed response body (JSON / text / Blob)
 * @property {Record<string,string>} headers - Response headers
 * @property {string}       url            - Final request URL
 * @property {string}       method         - HTTP method used
 * @property {boolean}      isTimeout      - True when the request timed out
 * @property {boolean}      isNetworkError - True for connectivity/DNS failures
 */
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{
   *   status?:         number|null,
   *   statusText?:     string,
   *   data?:           any,
   *   headers?:        Record<string,string>,
   *   url?:            string,
   *   method?:         string,
   *   isTimeout?:      boolean,
   *   isNetworkError?: boolean,
   * }} [context]
   */
  constructor(message, context = {}) {
    super(message);
    this.name = 'ApiError';
    this.status        = context.status        ?? null;
    this.statusText    = context.statusText    ?? '';
    this.data          = context.data          ?? null;
    this.headers       = context.headers       ?? {};
    this.url           = context.url           ?? '';
    this.method        = context.method        ?? '';
    this.isTimeout     = context.isTimeout     ?? false;
    this.isNetworkError = context.isNetworkError ?? false;

    // Maintain proper prototype chain in transpiled environments
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /** @returns {boolean} True for 4xx status codes */
  isClientError() {
    return this.status !== null && this.status >= 400 && this.status < 500;
  }

  /** @returns {boolean} True for 5xx status codes */
  isServerError() {
    return this.status !== null && this.status >= 500;
  }

  /** @returns {boolean} True for 401 / 403 */
  isAuthError() {
    return this.status === 401 || this.status === 403;
  }

  /** @returns {boolean} True when request was cancelled by the caller */
  isAborted() {
    return this.name === 'AbortError' || (!this.isTimeout && !this.isNetworkError && this.status === null);
  }
}

// ---------------------------------------------------------------------------
// ApiErrorHandler
// ---------------------------------------------------------------------------

/**
 * Registry that maps HTTP errors to handler functions.
 *
 * Handlers are resolved in priority order:
 *   1. Exact status code  (e.g. 404)
 *   2. Status range       (e.g. 400–499)
 *   3. Named type         (e.g. 'ApiError', 'NetworkError')
 *   4. Global fallback    (.onAny())
 *   5. Re-throw           (if nothing matches)
 *
 * @example
 * const handler = new ApiErrorHandler()
 *   .on(401, () => auth.refresh())
 *   .onRange(500, 599, err => notify('Server error', err.status))
 *   .onAny(err => console.error(err));
 */
export class ApiErrorHandler {
  constructor() {
    /** @type {Map<number, (err: ApiError) => any>} */
    this._exact = new Map();

    /** @type {Array<{ from: number, to: number, handler: (err: ApiError) => any }>} */
    this._ranges = [];

    /** @type {Map<string, (err: ApiError) => any>} */
    this._named = new Map();

    /** @type {((err: ApiError) => any)|null} */
    this._global = null;
  }

  // ---- Registration ---------------------------------------------------------

  /**
   * Register a handler for an exact HTTP status code.
   * @param {number} status
   * @param {(err: ApiError) => any} handler
   * @returns {this}
   */
  on(status, handler) {
    this._exact.set(status, handler);
    return this;
  }

  /**
   * Register a handler for a range of HTTP status codes (inclusive).
   * @param {number} from
   * @param {number} to
   * @param {(err: ApiError) => any} handler
   * @returns {this}
   */
  onRange(from, to, handler) {
    this._ranges.push({ from, to, handler });
    return this;
  }

  /**
   * Register a handler matched by `error.name` (e.g. `'ApiError'`, `'TypeError'`).
   * Useful for network failures or custom error subclasses.
   * @param {string} name
   * @param {(err: Error) => any} handler
   * @returns {this}
   */
  onType(name, handler) {
    this._named.set(name, handler);
    return this;
  }

  /**
   * Register a global fallback handler called when no other handler matches.
   * @param {(err: ApiError) => any} handler
   * @returns {this}
   */
  onAny(handler) {
    this._global = handler;
    return this;
  }

  // ---- Removal --------------------------------------------------------------

  /**
   * Remove a handler registered with `.on()` or `.onType()`.
   * @param {number|string} key - Status code or error type name
   * @returns {this}
   */
  off(key) {
    if (typeof key === 'number') {
      this._exact.delete(key);
    } else {
      this._named.delete(key);
    }
    return this;
  }

  /**
   * Remove all range handlers for a specific range.
   * @param {number} from
   * @param {number} to
   * @returns {this}
   */
  offRange(from, to) {
    this._ranges = this._ranges.filter(r => !(r.from === from && r.to === to));
    return this;
  }

  /** Remove every registered handler and the global fallback. */
  clear() {
    this._exact.clear();
    this._ranges = [];
    this._named.clear();
    this._global = null;
    return this;
  }

  // ---- Dispatch -------------------------------------------------------------

  /**
   * Dispatch an error through the registry.
   * Returns whatever the matched handler returns.
   * Re-throws if no handler matched.
   *
   * @param {ApiError|Error} error
   * @returns {Promise<any>}
   */
  async handle(error) {
    // 1. Exact status
    if (error.status !== null && error.status !== undefined) {
      if (this._exact.has(error.status)) {
        return await this._exact.get(error.status)(error);
      }

      // 2. Range (first match wins)
      for (const { from, to, handler } of this._ranges) {
        if (error.status >= from && error.status <= to) {
          return await handler(error);
        }
      }
    }

    // 3. Named type
    if (this._named.has(error.name)) {
      return await this._named.get(error.name)(error);
    }

    // 4. Global fallback
    if (this._global) {
      return await this._global(error);
    }

    // 5. Re-throw
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Shared default instance (can be imported and configured globally)
// ---------------------------------------------------------------------------

/** @type {ApiErrorHandler} */
export const errorHandler = new ApiErrorHandler();
