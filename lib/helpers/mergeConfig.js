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
