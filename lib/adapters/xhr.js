'use strict';

const Cancel = require('../core/Cancel').Cancel;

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
