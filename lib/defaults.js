'use strict';

const utils = require('./helpers/utils');
const env = require('./helpers/env');

/**
 * Default configuration for axios
 * Uses environment detection to automatically select the correct adapter
 */

const defaults = {
  // Automatically select adapter based on environment
  adapter: env.getAdapter(),
  
  timeout: 0,
  
  headers: {
    common: {
      'Accept': 'application/json, text/plain, */*'
    }
  }
};

// Set empty headers for methods without body
utils.forEach(['delete', 'get', 'head'], function(method) {
  defaults.headers[method] = {};
});

// Set Content-Type for methods with body
utils.forEach(['post', 'put', 'patch'], function(method) {
  defaults.headers[method] = {
    'Content-Type': 'application/json'
  };
});

module.exports = defaults;

