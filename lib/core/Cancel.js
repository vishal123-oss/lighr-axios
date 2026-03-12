'use strict';

/**
 * Cancel Class
 * 
 * A Cancel is an object that is thrown when an operation is cancelled.
 * It includes a message explaining why the operation was cancelled.
 */

function Cancel(message) {
  this.message = message;
}

Cancel.prototype.toString = function toString() {
  return 'Cancel' + (this.message ? ': ' + this.message : '');
};

Cancel.prototype.__CANCEL__ = true;

/**
 * Check if value is a Cancel
 * 
 * @param {*} value - Value to check
 * @returns {boolean} - True if value is a Cancel
 */
function isCancel(value) {
  return !!(value && value.__CANCEL__);
}

module.exports = {
  Cancel: Cancel,
  isCancel: isCancel
};
