'use strict';

const http = require('http');
const https = require('https');
const url = require('url');
const zlib = require('zlib');

/**
 * Node.js HTTP/HTTPS Adapter
 * Handles HTTP requests in Node.js environment
 */

module.exports = function httpAdapter(config) {
  return new Promise(function dispatchHttpRequest(resolve, reject) {
    let aborted = false;
    let timeoutId = null;

    const parsedUrl = url.parse(config.url);
    const protocol = parsedUrl.protocol || 'http:';
    const transport = protocol === 'https:' ? https : http;

    // Build request options
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (protocol === 'https:' ? 443 : 80),
      path: parsedUrl.path,
      method: config.method.toUpperCase(),
      headers: config.headers || {},
      timeout: config.timeout || 0
    };

    // Handle auth
    if (parsedUrl.auth) {
      options.auth = parsedUrl.auth;
    }

    // Handle request data
    let requestData = config.data;
    if (requestData && typeof requestData === 'object') {
      requestData = JSON.stringify(requestData);
      if (!options.headers['Content-Type']) {
        options.headers['Content-Type'] = 'application/json';
      }
    }

    // Create request
    const req = transport.request(options, function handleResponse(res) {
      if (aborted) return;

      let stream = res;

      // Handle response encoding
      switch (res.headers['content-encoding']) {
        case 'gzip':
        case 'compress':
        case 'deflate':
          stream = res.pipe(zlib.createUnzip());
          break;
      }

      let responseData = [];
      let responseSize = 0;

      stream.on('data', function(chunk) {
        responseData.push(chunk);
        responseSize += chunk.length;
      });

      stream.on('error', function(err) {
        if (aborted) return;
        reject(createError('Response stream error', config, err));
      });

      stream.on('end', function() {
        if (aborted) return;

        // Combine response data
        let data = Buffer.concat(responseData, responseSize);
        
        // Try to parse as JSON
        try {
          data = JSON.parse(data.toString());
        } catch (e) {
          // Keep as string if not JSON
          data = data.toString();
        }

        const response = {
          data: data,
          status: res.statusCode,
          statusText: res.statusMessage || '',
          headers: res.headers,
          config: config,
          request: req
        };

        // Handle HTTP errors
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(response);
        } else {
          reject(createError(
            'Request failed with status code ' + res.statusCode,
            config,
            null,
            response
          ));
        }
      });
    });

    // Handle request errors
    req.on('error', function(err) {
      if (aborted) return;
      reject(createError('Request error: ' + err.message, config, err));
    });

    // Handle timeout
    req.on('timeout', function() {
      if (aborted) return;
      aborted = true;
      req.abort();
      reject(createError(
        'Timeout of ' + config.timeout + 'ms exceeded',
        config,
        { code: 'ECONNABORTED' }
      ));
    });

    // Handle abort
    req.on('abort', function() {
      if (!aborted) {
        aborted = true;
        reject(createError('Request aborted', config, { code: 'ECONNABORTED' }));
      }
    });

    // Send request data
    if (requestData) {
      req.write(requestData);
    }

    req.end();
  });
};

/**
 * Create an enhanced error object
 */
function createError(message, config, error, response) {
  const err = new Error(message);
  err.config = config;
  if (error) {
    err.code = error.code;
    err.errno = error.errno;
    err.syscall = error.syscall;
  }
  if (response) {
    err.response = response;
    err.status = response.status;
  }
  return err;
}

