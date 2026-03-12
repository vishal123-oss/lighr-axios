'use strict';

const utils = require('./helpers/utils');
const Axios = require('./core/Axios');
const defaults = require('./defaults');
const mergeConfig = require('./helpers/mergeConfig');
const Cancel = require('./core/Cancel').Cancel;
const isCancel = require('./core/Cancel').isCancel;
const CancelToken = require('./core/CancelToken');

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

// Expose Axios class to allow class inheritance
axios.Axios = Axios;

// Factory for creating new instances
axios.create = function create(instanceConfig) {
  return createInstance(mergeConfig.mergeConfig(defaults, instanceConfig));
};

// Expose Cancel/CancelToken for cancellation support
axios.Cancel = Cancel;
axios.CancelToken = CancelToken;
axios.isCancel = isCancel;

module.exports = axios;
