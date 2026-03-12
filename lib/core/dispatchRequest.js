'use strict';

const utils = require('../helpers/utils');

function dispatchRequest(config) {
  const adapter = config.adapter || require('../defaults').adapter;

  return adapter(config).then(function(response) {
    return response;
  }, function(reason) {
    return Promise.reject(reason);
  });
}

module.exports = dispatchRequest;
