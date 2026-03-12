'use strict';

const Cancel = require('./Cancel').Cancel;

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
