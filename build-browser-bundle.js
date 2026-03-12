'use strict';

/**
 * Browser Bundle Builder
 * 
 * Creates a browser-compatible bundle of the axios library
 * by wrapping the Node.js modules in a browser-compatible format.
 */

const fs = require('fs');
const path = require('path');

// Read all the source files
const cancelJs = fs.readFileSync(path.join(__dirname, 'lib/core/Cancel.js'), 'utf8');
const cancelTokenJs = fs.readFileSync(path.join(__dirname, 'lib/core/CancelToken.js'), 'utf8');
const utilsJs = fs.readFileSync(path.join(__dirname, 'lib/helpers/utils.js'), 'utf8');
const envJs = fs.readFileSync(path.join(__dirname, 'lib/helpers/env.js'), 'utf8');
const mergeConfigJs = fs.readFileSync(path.join(__dirname, 'lib/helpers/mergeConfig.js'), 'utf8');
const interceptorManagerJs = fs.readFileSync(path.join(__dirname, 'lib/core/InterceptorManager.js'), 'utf8');
const dispatchRequestJs = fs.readFileSync(path.join(__dirname, 'lib/core/dispatchRequest.js'), 'utf8');
const xhrAdapterJs = fs.readFileSync(path.join(__dirname, 'lib/adapters/xhr.js'), 'utf8');
const AxiosJs = fs.readFileSync(path.join(__dirname, 'lib/core/Axios.js'), 'utf8');
const defaultsJs = fs.readFileSync(path.join(__dirname, 'lib/defaults.js'), 'utf8');

// Build the browser bundle
const bundle = `
/**
 * Axios Browser Bundle
 * Generated: ${new Date().toISOString()}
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
  ${cancelJs.replace(/module\.exports\s*=\s*\{[^}]+\};/, `
    const Cancel = {
      Cancel: Cancel,
      isCancel: isCancel
    };
  `)}

  // CancelToken module
  ${cancelTokenJs.replace("const Cancel = require('./Cancel').Cancel;", '')}
  
  // Utils module
  ${utilsJs.replace('module.exports = utils;', 'const utils = utils;')}
  
  // Environment detection
  ${envJs.replace('module.exports = env;', 'const env = env;')}
  
  // MergeConfig module
  ${mergeConfigJs.replace('module.exports = mergeConfig;', 'const mergeConfig = mergeConfig;')}
  
  // InterceptorManager module
  ${interceptorManagerJs.replace('module.exports = InterceptorManager;', 'const InterceptorManager = InterceptorManager;')}
  
  // XHR Adapter module
  ${xhrAdapterJs.replace("const Cancel = require('../core/Cancel').Cancel;", '').replace('module.exports = xhrAdapter;', 'const xhrAdapter = xhrAdapter;')}
  
  // DispatchRequest module
  ${dispatchRequestJs.replace("const env = require('../helpers/env');", '').replace('module.exports = dispatchRequest;', 'const dispatchRequest = dispatchRequest;')}
  
  // Axios module
  ${AxiosJs.replace("const utils = require('./../helpers/utils');", '').replace("const InterceptorManager = require('./InterceptorManager');", '').replace("const dispatchRequest = require('./dispatchRequest');", '').replace("const mergeConfig = require('./../helpers/mergeConfig');", '').replace('module.exports = Axios;', 'const Axios = Axios;')}
  
  // Defaults module
  ${defaultsJs.replace("const utils = require('./helpers/utils');", '').replace("module.exports = {", 'const defaults = ').replace(/};\s*$/, ';')}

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
`;

// Write the bundle
fs.writeFileSync(path.join(__dirname, 'browser-bundle.js'), bundle);

console.log('✓ Browser bundle created: browser-bundle.js');
console.log('  Size: ' + (bundle.length / 1024).toFixed(2) + ' KB');
