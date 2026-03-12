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

module.exports = InterceptorManager;

