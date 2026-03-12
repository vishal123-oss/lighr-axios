'use strict';

const utils = require('./helpers/utils');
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


