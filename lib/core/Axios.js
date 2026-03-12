'use strict';

const utils = require('./../helpers/utils');
const InterceptorManager = require('./InterceptorManager');
const dispatchRequest = require('./dispatchRequest');

/**
 * Axios Core Class
 * 
 * This class provides the main functionality for making HTTP requests
 * with support for interceptors, request/response transformation, and
 * configuration merging.
 * 
 * The interceptor system uses a promise chain pattern:
 * 
 * PROMISE CHAIN STRUCTURE:
 * ========================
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
  this.defaults = instanceConfig;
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

  // Merge instance defaults with request config
  config = utils.merge(this.defaults, config);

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

module.exports = Axios;

