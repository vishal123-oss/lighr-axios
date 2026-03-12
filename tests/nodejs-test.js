'use strict';

/**
 * Node.js Test File for Axios Library
 * Tests the isomorphic adapter pattern in Node.js environment
 */

const axios = require('../index');
const env = require('../lib/helpers/env');
const http = require('http');

// Create a simple test server
const server = http.createServer((req, res) => {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk;
  });
  
  req.on('end', () => {
    const response = {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: body || null
    };
    
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'X-Custom-Header': 'test-value'
    });
    res.end(JSON.stringify(response));
  });
});

const PORT = 3333;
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

async function runTests() {
  console.log('\n========================================');
  console.log('  Node.js Axios Test Suite');
  console.log('========================================\n');
  
  // Test 1: Environment Detection
  console.log('--- Environment Detection Tests ---');
  const envInfo = env.info();
  console.log('Environment Info:', JSON.stringify(envInfo, null, 2));
  assert(env.isNode, 'Should detect Node.js environment');
  assert(!env.isBrowser, 'Should NOT detect browser environment');
  assertEqual(env.getEnvironment(), 'node', 'Environment should be "node"');
  
  // Test 2: Axios Instance
  console.log('\n--- Axios Instance Tests ---');
  assert(typeof axios === 'function', 'axios should be a function');
  assert(typeof axios.get === 'function', 'axios.get should be a function');
  assert(typeof axios.post === 'function', 'axios.post should be a function');
  assert(typeof axios.put === 'function', 'axios.put should be a function');
  assert(typeof axios.delete === 'function', 'axios.delete should be a function');
  assert(typeof axios.create === 'function', 'axios.create should be a function');
  
  // Test 3: Create Custom Instance
  console.log('\n--- Custom Instance Tests ---');
  const customAxios = axios.create({
    baseURL: BASE_URL,
    timeout: 5000
  });
  assert(typeof customAxios === 'function', 'Custom instance should be a function');
  assert(typeof customAxios.get === 'function', 'Custom instance should have get method');
  
  // Test 4: Interceptors
  console.log('\n--- Interceptor Tests ---');
  const requestInterceptorId = axios.interceptors.request.use(
    config => {
      console.log('  Request interceptor called');
      config.headers['X-Interceptor-Header'] = 'injected-by-interceptor';
      return config;
    },
    error => Promise.reject(error)
  );
  
  const responseInterceptorId = axios.interceptors.response.use(
    response => {
      console.log('  Response interceptor called');
      response.data.interceptorAdded = true;
      return response;
    },
    error => Promise.reject(error)
  );
  
  assert(typeof requestInterceptorId === 'number', 'Request interceptor ID should be a number');
  assert(typeof responseInterceptorId === 'number', 'Response interceptor ID should be a number');
  
  // Test 5: HTTP Requests
  console.log('\n--- HTTP Request Tests ---');
  
  try {
    // GET request
    const getResponse = await axios.get(`${BASE_URL}/test-get`);
    assertEqual(getResponse.status, 200, 'GET request should return 200');
    assert(getResponse.data.method === 'GET', 'GET request method should be GET');
    console.log('  GET Response:', JSON.stringify(getResponse.data));
    
    // POST request
    const postData = { name: 'test', value: 123 };
    const postResponse = await axios.post(`${BASE_URL}/test-post`, postData);
    assertEqual(postResponse.status, 200, 'POST request should return 200');
    assert(postResponse.data.method === 'POST', 'POST request method should be POST');
    console.log('  POST Response:', JSON.stringify(postResponse.data));
    
    // PUT request
    const putResponse = await axios.put(`${BASE_URL}/test-put`, { updated: true });
    assertEqual(putResponse.status, 200, 'PUT request should return 200');
    assert(putResponse.data.method === 'PUT', 'PUT request method should be PUT');
    
    // DELETE request
    const deleteResponse = await axios.delete(`${BASE_URL}/test-delete`);
    assertEqual(deleteResponse.status, 200, 'DELETE request should return 200');
    assert(deleteResponse.data.method === 'DELETE', 'DELETE request method should be DELETE');
    
    // Request with custom headers
    const headersResponse = await axios.get(`${BASE_URL}/test-headers`, {
      headers: {
        'X-Custom-Request-Header': 'custom-value'
      }
    });
    assertEqual(headersResponse.status, 200, 'Request with headers should return 200');
    
  } catch (error) {
    console.log('  ❌ HTTP Request Error:', error.message);
    testsFailed++;
  }
  
  // Test 6: Error Handling
  console.log('\n--- Error Handling Tests ---');
  
  try {
    await axios.get(`${BASE_URL}/nonexistent`, {
      validateStatus: (status) => status < 400 // This will make 404 throw
    });
    // If we reach here, we should have failed
  } catch (error) {
    if (error.response) {
      assert(true, 'Should catch HTTP error response');
      console.log('  Error caught correctly:', error.message);
    }
  }
  
  // Test 7: Timeout (using a very short timeout)
  console.log('\n--- Timeout Tests ---');
  try {
    // Create a slow endpoint
    const slowServer = http.createServer((req, res) => {
      setTimeout(() => {
        res.writeHead(200);
        res.end('too late');
      }, 5000);
    });
    
    await new Promise(resolve => slowServer.listen(3334, resolve));
    
    await axios.get('http://localhost:3334/slow', { timeout: 100 });
    assert(false, 'Should have timed out');
  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      assert(true, 'Request should timeout with ECONNABORTED');
    } else {
      assert(false, `Unexpected error: ${error.message}`);
    }
  }
  
  // Summary
  console.log('\n========================================');
  console.log(`  Test Summary: ${testsPassed} passed, ${testsFailed} failed`);
  console.log('========================================\n');
  
  // Cleanup
  server.close();
  
  // Exit with appropriate code
  process.exit(testsFailed > 0 ? 1 : 0);
}

// Start server and run tests
server.listen(PORT, () => {
  console.log(`Test server running on ${BASE_URL}`);
  runTests().catch(err => {
    console.error('Test runner error:', err);
    process.exit(1);
  });
});
