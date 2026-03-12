'use strict';

const http = require('http');
const https = require('https');
const url = require('url');

module.exports = function httpAdapter(config) {
  return new Promise(function(resolve, reject) {
    const parsed = url.parse(config.url);
    const protocol = parsed.protocol || 'http:';
    const transport = protocol === 'https:' ? https : http;

    const options = {
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.path,
      method: config.method.toUpperCase(),
      headers: config.headers || {}
    };

    const req = transport.request(options, function(res) {
      let responseData = '';
      res.on('data', function(chunk) {
        responseData += chunk;
      });

      res.on('end', function() {
        const response = {
          data: responseData,
          status: res.statusCode,
          statusText: res.statusMessage,
          headers: res.headers,
          config: config
        };
        resolve(response);
      });
    });

    req.on('error', function(err) {
      reject(err);
    });

    if (config.data) {
      req.write(config.data);
    }

    req.end();
  });
};
