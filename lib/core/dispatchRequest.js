'use strict';

const utils = require('../helpers/utils');
const Cancel = require('./Cancel').Cancel;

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

  // Throw if cancellation requested before sending
  if (config.cancelToken) {
    config.cancelToken.throwIfRequested();
  }

  if (config.signal && config.signal.aborted) {
    throw new Cancel('Request aborted');
  }
  
  // Transform request data (even if data is undefined)
  config.data = transformData(
    config.data,
    config.headers,
    config.transformRequest
  );
  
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

module.exports = dispatchRequest;

