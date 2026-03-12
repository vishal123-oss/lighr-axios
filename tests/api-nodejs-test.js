'use strict';

/**
 * Node.js API Test Suite
 * 
 * Tests axios HTTP client in Node.js environment against dummy backend API.
 * Covers all HTTP methods, error handling, request cancellation, and more.
 */

const axios = require('../lib/axios');
const { startServer } = require('./dummy-server');

// Test configuration
const API_BASE_URL = 'http://localhost:3456';
const TEST_TIMEOUT = 10000;

// Test results tracking
let testsPassed = 0;
let testsFailed = 0;
const failedTests = [];

/**
 * Test assertion helper
 */
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

/**
 * Test runner
 */
async function runTest(name, testFn) {
  try {
    await testFn();
    console.log(`  ✓ ${name}`);
    testsPassed++;
    return true;
  } catch (error) {
    console.log(`  ✗ ${name}`);
    console.log(`    Error: ${error.message}`);
    testsFailed++;
    failedTests.push({ name, error: error.message });
    return false;
  }
}

/**
 * Run a group of tests with grouped output
 */
async function runGroup(group) {
  console.log(`\n--- ${group.name} ---`);
  const groupResult = {
    name: group.name,
    passed: 0,
    failed: 0
  };

  for (const test of group.tests) {
    const passed = await runTest(`[${group.name}] ${test.name}`, test.fn);
    if (passed) {
      groupResult.passed++;
    } else {
      groupResult.failed++;
    }
  }

  console.log(`--- ${group.name} Summary: ${groupResult.passed} passed, ${groupResult.failed} failed ---`);
  return groupResult;
}

/**
 * Setup axios instance with base URL
 */
function createAxiosInstance() {
  return axios.create({
    baseURL: API_BASE_URL,
    timeout: 5000,
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

// ============================================
// TEST CASES
// ============================================

async function testBasicGetRequest() {
  const instance = createAxiosInstance();
  const response = await instance.get('/api/users');
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data && response.data.data, 'Response should have data');
  assert(Array.isArray(response.data.data), 'Users should be an array');
  assert(response.data.data.length === 3, 'Should have 3 users');
}

async function testGetWithParams() {
  const instance = createAxiosInstance();
  const response = await instance.get('/api/users/1');
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.data.id === 1, 'Should return user with id 1');
  assert(response.data.data.name === 'John Doe', 'Should return John Doe');
}

async function testGetNotFound() {
  const instance = createAxiosInstance();
  
  try {
    await instance.get('/api/users/999');
    assert(false, 'Should have thrown an error');
  } catch (error) {
    assert(error.response.status === 404, 'Should return 404 status');
    assert(error.response.data.error === 'User not found', 'Should have error message');
  }
}

async function testPostRequest() {
  const instance = createAxiosInstance();
  const newUser = {
    name: 'Test User',
    email: 'test@example.com',
    role: 'user'
  };
  
  const response = await instance.post('/api/users', newUser);
  
  assert(response.status === 201, 'Status should be 201');
  assert(response.data.data.name === newUser.name, 'Should return created user name');
  assert(response.data.data.email === newUser.email, 'Should return created user email');
  assert(response.data.data.id > 3, 'Should have auto-generated id');
}

async function testPostValidationError() {
  const instance = createAxiosInstance();
  
  try {
    await instance.post('/api/users', { name: 'Incomplete User' });
    assert(false, 'Should have thrown an error');
  } catch (error) {
    assert(error.response.status === 400, 'Should return 400 status');
    assert(error.response.data.error.includes('email'), 'Should mention email requirement');
  }
}

async function testPutRequest() {
  const instance = createAxiosInstance();
  const updatedUser = {
    name: 'Updated John',
    email: 'updated@example.com',
    role: 'admin'
  };
  
  const response = await instance.put('/api/users/1', updatedUser);
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.data.name === 'Updated John', 'Name should be updated');
  assert(response.data.data.email === 'updated@example.com', 'Email should be updated');
}

async function testPatchRequest() {
  const instance = createAxiosInstance();
  const patchData = { role: 'superadmin' };
  
  const response = await instance.patch('/api/users/2', patchData);
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.data.role === 'superadmin', 'Role should be patched');
  assert(response.data.data.name === 'Jane Smith', 'Name should remain unchanged');
}

async function testDeleteRequest() {
  const instance = createAxiosInstance();
  
  // First create a user to delete
  const newUser = await instance.post('/api/users', {
    name: 'To Delete',
    email: 'delete@example.com'
  });
  
  const userId = newUser.data.data.id;
  
  // Delete the user
  const response = await instance.delete(`/api/users/${userId}`);
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.data.id === userId, 'Should return deleted user');
  
  // Verify user is deleted
  try {
    await instance.get(`/api/users/${userId}`);
    assert(false, 'User should not exist');
  } catch (error) {
    assert(error.response.status === 404, 'User should not be found');
  }
}

async function testHeadersEndpoint() {
  const instance = createAxiosInstance();
  const response = await instance.get('/api/headers', {
    headers: {
      'X-Custom-Header': 'test-value',
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.headers['x-custom-header'] === 'test-value', 'Should echo custom header');
  assert(response.data.headers['authorization'] === 'Bearer test-token', 'Should echo auth header');
}

async function testEchoEndpoint() {
  const instance = createAxiosInstance();
  const payload = { message: 'Hello', number: 42, nested: { key: 'value' } };
  
  const response = await instance.post('/api/echo', payload);
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.body.message === 'Hello', 'Should echo message');
  assert(response.data.body.number === 42, 'Should echo number');
  assert(response.data.body.nested.key === 'value', 'Should echo nested object');
  assert(response.data.method === 'POST', 'Should echo method');
}

async function testErrorCodes() {
  const instance = createAxiosInstance();
  
  const errorCodes = [400, 401, 403, 404, 500, 502, 503];
  
  for (const code of errorCodes) {
    try {
      await instance.get(`/api/error/${code}`);
      assert(false, `Should have thrown ${code} error`);
    } catch (error) {
      assert(error.response.status === code, `Should return ${code} status`);
    }
  }
}

async function testTimeout() {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 100 // 100ms timeout
  });
  
  try {
    await instance.get('/api/delay/500'); // 500ms delay
    assert(false, 'Should have timed out');
  } catch (error) {
    assert(error.code === 'ECONNABORTED', 'Should have timeout error code');
    assert(error.message.includes('Timeout'), 'Should mention timeout in message');
  }
}

async function testRequestCancellationWithCancelToken() {
  const instance = createAxiosInstance();
  const source = axios.CancelToken.source();
  
  // Start a request that takes 3 seconds
  const requestPromise = instance.get('/api/delay/3000', {
    cancelToken: source.token
  });
  
  // Cancel after 100ms
  setTimeout(() => {
    source.cancel('Request cancelled by user');
  }, 100);
  
  try {
    await requestPromise;
    assert(false, 'Should have been cancelled');
  } catch (error) {
    assert(axios.isCancel(error), 'Error should be a cancellation');
    assert(error.message === 'Request cancelled by user', 'Should have cancellation message');
  }
}

async function testRequestCancellationWithAbortController() {
  const instance = createAxiosInstance();
  const controller = new AbortController();
  
  // Start a request that takes 3 seconds
  const requestPromise = instance.get('/api/delay/3000', {
    signal: controller.signal
  });
  
  // Abort after 100ms
  setTimeout(() => {
    controller.abort();
  }, 100);
  
  try {
    await requestPromise;
    assert(false, 'Should have been aborted');
  } catch (error) {
    assert(axios.isCancel(error), 'Error should be a cancellation');
  }
}

async function testImmediateCancellation() {
  const instance = createAxiosInstance();
  const source = axios.CancelToken.source();
  
  // Cancel before the request starts
  source.cancel('Cancelled before start');
  
  try {
    await instance.get('/api/users', {
      cancelToken: source.token
    });
    assert(false, 'Should have been cancelled');
  } catch (error) {
    assert(axios.isCancel(error), 'Error should be a cancellation');
    assert(error.message === 'Cancelled before start', 'Should have cancellation message');
  }
}

async function testAbortControllerImmediateAbort() {
  const instance = createAxiosInstance();
  const controller = new AbortController();
  
  // Abort before the request starts
  controller.abort();
  
  try {
    await instance.get('/api/users', {
      signal: controller.signal
    });
    assert(false, 'Should have been aborted');
  } catch (error) {
    assert(axios.isCancel(error), 'Error should be a cancellation');
  }
}

async function testConcurrentRequests() {
  const instance = createAxiosInstance();
  
  const requests = [
    instance.get('/api/users/1'),
    instance.get('/api/users/2'),
    instance.get('/api/users/3')
  ];
  
  const responses = await Promise.all(requests);
  
  assert(responses[0].data.data.id === 1, 'First response should be user 1');
  assert(responses[1].data.data.id === 2, 'Second response should be user 2');
  assert(responses[2].data.data.id === 3, 'Third response should be user 3');
}

async function testConcurrentRequestsWithCancellation() {
  const instance = createAxiosInstance();
  const source = axios.CancelToken.source();
  
  const requests = [
    instance.get('/api/delay/100', { cancelToken: source.token }),
    instance.get('/api/delay/200', { cancelToken: source.token }),
    instance.get('/api/delay/300', { cancelToken: source.token })
  ];
  
  // Cancel all after 50ms
  setTimeout(() => source.cancel('Cancel all'), 50);
  
  try {
    await Promise.all(requests);
    assert(false, 'Should have been cancelled');
  } catch (error) {
    assert(axios.isCancel(error), 'Error should be a cancellation');
  }
}

async function testRequestWithBaseURL() {
  const instance = axios.create({
    baseURL: `${API_BASE_URL}/api`
  });
  
  const response = await instance.get('/users');
  assert(response.status === 200, 'Status should be 200');
  assert(Array.isArray(response.data.data), 'Should return users array');
}

async function testRequestWithFullURL() {
  const response = await axios.get(`${API_BASE_URL}/api/users`);
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.data.length > 0, 'Should have users');
}

async function testDefaultHeaders() {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'X-Default-Header': 'default-value'
    }
  });
  
  const response = await instance.get('/api/headers');
  assert(response.data.headers['x-default-header'] === 'default-value', 'Should have default header');
}

async function testRequestTransform() {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    transformRequest: [function(data, headers) {
      // Add timestamp to all requests
      if (data && typeof data === 'object') {
        data._timestamp = Date.now();
      }
      return JSON.stringify(data);
    }]
  });
  
  const response = await instance.post('/api/echo', { test: 'data' });
  assert(response.data.body._timestamp, 'Should have transformed timestamp');
  assert(response.data.body.test === 'data', 'Should have original data');
}

async function testResponseTransform() {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    transformResponse: [function(data) {
      const parsed = JSON.parse(data);
      parsed._transformed = true;
      return parsed;
    }]
  });
  
  const response = await instance.get('/api/users');
  assert(response.data._transformed, 'Response should be transformed');
}

async function testServerStatus() {
  const instance = createAxiosInstance();
  const response = await instance.get('/api/status');
  
  assert(response.status === 200, 'Status should be 200');
  assert(response.data.status === 'ok', 'Server should be ok');
  assert(response.data.timestamp, 'Should have timestamp');
  assert(typeof response.data.uptime === 'number', 'Should have uptime');
}

// ============================================
// MAIN TEST RUNNER
// ============================================

async function runAllTests() {
  console.log('\n========================================');
  console.log('Node.js API Test Suite');
  console.log('========================================\n');
  
  // Start the dummy server
  console.log('Starting dummy server...');
  const server = startServer(3456);
  
  // Wait for server to be ready
  await new Promise(resolve => setTimeout(resolve, 500));
  
  try {
    const groups = [
      {
        name: 'Basic HTTP Methods',
        tests: [
          { name: 'GET /api/users', fn: testBasicGetRequest },
          { name: 'GET /api/users/:id', fn: testGetWithParams },
          { name: 'GET /api/users/:id (404)', fn: testGetNotFound },
          { name: 'POST /api/users', fn: testPostRequest },
          { name: 'POST /api/users (validation error)', fn: testPostValidationError },
          { name: 'PUT /api/users/:id', fn: testPutRequest },
          { name: 'PATCH /api/users/:id', fn: testPatchRequest },
          { name: 'DELETE /api/users/:id', fn: testDeleteRequest }
        ]
      },
      {
        name: 'Headers and Echo',
        tests: [
          { name: 'GET /api/headers', fn: testHeadersEndpoint },
          { name: 'POST /api/echo', fn: testEchoEndpoint }
        ]
      },
      {
        name: 'Error Handling',
        tests: [
          { name: 'HTTP error codes (400-503)', fn: testErrorCodes },
          { name: 'Timeout handling', fn: testTimeout }
        ]
      },
      {
        name: 'Request Cancellation',
        tests: [
          { name: 'CancelToken cancellation', fn: testRequestCancellationWithCancelToken },
          { name: 'AbortController cancellation', fn: testRequestCancellationWithAbortController },
          { name: 'Immediate CancelToken cancellation', fn: testImmediateCancellation },
          { name: 'Immediate AbortController abort', fn: testAbortControllerImmediateAbort }
        ]
      },
      {
        name: 'Concurrent Requests',
        tests: [
          { name: 'Multiple concurrent requests', fn: testConcurrentRequests },
          { name: 'Concurrent requests with cancellation', fn: testConcurrentRequestsWithCancellation }
        ]
      },
      {
        name: 'Configuration and Transforms',
        tests: [
          { name: 'Request with baseURL', fn: testRequestWithBaseURL },
          { name: 'Request with full URL', fn: testRequestWithFullURL },
          { name: 'Default headers', fn: testDefaultHeaders },
          { name: 'Request transform', fn: testRequestTransform },
          { name: 'Response transform', fn: testResponseTransform },
          { name: 'Server status', fn: testServerStatus }
        ]
      }
    ];

    const groupResults = [];

    for (const group of groups) {
      groupResults.push(await runGroup(group));
    }

    console.log('\n========================================');
    console.log('Group Summary');
    console.log('========================================');
    groupResults.forEach(result => {
      console.log(`${result.name}: ${result.passed} passed, ${result.failed} failed`);
    });

  } finally {
    // Stop the server
    console.log('\nStopping server...');
    server.close();
  }
  
  // Print summary
  console.log('\n========================================');
  console.log('Test Summary');
  console.log('========================================');
  console.log(`Total:  ${testsPassed + testsFailed}`);
  console.log(`Passed: ${testsPassed}`);
  console.log(`Failed: ${testsFailed}`);
  
  if (testsFailed > 0) {
    console.log('\nFailed Tests:');
    failedTests.forEach(({ name, error }) => {
      console.log(`  - ${name}: ${error}`);
    });
  }
  
  console.log('========================================\n');
  
  // Exit with appropriate code
  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(err => {
  console.error('Test suite error:', err);
  process.exit(1);
});
