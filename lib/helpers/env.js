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

module.exports = env;
