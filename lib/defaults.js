'use strict';

const utils = require('./helpers/utils');

function getDefaultAdapter() {
  let adapter;
  if (typeof process !== 'undefined' && Object.prototype.toString.call(process) === '[object process]') {
    // For Node.js
    adapter = require('./adapters/http');
  }
  return adapter;
}

const defaults = {
  adapter: getDefaultAdapter(),
  timeout: 0,
  headers: {
    common: {
      'Accept': 'application/json, text/plain, */*'
    }
  }
};

utils.forEach(['delete', 'get', 'head'], function(method) {
  defaults.headers[method] = {};
});

utils.forEach(['post', 'put', 'patch'], function(method) {
  defaults.headers[method] = {
    'Content-Type': 'application/x-www-form-urlencoded'
  };
});

module.exports = defaults;
