'use strict';

/**
 * Defaults Test Suite
 * 
 * This file tests the defaults configuration system:
 * - Default values are applied when not overridden
 * - Instance defaults override library defaults
 * - Request config overrides instance defaults
 * - Headers are merged correctly (common + method-specific + request)
 */

const axios = require('../index');
const http = require('http');

// Create a simple test server
const server = http.createServer((req, res) => {
  let body = '';
  
  req.on('data', chunk => { body += chunk; });
  
  req.on('end', () => {
    const response = {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: body || null,
      timestamp: Date.now()
    };
    
    res.writeHead(200, { 
      'Content-Type': 'application/json',
      'X-Response-Header': 'test-value'
    });
    res.end(JSON.stringify(response));
  });
});

const PORT = 3338;
const BASE_URL = `http://localhost:${PORT}`;

// Test utilities
let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    testsPassed++;
  } else {
    console.log(`❌ FAIL: ${message}`);
    testsFailed++;
  }
}

function assertEqual(actual, expected, message) {
  assert(actual === expected, `${message} (expected: ${expected}, got: ${actual})`);
}

async function runDefaultsTests() {
  console.log('\n========================================');
  console.log('  Defaults Configuration Test Suite');
  console.log('========================================\n');

  // ============================================
  // TEST 1: Library Defaults
  // ============================================
  console.log('--- Test 1: Library Defaults ---');
  
  assert(axios.defaults !== undefined, 'axios.defaults should exist');
  assert(axios.defaults.timeout === 0, 'Default timeout should be 0');
  assert(axios.defaults.baseURL === '', 'Default baseURL should be empty string');
  assert(axios.defaults.headers !== undefined, 'Default headers should exist');
  assert(axios.defaults.headers.common !== undefined, 'Default common headers should exist');
  assert(axios.defaults.headers.common['Accept'] === 'application/json, text/plain, */*', 
    'Default Accept header should be set');
  assert(axios.defaults.validateStatus !== undefined, 'Default validateStatus should exist');
  assert(axios.defaults.transformRequest !== undefined, 'Default transformRequest should exist');
  assert(axios.defaults.transformResponse !== undefined, 'Default transformResponse should exist');

  // ============================================
  // TEST 2: Create Instance with Defaults
  // ============================================
  console.log('\n--- Test 2: Create Instance with Defaults ---');
  
  const instance1 = axios.create({
    baseURL: BASE_URL,
    timeout: 5000
  });
  
  assert(instance1.defaults !== undefined, 'Instance should have defaults');
  assert(instance1.defaults.baseURL === BASE_URL, 'Instance baseURL should be set');
  assertEqual(instance1.defaults.timeout, 5000, 'Instance timeout should be 5000');
  assert(instance1.defaults.headers !== undefined, 'Instance should have headers');
  assert(instance1.defaults.headers.common['Accept'] === 'application/json, text/plain, */*', 
    'Instance should inherit common headers');

  // ============================================
  // TEST 3: Modify Instance Defaults
  // ============================================
  console.log('\n--- Test 3: Modify Instance Defaults ---');
  
  const instance2 = axios.create();
  
  // Modify defaults after creation
  instance2.defaults.timeout = 10000;
  instance2.defaults.baseURL = BASE_URL;
  instance2.defaults.headers.common['X-Custom-Default'] = 'default-value';
  
  assertEqual(instance2.defaults.timeout, 10000, 'Modified timeout should be 10000');
  assertEqual(instance2.defaults.baseURL, BASE_URL, 'Modified baseURL should be set');
  assertEqual(instance2.defaults.headers.common['X-Custom-Default'], 'default-value', 
    'Custom default header should be set');

  // ============================================
  // TEST 4: Request Config Overrides Defaults
  // ============================================
  console.log('\n--- Test 4: Request Config Overrides Defaults ---');
  
  const instance3 = axios.create({
    baseURL: BASE_URL,
    timeout: 5000
  });
  
  try {
    // Request with custom timeout (should override instance default)
    const response = await instance3.get('/test-override', {
      timeout: 1000,
      headers: {
        'X-Request-Header': 'request-value'
      }
    });
    
    // Check that the request was made with correct config
    assert(response.status === 200, 'Request should succeed');
    
    // The server echoes back the headers it received
    assert(response.data.headers['x-request-header'] === 'request-value', 
      'Request header should override defaults');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 5: Headers Merging - Common Headers
  // ============================================
  console.log('\n--- Test 5: Headers Merging - Common Headers ---');
  
  const instance4 = axios.create({
    baseURL: BASE_URL,
    headers: {
      common: {
        'X-Common-Header': 'common-value'
      }
    }
  });
  
  try {
    const response = await instance4.get('/test-common-headers');
    assert(response.data.headers['x-common-header'] === 'common-value', 
      'Common headers should be sent');
    assert(response.data.headers['accept'] === 'application/json, text/plain, */*', 
      'Default Accept header should still be present');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 6: Headers Merging - Method-Specific Headers
  // ============================================
  console.log('\n--- Test 6: Headers Merging - Method-Specific Headers ---');
  
  const instance5 = axios.create({
    baseURL: BASE_URL,
    headers: {
      post: {
        'X-Post-Header': 'post-value'
      }
    }
  });
  
  try {
    // POST request should have post-specific header
    const postResponse = await instance5.post('/test-post-headers', { test: 'data' });
    assert(postResponse.data.headers['x-post-header'] === 'post-value', 
      'POST-specific header should be sent');
    
    // GET request should NOT have post-specific header
    const getResponse = await instance5.get('/test-get-headers');
    assert(getResponse.data.headers['x-post-header'] === undefined, 
      'GET request should not have POST-specific header');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 7: Request Headers Override All
  // ============================================
  console.log('\n--- Test 7: Request Headers Override All ---');
  
  const instance6 = axios.create({
    baseURL: BASE_URL,
    headers: {
      common: {
        'X-Override-Test': 'default-value'
      }
    }
  });
  
  try {
    // Request header should override default
    const response = await instance6.get('/test-override-headers', {
      headers: {
        'X-Override-Test': 'request-value'
      }
    });
    assert(response.data.headers['x-override-test'] === 'request-value', 
      'Request header should override default');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 8: baseURL with Relative URL
  // ============================================
  console.log('\n--- Test 8: baseURL with Relative URL ---');
  
  const instance7 = axios.create({
    baseURL: BASE_URL
  });
  
  try {
    // Relative URL should be combined with baseURL
    const response = await instance7.get('/test-relative');
    assert(response.data.url === '/test-relative', 
      'Relative URL should be combined with baseURL');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 9: Absolute URL Ignores baseURL
  // ============================================
  console.log('\n--- Test 9: Absolute URL Ignores baseURL ---');
  
  const instance8 = axios.create({
    baseURL: 'http://should-be-ignored.com'
  });
  
  try {
    // Absolute URL should ignore baseURL
    const response = await instance8.get(`${BASE_URL}/test-absolute`);
    assert(response.data.url === '/test-absolute', 
      'Absolute URL should ignore baseURL');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 10: Transform Request/Response
  // ============================================
  console.log('\n--- Test 10: Transform Request/Response ---');
  
  const instance9 = axios.create({
    baseURL: BASE_URL
  });
  
  // Add a response interceptor to check data type
  instance9.interceptors.response.use(response => {
    console.log(`  Response data type before transform: ${typeof response.data}`);
    return response;
  });
  
  try {
    const response = await instance9.post('/test-transform', { original: 'data' });
    console.log(`  Response data type after: ${typeof response.data}`);
    console.log(`  Response data: ${JSON.stringify(response.data).substring(0, 100)}...`);
    
    // The default transformResponse should parse JSON automatically
    assert(typeof response.data === 'object', 
      'Default transformResponse should parse JSON');
    assert(response.data.method === 'POST', 
      'Parsed response should have method property');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 11: validateStatus
  // ============================================
  console.log('\n--- Test 11: validateStatus ---');
  
  const instance10 = axios.create({
    baseURL: BASE_URL,
    validateStatus: function(status) {
      // Accept all status codes
      return status >= 200 && status < 500;
    }
  });
  
  try {
    const response = await instance10.get('/test-validate');
    assert(response.status === 200, 'Request should succeed');
    // validateStatus allows 200-499, so 200 should resolve
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 12: Multiple Instances Have Separate Defaults
  // ============================================
  console.log('\n--- Test 12: Multiple Instances Have Separate Defaults ---');
  
  const instanceA = axios.create({ timeout: 1000 });
  const instanceB = axios.create({ timeout: 2000 });
  
  assertEqual(instanceA.defaults.timeout, 1000, 'Instance A timeout should be 1000');
  assertEqual(instanceB.defaults.timeout, 2000, 'Instance B timeout should be 2000');
  
  // Modify instanceA, should not affect instanceB
  instanceA.defaults.timeout = 3000;
  assertEqual(instanceA.defaults.timeout, 3000, 'Instance A timeout should now be 3000');
  assertEqual(instanceB.defaults.timeout, 2000, 'Instance B timeout should still be 2000');

  // ============================================
  // TEST 13: Global Defaults Modification
  // ============================================
  console.log('\n--- Test 13: Global Defaults Modification ---');
  
  // Save original value
  const originalTimeout = axios.defaults.timeout;
  
  // Modify global defaults
  axios.defaults.timeout = 9999;
  assertEqual(axios.defaults.timeout, 9999, 'Global defaults should be modifiable');
  
  // New instance should inherit modified global defaults
  const instanceC = axios.create();
  assertEqual(instanceC.defaults.timeout, 9999, 'New instance should inherit modified global defaults');
  
  // Restore original value
  axios.defaults.timeout = originalTimeout;

  // ============================================
  // TEST 14: getUri Method
  // ============================================
  console.log('\n--- Test 14: getUri Method ---');
  
  const instance11 = axios.create({
    baseURL: 'http://api.example.com/v1'
  });
  
  const uri = instance11.getUri({
    url: '/users/123'
  });
  
  assertEqual(uri, 'http://api.example.com/v1/users/123', 
    'getUri should combine baseURL with relative URL');

  // ============================================
  // TEST 15: Defaults with Request Timeout
  // ============================================
  console.log('\n--- Test 15: Defaults with Request Timeout ---');
  
  // Create a slow endpoint
  const slowServer = http.createServer((req, res) => {
    setTimeout(() => {
      res.writeHead(200);
      res.end('too late');
    }, 5000);
  });
  
  await new Promise(resolve => slowServer.listen(3339, resolve));
  
  const instance12 = axios.create({
    timeout: 100  // Instance default timeout
  });
  
  try {
    await instance12.get('http://localhost:3339/slow');
    assert(false, 'Should have timed out');
  } catch (error) {
    assert(error.code === 'ECONNABORTED', 'Should timeout with instance default timeout');
  } finally {
    slowServer.close();
  }

  // ============================================
  // Summary
  // ============================================
  console.log('\n========================================');
  console.log(`  Test Summary: ${testsPassed} passed, ${testsFailed} failed`);
  console.log('========================================\n');
  
  // Cleanup
  server.close();
  
  process.exit(testsFailed > 0 ? 1 : 0);
}

// Start server and run tests
server.listen(PORT, () => {
  console.log(`Defaults test server running on ${BASE_URL}`);
  runDefaultsTests().catch(err => {
    console.error('Test runner error:', err);
    process.exit(1);
  });
});
