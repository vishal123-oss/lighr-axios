
/**
 * Axios Browser Bundle
 * Generated: 2026-03-12T15:09:33.524Z
 * 
 * This is a browser-compatible bundle of the axios HTTP client library.
 * It includes support for:
 * - All HTTP methods (GET, POST, PUT, PATCH, DELETE, etc.)
 * - Request/Response interceptors
 * - Request cancellation (CancelToken and AbortController)
 * - Request/Response transforms
 * - Custom headers and configuration
 * - Timeout handling
 */

(function(global) {
  'use strict';

  // ============================================
  // CORE MODULES
  // ============================================

  // Cancel module
  'use strict';

/**
 * Cancel Class
 * 
 * A Cancel is an object that is thrown when an operation is cancelled.
 * It includes a message explaining why the operation was cancelled.
 */

function Cancel(message) {
  this.message = message;
}

Cancel.prototype.toString = function toString() {
  return 'Cancel' + (this.message ? ': ' + this.message : '');
};

Cancel.prototype.__CANCEL__ = true;

/**
 * Check if value is a Cancel
 * 
 * @param {*} value - Value to check
 * @returns {boolean} - True if value is a Cancel
 */
function isCancel(value) {
  return !!(value && value.__CANCEL__);
}


    const Cancel = {
      Cancel: Cancel,
      isCancel: isCancel
    };
  


  // CancelToken module
  'use strict';



/**
 * CancelToken Class
 * 
 * A CancelToken is an object that can be used to request cancellation of an operation.
 * It provides a way to cancel one or more requests.
 * 
 * Usage:
 * 
 * // Create a cancel token
 * const source = CancelToken.source();
 * 
 * // Pass the token to the request
 * axios.get('/api/data', {
 *   cancelToken: source.token
 * });
 * 
 * // Cancel the request
 * source.cancel('Operation cancelled by user');
 * 
 * Or with AbortController:
 * 
 * const controller = new AbortController();
 * axios.get('/api/data', {
 *   signal: controller.signal
 * });
 * controller.abort();
 */

function CancelToken(executor) {
  if (typeof executor !== 'function') {
    throw new TypeError('executor must be a function.');
  }

  var resolvePromise;
  var token = this;

  // Create a promise that resolves when cancellation is requested
  this.promise = new Promise(function promiseExecutor(resolve) {
    resolvePromise = resolve;
  });

  // Expose the abort function
  this.abort = function abort(message) {
    if (token.reason) {
      // Cancellation has already been requested
      return;
    }

    token.reason = new Cancel(message);
    resolvePromise(token.reason);
  };

  executor(function cancel(message) {
    token.abort(message);
  });
}

/**
 * Throws a Cancel if cancellation has been requested
 */
CancelToken.prototype.throwIfRequested = function throwIfRequested() {
  if (this.reason) {
    throw this.reason;
  }
};

/**
 * Returns an object that contains a new CancelToken and a function that cancels it
 * This is a convenience method for creating cancel tokens
 * 
 * @returns {Object} - { token, cancel }
 */
CancelToken.source = function source() {
  var cancel;
  var token = new CancelToken(function executor(c) {
    cancel = c;
  });

  return {
    token: token,
    cancel: cancel
  };
};

module.exports = CancelToken;

  
  // Utils module
  'use strict';

const toString = Object.prototype.toString;

function isArray(val) {
  return toString.call(val) === '[object Array]';
}

function isObject(val) {
  return val !== null && typeof val === 'object';
}

function isFunction(val) {
  return toString.call(val) === '[object Function]';
}

function isString(val) {
  return typeof val === 'string';
}

function isAbsoluteURL(url) {
  // A URL is considered absolute if it begins with "http://" or "https://"
  return /^([a-z][a-z\d+\-.]*:)?\/\//i.test(url);
}

function combineURLs(baseURL, relativeURL) {
  return relativeURL
    ? baseURL.replace(/\/+$/, '') + '/' + relativeURL.replace(/^\/+/, '')
    : baseURL;
}

function extend(a, b, thisArg) {
  Object.keys(b).forEach(key => {
    const val = b[key];
    if (thisArg && typeof val === 'function') {
      a[key] = val.bind(thisArg);
    } else {
      a[key] = val;
    }
  });
  return a;
}

function merge(/* obj1, obj2, obj3, ... */) {
  const result = {};
  function assignValue(val, key) {
    if (isObject(result[key]) && isObject(val)) {
      result[key] = merge(result[key], val);
    } else {
      result[key] = val;
    }
  }

  for (let i = 0, l = arguments.length; i < l; i++) {
    forEach(arguments[i], assignValue);
  }
  return result;
}

function forEach(obj, fn) {
  if (obj === null || typeof obj === 'undefined') {
    return;
  }

  if (typeof obj !== 'object') {
    obj = [obj];
  }

  if (isArray(obj)) {
    for (let i = 0, l = obj.length; i < l; i++) {
      fn.call(null, obj[i], i, obj);
    }
  } else {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        fn.call(null, obj[key], key, obj);
      }
    }
  }
}

module.exports = {
  isArray,
  isObject,
  isFunction,
  isString,
  isAbsoluteURL,
  combineURLs,
  extend,
  merge,
  forEach
};


  
  // Environment detection
  'use strict';

/**
 * Environment Detection Utility
 * Automatically detects the current runtime environment
 * and provides utilities for isomorphic code
 */

const env = {
  // Check if running in Node.js
  isNode: (function() {
    return typeof process !== 'undefined' && 
           Object.prototype.toString.call(process) === '[object process]';
  })(),

  // Check if running in a browser
  isBrowser: (function() {
    return typeof window !== 'undefined' && 
           typeof window.document !== 'undefined';
  })(),

  // Check if XMLHttpRequest is available
  hasXHR: (function() {
    return typeof XMLHttpRequest !== 'undefined';
  })(),

  // Check if fetch API is available
  hasFetch: (function() {
    return typeof fetch !== 'undefined';
  })(),

  // Check if running in a Web Worker
  isWebWorker: (function() {
    return typeof WorkerGlobalScope !== 'undefined' && 
           self instanceof WorkerGlobalScope;
  })(),

  // Check if running in a Service Worker
  isServiceWorker: (function() {
    return typeof ServiceWorkerGlobalScope !== 'undefined';
  })(),

  // Get the current environment name
  getEnvironment: function() {
    if (this.isNode) {
      return 'node';
    }
    if (this.isWebWorker) {
      return 'webworker';
    }
    if (this.isServiceWorker) {
      return 'serviceworker';
    }
    if (this.isBrowser) {
      return 'browser';
    }
    return 'unknown';
  },

  // Get the appropriate adapter based on environment
  getAdapter: function() {
    if (this.isNode) {
      return require('../adapters/http');
    }
    if (this.hasXHR) {
      return require('../adapters/xhr');
    }
    throw new Error('No suitable adapter found for the current environment: ' + this.getEnvironment());
  },

  // Log environment info (useful for debugging)
  info: function() {
    return {
      environment: this.getEnvironment(),
      isNode: this.isNode,
      isBrowser: this.isBrowser,
      hasXHR: this.hasXHR,
      hasFetch: this.hasFetch,
      isWebWorker: this.isWebWorker,
      isServiceWorker: this.isServiceWorker
    };
  }
};

const env = env;

  
  // MergeConfig module
  'use strict';

const utils = require('./utils');

/**
 * Merge Configuration Utility
 * 
 * This module provides a sophisticated configuration merging system that handles
 * the priority order: request config > instance defaults > library defaults
 * 
 * Key features:
 * 1. Deep merging of objects
 * 2. Special handling for headers (merge by method)
 * 3. Special handling for transform functions (concatenate arrays)
 * 4. Override behavior for simple values (timeout, baseURL, etc.)
 * 5. Preserve default values when not overridden
 */

/**
 * Config keys that should be merged (deep merge)
 * For these keys, the values from both defaults and config are merged
 */
const mergeDeepPropertiesKeys = [
  'headers',
  'transitional'
];

/**
 * Config keys that require special handling
 * These are not simply overridden but have custom merge logic
 */
const defaultToConfigValueKeys = [
  'transformRequest',
  'transformResponse'
];

/**
 * Config keys that are directly copied from defaults if not in config
 * These are the "default" values that can be overridden
 */
const valueFromConfig2Keys = [
  'url',
  'method',
  'data'
];

/**
 * Config keys that are directly merged from both sources
 */
const mergeKeys = [
  'params',
  'auth'
];

/**
 * Deep merge two objects
 * 
 * @param {*} target - Target value
 * @param {*} source - Source value
 * @returns {*} - Merged value
 */
function deepMerge(target, source) {
  if (utils.isObject(target) && utils.isObject(source)) {
    const result = utils.merge({}, target);
    for (const key in source) {
      if (source.hasOwnProperty(key)) {
        if (utils.isObject(source[key]) && !utils.isArray(source[key])) {
          result[key] = deepMerge(target[key], source[key]);
        } else {
          result[key] = source[key];
        }
      }
    }
    return result;
  }
  return source !== undefined ? source : target;
}

/**
 * Merge configuration with defaults
 * 
 * This function implements the priority order:
 * 1. Request config (highest priority)
 * 2. Instance defaults
 * 3. Library defaults (lowest priority)
 * 
 * @param {Object} config1 - Default configuration (lower priority)
 * @param {Object} config2 - Request configuration (higher priority)
 * @returns {Object} - Merged configuration
 */
function mergeConfig(config1, config2) {
  // Handle undefined configs
  config1 = config1 || {};
  config2 = config2 || {};
  
  const config = {};
  
  /**
   * Step 1: Handle deep merge properties
   * These properties should be merged recursively
   */
  utils.forEach(mergeDeepPropertiesKeys, function(key) {
    if (config2[key] !== undefined) {
      if (utils.isObject(config2[key])) {
        config[key] = deepMerge(config1[key], config2[key]);
      } else {
        config[key] = config2[key];
      }
    } else if (config1[key] !== undefined) {
      config[key] = deepMerge({}, config1[key]);
    }
  });
  
  /**
   * Step 2: Handle special merge properties
   * transformRequest and transformResponse are arrays that should be concatenated
   */
  utils.forEach(defaultToConfigValueKeys, function(key) {
    if (config2[key] !== undefined) {
      // Use config2's value (override)
      if (utils.isFunction(config2[key])) {
        config[key] = [config2[key]];
      } else if (utils.isArray(config2[key])) {
        config[key] = config2[key];
      } else {
        config[key] = config2[key];
      }
    } else if (config1[key] !== undefined) {
      // Use config1's value as default
      if (utils.isArray(config1[key])) {
        config[key] = config1[key].slice();
      } else {
        config[key] = config1[key];
      }
    }
  });
  
  /**
   * Step 3: Handle value from config2 (override behavior)
   * These keys take the value from config2 if present, otherwise from config1
   */
  utils.forEach(valueFromConfig2Keys, function(key) {
    if (config2[key] !== undefined) {
      config[key] = config2[key];
    } else if (config1[key] !== undefined) {
      config[key] = config1[key];
    }
  });
  
  /**
   * Step 4: Handle merge keys
   * These are merged as plain objects
   */
  utils.forEach(mergeKeys, function(key) {
    if (config2[key] !== undefined) {
      config[key] = config2[key];
    } else if (config1[key] !== undefined) {
      config[key] = config1[key];
    }
  });
  
  /**
   * Step 5: Copy remaining keys from both configs
   * These are simple override keys - config2 takes precedence
   */
  const allKeys = new Set();
  
  // Add all keys from both configs
  Object.keys(config1).forEach(function(key) {
    allKeys.add(key);
  });
  Object.keys(config2).forEach(function(key) {
    allKeys.add(key);
  });
  
  // Filter out keys we've already handled
  const remainingKeys = Array.from(allKeys).filter(function(key) {
    return mergeDeepPropertiesKeys.indexOf(key) === -1 &&
           defaultToConfigValueKeys.indexOf(key) === -1 &&
           valueFromConfig2Keys.indexOf(key) === -1 &&
           mergeKeys.indexOf(key) === -1;
  });
  
  utils.forEach(remainingKeys, function(key) {
    if (config2[key] !== undefined) {
      config[key] = config2[key];
    } else if (config1[key] !== undefined) {
      config[key] = config1[key];
    }
  });
  
  return config;
}

/**
 * Merge headers with special handling
 * 
 * Headers are merged in a special way:
 * 1. Common headers apply to all methods
 * 2. Method-specific headers override common headers
 * 3. Request headers override all
 * 
 * @param {Object} defaultHeaders - Default headers from instance
 * @param {Object} requestHeaders - Headers from request config
 * @param {string} method - HTTP method (get, post, etc.)
 * @returns {Object} - Merged headers
 */
function mergeHeaders(defaultHeaders, requestHeaders, method) {
  const headers = {};
  
  // Start with common headers from defaults
  if (defaultHeaders && defaultHeaders.common) {
    utils.forEach(defaultHeaders.common, function(value, key) {
      headers[key] = value;
    });
  }
  
  // Add method-specific headers from defaults
  if (method && defaultHeaders && defaultHeaders[method]) {
    utils.forEach(defaultHeaders[method], function(value, key) {
      headers[key] = value;
    });
  }
  
  // Add headers from request config (highest priority)
  if (requestHeaders) {
    utils.forEach(requestHeaders, function(value, key) {
      // Skip reserved keys
      if (key !== 'common' && key !== 'delete' && key !== 'get' && 
          key !== 'head' && key !== 'post' && key !== 'put' && 
          key !== 'patch' && key !== 'options') {
        headers[key] = value;
      }
    });
  }
  
  return headers;
}

module.exports = {
  mergeConfig: mergeConfig,
  mergeHeaders: mergeHeaders,
  deepMerge: deepMerge
};

  
  // InterceptorManager module
  'use strict';

/**
 * InterceptorManager - Manages request and response interceptors
 * 
 * Interceptors allow you to modify requests before they are sent
 * and responses before they are processed by your application.
 * 
 * Request interceptors execute in LIFO (Last In First Out) order
 * Response interceptors execute in FIFO (First In First Out) order
 * 
 * @example
 * // Add a request interceptor
 * const id = axios.interceptors.request.use(
 *   config => { config.headers.Auth = 'token'; return config; },
 *   error => Promise.reject(error)
 * );
 * 
 * // Remove interceptor
 * axios.interceptors.request.eject(id);
 */

const utils = require('../helpers/utils');

function InterceptorManager() {
  /**
   * Array of interceptor handlers
   * Each handler contains { fulfilled, rejected, synchronous, runWhen }
   */
  this.handlers = [];
}

/**
 * Add a new interceptor to the stack
 * 
 * @param {Function} fulfilled - Function to call when the promise is resolved
 * @param {Function} rejected - Function to call when the promise is rejected
 * @param {Object} options - Additional options (synchronous, runWhen)
 * @returns {Number} - The ID of the interceptor (used for ejection)
 */
InterceptorManager.prototype.use = function use(fulfilled, rejected, options) {
  this.handlers.push({
    fulfilled: fulfilled,
    rejected: rejected,
    synchronous: options ? options.synchronous : false,
    runWhen: options ? options.runWhen : null
  });
  return this.handlers.length - 1;
};

/**
 * Remove an interceptor from the stack
 * 
 * @param {Number} id - The ID of the interceptor to remove
 */
InterceptorManager.prototype.eject = function eject(id) {
  if (this.handlers[id]) {
    this.handlers[id] = null;
  }
};

/**
 * Clear all interceptors from the stack
 */
InterceptorManager.prototype.clear = function clear() {
  this.handlers = [];
};

/**
 * Iterate over all interceptors
 * 
 * @param {Function} fn - Function to call for each interceptor
 */
InterceptorManager.prototype.forEach = function forEach(fn) {
  utils.forEach(this.handlers, function(h) {
    if (h !== null) {
      fn(h);
    }
  });
};

/**
 * Get the count of active interceptors
 * 
 * @returns {Number} - Number of active interceptors
 */
InterceptorManager.prototype.count = function count() {
  return this.handlers.filter(function(h) {
    return h !== null;
  }).length;
};

const InterceptorManager = InterceptorManager;


  
  // XHR Adapter module
  'use strict';



module.exports = function xhrAdapter(config) {
  return new Promise(function dispatchXhrRequest(resolve, reject) {
    let requestData = config.data;
    const requestHeaders = config.headers || {};

    let request = new XMLHttpRequest();
    let aborted = false;

    function done() {
      request = null;
    }

    // Parse response headers into an object
    function parseResponseHeaders(headers) {
      const parsed = {};
      if (!headers) {
        return parsed;
      }
      headers.split('\n').forEach(function(line) {
        const i = line.indexOf(':');
        const key = line.substr(0, i).trim().toLowerCase();
        const val = line.substr(i + 1).trim();
        if (key) {
          parsed[key] = val;
        }
      });
      return parsed;
    }

    request.open(config.method.toUpperCase(), config.url, true);

    // Set timeout
    request.timeout = config.timeout || 0;

    // Set response type
    request.responseType = config.responseType || '';

    // Set request headers
    Object.keys(requestHeaders).forEach(function(key) {
      if (requestData === undefined && key.toLowerCase() === 'content-type') {
        // Remove Content-Type if data is undefined
        delete requestHeaders[key];
      } else {
        try {
          request.setRequestHeader(key, requestHeaders[key]);
        } catch (e) {
          console.warn('Failed to set header:', key);
        }
      }
    });

    // Handle ready state change
    request.onreadystatechange = function() {
      if (!request || request.readyState !== 4) {
        return;
      }

      const responseHeaders = parseResponseHeaders(request.getAllResponseHeaders());
      const responseData = request.response || request.responseText;

      const response = {
        data: responseData,
        status: request.status,
        statusText: request.statusText,
        headers: responseHeaders,
        config: config,
        request: request
      };

      done();

      if (response.status >= 200 && response.status < 300) {
        resolve(response);
      } else {
        const error = new Error('Request failed with status code ' + response.status);
        error.config = config;
        error.response = response;
        reject(error);
      }
    };

    // Handle timeout
    request.ontimeout = function() {
      if (aborted) return;
      const error = new Error('Timeout of ' + config.timeout + 'ms exceeded');
      error.code = 'ECONNABORTED';
      error.config = config;
      done();
      reject(error);
    };

    // Handle network error
    request.onerror = function() {
      if (aborted) return;
      const error = new Error('Network Error');
      error.config = config;
      done();
      reject(error);
    };

    // Handle abort
    request.onabort = function() {
      if (!request || aborted) {
        return;
      }
      const error = new Error('Request aborted');
      error.code = 'ECONNABORTED';
      error.config = config;
      done();
      reject(error);
    };

    // Handle cancellation via CancelToken
    if (config.cancelToken) {
      config.cancelToken.promise.then(function onCancel(cancel) {
        if (!request) {
          return;
        }
        aborted = true;
        request.abort();
        reject(cancel);
      });
    }

    // Handle cancellation via AbortController signal
    if (config.signal) {
      config.signal.addEventListener('abort', function onAbort() {
        if (!request || aborted) {
          return;
        }
        aborted = true;
        request.abort();
        reject(new Cancel('Request aborted'));
      });

      // If already aborted, abort immediately
      if (config.signal.aborted) {
        aborted = true;
        request.abort();
        reject(new Cancel('Request aborted'));
      }
    }

    // Send request
    if (requestData === undefined) {
      requestData = null;
    }

    request.send(requestData);
  });
};

  
  // DispatchRequest module
  'use strict';

const utils = require('../helpers/utils');

/**
 * Dispatch Request
 * 
 * This function is responsible for:
 * 1. Transforming request data (via transformRequest)
 * 2. Calling the adapter to make the actual HTTP request
 * 3. Transforming response data (via transformResponse)
 * 
 * Transform functions allow modification of request/response data
 * before it's sent/received.
 */

/**
 * Transform data using an array of transform functions
 * 
 * @param {*} data - Data to transform
 * @param {Object} headers - Headers object (can be modified)
 * @param {Array|Function} transforms - Transform function(s)
 * @returns {*} - Transformed data
 */
function transformData(data, headers, transforms) {
  if (!transforms) {
    return data;
  }
  
  // Normalize to array
  if (!utils.isArray(transforms)) {
    transforms = [transforms];
  }
  
  // Apply each transform function
  utils.forEach(transforms, function(transform) {
    if (utils.isFunction(transform)) {
      data = transform(data, headers);
    }
  });
  
  return data;
}

/**
 * Dispatch a request to the adapter
 * 
 * @param {Object} config - Request configuration
 * @returns {Promise} - Promise that resolves with the response
 */
function dispatchRequest(config) {
  // Get the adapter
  const adapter = config.adapter || require('../defaults').adapter;
  
  // Transform request data
  if (config.data) {
    config.data = transformData(
      config.data,
      config.headers,
      config.transformRequest
    );
  }
  
  return adapter(config).then(function(response) {
    // Transform response data
    response.data = transformData(
      response.data,
      response.headers,
      config.transformResponse
    );
    
    return response;
  }, function(reason) {
    // Transform error response data if available
    if (reason && reason.response) {
      reason.response.data = transformData(
        reason.response.data,
        reason.response.headers,
        config.transformResponse
      );
    }
    
    return Promise.reject(reason);
  });
}

const dispatchRequest = dispatchRequest;


  
  // Axios module
  'use strict';






/**
 * Axios Core Class
 * 
 * This class provides the main functionality for making HTTP requests
 * with support for interceptors, request/response transformation, and
 * configuration merging.
 * 
 * DEFAULTS PRIORITY ORDER:
 * ========================
 * 
 * 1. Library defaults (lowest priority) - Defined in lib/defaults.js
 * 2. Instance defaults - Set via axios.create({ ... }) or axios.defaults
 * 3. Request config (highest priority) - Passed to axios.get(), axios.post(), etc.
 * 
 * Example:
 *   // Library default timeout: 0
 *   const instance = axios.create({ timeout: 5000 });  // Instance default: 5000ms
 *   instance.get('/api', { timeout: 1000 });  // Request timeout: 1000ms (wins)
 * 
 * INTERCEPTOR PROMISE CHAIN:
 * ==========================
 * 
 * Initial chain: [dispatchRequest, undefined]
 * 
 * After adding interceptors:
 * 
 * Request Interceptors (LIFO order - added to FRONT via unshift):
 *   - Last added request interceptor executes FIRST
 *   - Each interceptor wraps the next in the chain
 * 
 * [reqInterceptor2.fulfilled, reqInterceptor2.rejected]  <- Added last, runs first
 * [reqInterceptor1.fulfilled, reqInterceptor1.rejected]  <- Added first, runs second
 * [dispatchRequest, undefined]                           <- Actual HTTP request
 * [resInterceptor1.fulfilled, resInterceptor1.rejected]  <- Added first, runs first
 * [resInterceptor2.fulfilled, resInterceptor2.rejected]  <- Added last, runs second
 * 
 * EXECUTION ORDER:
 * ================
 * 
 * 1. Request config flows through request interceptors (LIFO - last added first)
 *    reqInterceptor2 -> reqInterceptor1 -> dispatchRequest
 * 
 * 2. dispatchRequest makes the actual HTTP call
 * 
 * 3. Response flows through response interceptors (FIFO - first added first)
 *    resInterceptor1 -> resInterceptor2
 * 
 * This design allows:
 * - Request interceptors to modify config before sending
 * - Response interceptors to transform response data
 * - Error handling at any stage in the chain
 */

function Axios(instanceConfig) {
  /**
   * Instance defaults
   * These are merged with request config when making requests
   * Can be modified directly: axios.defaults.timeout = 5000
   */
  this.defaults = instanceConfig;
  
  /**
   * Interceptor managers
   * request: Interceptors that run before the request is sent
   * response: Interceptors that run after the response is received
   */
  this.interceptors = {
    request: new InterceptorManager(),
    response: new InterceptorManager()
  };
}

/**
 * Main request method
 * 
 * @param {Object|string} configOrUrl - Request config object or URL string
 * @param {Object} config - Request config (if first arg is URL string)
 * @returns {Promise} - Promise that resolves with response
 */
Axios.prototype.request = function request(config) {
  // Support axios('url', config) syntax
  if (typeof config === 'string') {
    config = arguments[1] || {};
    config.url = arguments[0];
  } else {
    config = config || {};
  }

  /**
   * MERGE CONFIGURATION
   * ===================
   * 
   * Merge instance defaults with request config
   * Request config has higher priority and overrides defaults
   * 
   * Special handling for:
   * - headers: Deep merged with method-specific headers
   * - transformRequest/transformResponse: Override if provided
   * - timeout, baseURL, etc.: Override if provided
   */
  config = mergeConfig.mergeConfig(this.defaults, config);

  // Normalize method to lowercase
  if (config.method) {
    config.method = config.method.toLowerCase();
  } else if (this.defaults.method) {
    config.method = this.defaults.method.toLowerCase();
  } else {
    config.method = 'get';
  }

  // Handle baseURL + relative URL
  if (config.baseURL && !utils.isAbsoluteURL(config.url)) {
    config.url = utils.combineURLs(config.baseURL, config.url);
  }

  /**
   * MERGE HEADERS
   * =============
   * 
   * Headers are merged with special logic:
   * 1. Start with common headers (applied to all methods)
   * 2. Add method-specific headers
   * 3. Add request-specific headers (highest priority)
   */
  const headers = mergeConfig.mergeHeaders(
    this.defaults.headers,
    config.headers,
    config.method
  );
  config.headers = headers;

  /**
   * BUILD THE PROMISE CHAIN
   * =======================
   * 
   * The chain starts with dispatchRequest (the actual HTTP adapter).
   * Interceptors are added to the chain array in pairs: [fulfilled, rejected]
   * 
   * Chain execution uses Promise.then() which takes two arguments:
   *   promise.then(onFulfilled, onRejected)
   * 
   * We process the chain by shifting pairs and passing them to .then():
   *   promise = promise.then(chain.shift(), chain.shift())
   */
  
  // Initialize chain with the dispatch request handler
  // dispatchRequest is the core adapter that makes the actual HTTP request
  const chain = [dispatchRequest, undefined];
  
  // Start with a resolved promise containing the config
  let promise = Promise.resolve(config);

  /**
   * REQUEST INTERCEPTORS - LIFO Order
   * =================================
   * 
   * We use unshift() to add request interceptors to the FRONT of the chain.
   * This means the LAST added interceptor will be at the FRONT of the chain
   * and will execute FIRST (LIFO - Last In First Out).
   * 
   * Example: If we add interceptors in order [A, B, C]:
   *   - Chain after adding A: [A, dispatchRequest]
   *   - Chain after adding B: [B, A, dispatchRequest]  <- B runs before A
   *   - Chain after adding C: [C, B, A, dispatchRequest]  <- C runs first
   * 
   * Execution order: C -> B -> A -> dispatchRequest
   */
  this.interceptors.request.forEach(function unshiftRequestInterceptors(interceptor) {
    chain.unshift(interceptor.fulfilled, interceptor.rejected);
  });

  /**
   * RESPONSE INTERCEPTORS - FIFO Order
   * ==================================
   * 
   * We use push() to add response interceptors to the BACK of the chain.
   * This means the FIRST added interceptor will execute FIRST 
   * (FIFO - First In First Out).
   * 
   * Example: If we add interceptors in order [X, Y, Z]:
   *   - Chain after adding X: [dispatchRequest, X]
   *   - Chain after adding Y: [dispatchRequest, X, Y]  <- X runs before Y
   *   - Chain after adding Z: [dispatchRequest, X, Y, Z]  <- X runs first
   * 
   * Execution order: dispatchRequest -> X -> Y -> Z
   */
  this.interceptors.response.forEach(function pushResponseInterceptors(interceptor) {
    chain.push(interceptor.fulfilled, interceptor.rejected);
  });

  /**
   * EXECUTE THE PROMISE CHAIN
   * =========================
   * 
   * Process the chain by shifting pairs (fulfilled, rejected) and
   * chaining them with .then()
   * 
   * Each iteration:
   *   1. Shift the fulfilled handler
   *   2. Shift the rejected handler
   *   3. Chain them: promise = promise.then(fulfilled, rejected)
   * 
   * This creates a promise chain where each interceptor wraps the next.
   */
  while (chain.length) {
    promise = promise.then(chain.shift(), chain.shift());
  }

  return promise;
};

// Create shorthand methods for common HTTP methods
utils.forEach(['delete', 'get', 'head', 'options'], function(method) {
  Axios.prototype[method] = function(url, config) {
    return this.request(utils.merge(config || {}, {
      method: method,
      url: url
    }));
  };
});

utils.forEach(['post', 'put', 'patch'], function(method) {
  Axios.prototype[method] = function(url, data, config) {
    return this.request(utils.merge(config || {}, {
      method: method,
      url: url,
      data: data
    }));
  };
});

/**
 * Get the URI from a config
 * Useful for debugging and logging
 * 
 * @param {Object} config - Request config
 * @returns {string} - Full request URI
 */
Axios.prototype.getUri = function getUri(config) {
  config = mergeConfig.mergeConfig(this.defaults, config);
  
  // Handle baseURL + relative URL
  if (config.baseURL && config.url && !utils.isAbsoluteURL(config.url)) {
    return utils.combineURLs(config.baseURL, config.url);
  }
  
  return config.url || '';
};

const Axios = Axios;



  
  // Defaults module
  'use strict';


const env = require('./helpers/env');

/**
 * Default Configuration for Axios
 * 
 * This module defines the default configuration that is used when creating
 * an axios instance or making requests. These defaults can be overridden:
 * 
 * 1. Globally: By modifying axios.defaults
 * 2. Per instance: By passing config to axios.create()
 * 3. Per request: By passing config to axios.get(), axios.post(), etc.
 * 
 * Priority order (later overrides earlier):
 * 1. Library defaults (this file)
 * 2. Instance defaults (axios.create({...}))
 * 3. Request config (axios.get(url, {...}))
 */

/**
 * Default headers for all requests
 * These are merged with method-specific headers
 */
const DEFAULT_HEADERS = {
  common: {
    'Accept': 'application/json, text/plain, */*'
  }
};

/**
 * Default configuration options
 */
const defaults = {
  /**
   * The adapter to use for making HTTP requests
   * Automatically selected based on environment (Node.js or Browser)
   */
  adapter: env.getAdapter(),
  
  /**
   * Request timeout in milliseconds
   * 0 means no timeout
   */
  timeout: 0,
  
  /**
   * Base URL for relative URLs
   * If the request URL is relative, it will be prepended with baseURL
   */
  baseURL: '',
  
  /**
   * Default headers for requests
   * Structure: { common: {...}, get: {...}, post: {...}, ... }
   * - common: Applied to all requests
   * - method-specific: Applied only to that HTTP method
   */
  headers: DEFAULT_HEADERS,
  
  /**
   * Transform request data before sending
   * Can be a single function or array of functions
   */
  transformRequest: [
    function transformRequest(data, headers) {
      // If data is an object, stringify it as JSON
      if (utils.isObject(data)) {
        // Set Content-Type if not already set
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json;charset=utf-8';
        }
        return JSON.stringify(data);
      }
      return data;
    }
  ],
  
  /**
   * Transform response data after receiving
   * Can be a single function or array of functions
   */
  transformResponse: [
    function transformResponse(data) {
      // Try to parse JSON string
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          // Not valid JSON, return as-is
        }
      }
      return data;
    }
  ],
  
  /**
   * Custom parameter serializer for URL query string
   * If not provided, a default implementation is used
   */
  paramsSerializer: null,
  
  /**
   * Response type
   * Options: 'arraybuffer', 'blob', 'document', 'json', 'text', 'stream'
   */
  responseType: 'json',
  
  /**
   * Max content length for response (in bytes)
   * Only applicable in Node.js
   */
  maxContentLength: -1,
  
  /**
   * Max redirects to follow
   * Only applicable in Node.js
   */
  maxRedirects: 5,
  
  /**
   * Whether to send credentials with cross-origin requests
   * Only applicable in browser
   */
  withCredentials: false,
  
  /**
   * Custom validation function for response status
   * Return true to resolve, false to reject
   */
  validateStatus: function validateStatus(status) {
    return status >= 200 && status < 300;
  },
  
  /**
   * Custom HTTP status message for status codes
   */
  statusMessage: null,
  
  /**
   * Proxy configuration
   * Only applicable in Node.js
   */
  proxy: null,
  
  /**
   * Cancel token for request cancellation
   */
  cancelToken: null,
  
  /**
   * Signal for request cancellation (AbortController)
   */
  signal: null,
  
  /**
   * Whether to decompress response bodies
   * Only applicable in Node.js
   */
  decompress: true,
  
  /**
   * Whether to keep the request body for redirects
   * Only applicable in Node.js
   */
  maxBodyLength: -1,
  
  /**
   * Custom encoding for request data
   */
  encoding: null,
  
  /**
   * Whether to show deprecation warnings
   */
  transitional: {
    silentJSONParsing: true,
    forcedJSONParsing: true,
    clarifyTimeoutError: false
  }
};

// Set empty headers for methods without body
utils.forEach(['delete', 'get', 'head', 'options'], function(method) {
  defaults.headers[method] = {};
});

// Set Content-Type for methods with body
utils.forEach(['post', 'put', 'patch'], function(method) {
  defaults.headers[method] = {
    'Content-Type': 'application/json;charset=utf-8'
  };
});

/**
 * Freeze the default headers to prevent accidental modification
 * Note: This is a shallow freeze, nested objects can still be modified
 */
// Object.freeze(defaults.headers.common);

module.exports = defaults;




  // ============================================
  // AXIOS FACTORY
  // ============================================

  function createInstance(defaultConfig) {
    const context = new Axios(defaultConfig);
    const instance = Axios.prototype.request.bind(context);

    // Copy axios.prototype to instance
    utils.extend(instance, Axios.prototype, context);

    // Copy context to instance
    utils.extend(instance, context);

    return instance;
  }

  const axios = createInstance(defaults);

  // Expose Axios class
  axios.Axios = Axios;

  // Factory for creating new instances
  axios.create = function create(instanceConfig) {
    return createInstance(utils.merge(defaults, instanceConfig));
  };

  // Expose Cancel/CancelToken for cancellation support
  axios.Cancel = Cancel.Cancel;
  axios.CancelToken = CancelToken;
  axios.isCancel = Cancel.isCancel;

  // Expose all/spread helpers
  axios.all = function all(promises) {
    return Promise.all(promises);
  };

  axios.spread = function spread(callback) {
    return function(arr) {
      return callback.apply(null, arr);
    };
  };

  // Expose axios to global scope
  global.axios = axios;

  // Also support AMD
  if (typeof define === 'function' && define.amd) {
    define('axios', [], function() {
      return axios;
    });
  }

  // Support CommonJS-style requires in browser
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = axios;
  }

})(typeof window !== 'undefined' ? window : this);
