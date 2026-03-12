'use strict';

/**
 * Interceptor Test Suite
 * 
 * This file tests the interceptor ordering logic:
 * - Request interceptors execute in LIFO (Last In First Out) order
 * - Response interceptors execute in FIFO (First In First Out) order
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
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
  });
});

const PORT = 3335;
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

function assertArrayEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  assert(actualStr === expectedStr, `${message}\n  Expected: ${expectedStr}\n  Actual: ${actualStr}`);
}

async function runInterceptorOrderingTests() {
  console.log('\n========================================');
  console.log('  Interceptor Ordering Test Suite');
  console.log('========================================\n');

  // Create a fresh axios instance for each test group
  const testAxios = axios.create({ baseURL: BASE_URL });

  // ============================================
  // TEST 1: Request Interceptor LIFO Order
  // ============================================
  console.log('--- Test 1: Request Interceptor LIFO Order ---');
  
  const requestOrder = [];
  
  // Add request interceptors in order: A, B, C
  testAxios.interceptors.request.use(config => {
    requestOrder.push('A');
    config.headers['X-Interceptor-A'] = 'executed';
    return config;
  });
  
  testAxios.interceptors.request.use(config => {
    requestOrder.push('B');
    config.headers['X-Interceptor-B'] = 'executed';
    return config;
  });
  
  testAxios.interceptors.request.use(config => {
    requestOrder.push('C');
    config.headers['X-Interceptor-C'] = 'executed';
    return config;
  });

  try {
    const response = await testAxios.get('/test-lifo');
    // LIFO means C should execute first, then B, then A
    assertArrayEqual(requestOrder, ['C', 'B', 'A'], 
      'Request interceptors should execute in LIFO order (C, B, A)');
    console.log(`  Request interceptor execution order: ${requestOrder.join(' -> ')}`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 2: Response Interceptor FIFO Order
  // ============================================
  console.log('\n--- Test 2: Response Interceptor FIFO Order ---');
  
  // Create fresh instance
  const testAxios2 = axios.create({ baseURL: BASE_URL });
  const responseOrder = [];
  
  // Add response interceptors in order: X, Y, Z
  testAxios2.interceptors.response.use(response => {
    responseOrder.push('X');
    response.data.interceptorX = true;
    return response;
  });
  
  testAxios2.interceptors.response.use(response => {
    responseOrder.push('Y');
    response.data.interceptorY = true;
    return response;
  });
  
  testAxios2.interceptors.response.use(response => {
    responseOrder.push('Z');
    response.data.interceptorZ = true;
    return response;
  });

  try {
    const response = await testAxios2.get('/test-fifo');
    // FIFO means X should execute first, then Y, then Z
    assertArrayEqual(responseOrder, ['X', 'Y', 'Z'], 
      'Response interceptors should execute in FIFO order (X, Y, Z)');
    console.log(`  Response interceptor execution order: ${responseOrder.join(' -> ')}`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 3: Combined Request + Response Interceptors
  // ============================================
  console.log('\n--- Test 3: Combined Request + Response Interceptors ---');
  
  const testAxios3 = axios.create({ baseURL: BASE_URL });
  const executionOrder = [];
  
  // Request interceptors (LIFO)
  testAxios3.interceptors.request.use(config => {
    executionOrder.push('REQ-1');
    return config;
  });
  
  testAxios3.interceptors.request.use(config => {
    executionOrder.push('REQ-2');
    return config;
  });
  
  // Response interceptors (FIFO)
  testAxios3.interceptors.response.use(response => {
    executionOrder.push('RES-1');
    return response;
  });
  
  testAxios3.interceptors.response.use(response => {
    executionOrder.push('RES-2');
    return response;
  });

  try {
    await testAxios3.get('/test-combined');
    // Expected: REQ-2 (LIFO), REQ-1, ADAPTER, RES-1 (FIFO), RES-2
    // Note: ADAPTER is not logged, but the order should be:
    // REQ-2 -> REQ-1 -> [HTTP Request] -> RES-1 -> RES-2
    assertArrayEqual(executionOrder, ['REQ-2', 'REQ-1', 'RES-1', 'RES-2'], 
      'Combined interceptors should execute in correct order');
    console.log(`  Full execution order: ${executionOrder.join(' -> ')}`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 4: Interceptor Data Transformation
  // ============================================
  console.log('\n--- Test 4: Interceptor Data Transformation ---');
  
  const testAxios4 = axios.create({ baseURL: BASE_URL });
  
  // Request interceptor adds header
  testAxios4.interceptors.request.use(config => {
    config.headers['X-Custom-Auth'] = 'Bearer token123';
    return config;
  });
  
  // Response interceptor transforms data
  testAxios4.interceptors.response.use(response => {
    response.data.transformed = true;
    response.data.receivedAt = new Date().toISOString();
    return response;
  });

  try {
    const response = await testAxios4.get('/test-transform');
    // Note: The server echoes back the headers it received in response.data.headers
    // Node.js HTTP server lowercases header names
    assert(response.data.headers['x-custom-auth'] === 'Bearer token123', 
      'Request interceptor should add custom header');
    assert(response.data.transformed === true, 
      'Response interceptor should transform data');
    assert(response.data.receivedAt !== undefined, 
      'Response interceptor should add timestamp');
    console.log(`  ✅ Data transformation successful`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 5: Interceptor Eject
  // ============================================
  console.log('\n--- Test 5: Interceptor Eject ---');
  
  const testAxios5 = axios.create({ baseURL: BASE_URL });
  const ejectOrder = [];
  
  const id1 = testAxios5.interceptors.request.use(config => {
    ejectOrder.push('SHOULD-NOT-APPEAR');
    return config;
  });
  
  testAxios5.interceptors.request.use(config => {
    ejectOrder.push('ACTIVE');
    return config;
  });
  
  // Eject the first interceptor
  testAxios5.interceptors.request.eject(id1);

  try {
    await testAxios5.get('/test-eject');
    assertArrayEqual(ejectOrder, ['ACTIVE'], 
      'Ejected interceptor should not execute');
    assert(testAxios5.interceptors.request.count() === 1, 
      'Interceptor count should be 1 after eject');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 6: Interceptor Clear
  // ============================================
  console.log('\n--- Test 6: Interceptor Clear ---');
  
  const testAxios6 = axios.create({ baseURL: BASE_URL });
  
  testAxios6.interceptors.request.use(config => config);
  testAxios6.interceptors.request.use(config => config);
  testAxios6.interceptors.request.use(config => config);
  
  assert(testAxios6.interceptors.request.count() === 3, 
    'Should have 3 interceptors before clear');
  
  testAxios6.interceptors.request.clear();
  
  assert(testAxios6.interceptors.request.count() === 0, 
    'Should have 0 interceptors after clear');

  // ============================================
  // TEST 7: Error Handling in Interceptors
  // ============================================
  console.log('\n--- Test 7: Error Handling in Interceptors ---');
  
  const testAxios7 = axios.create({ baseURL: BASE_URL });
  let errorCaught = false;
  
  // Request interceptor that throws
  testAxios7.interceptors.request.use(
    config => {
      throw new Error('Request interceptor error');
    },
    error => Promise.reject(error)
  );
  
  // Response interceptor to catch errors
  testAxios7.interceptors.response.use(
    response => response,
    error => {
      errorCaught = true;
      return Promise.reject(error);
    }
  );

  try {
    await testAxios7.get('/test-error');
    assert(false, 'Should have thrown an error');
  } catch (error) {
    assert(error.message === 'Request interceptor error', 
      'Should catch request interceptor error');
    assert(errorCaught, 
      'Response error handler should be called');
  }

  // ============================================
  // TEST 8: Async Interceptors
  // ============================================
  console.log('\n--- Test 8: Async Interceptors ---');
  
  const testAxios8 = axios.create({ baseURL: BASE_URL });
  const asyncOrder = [];
  
  testAxios8.interceptors.request.use(async config => {
    await new Promise(resolve => setTimeout(resolve, 10));
    asyncOrder.push('ASYNC-REQ');
    return config;
  });
  
  testAxios8.interceptors.response.use(async response => {
    await new Promise(resolve => setTimeout(resolve, 10));
    asyncOrder.push('ASYNC-RES');
    return response;
  });

  try {
    await testAxios8.get('/test-async');
    assertArrayEqual(asyncOrder, ['ASYNC-REQ', 'ASYNC-RES'], 
      'Async interceptors should execute in order');
    console.log(`  ✅ Async interceptors executed correctly`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 9: Multiple Instances Have Separate Interceptors
  // ============================================
  console.log('\n--- Test 9: Multiple Instances Have Separate Interceptors ---');
  
  const instance1 = axios.create({ baseURL: BASE_URL });
  const instance2 = axios.create({ baseURL: BASE_URL });
  
  const instance1Order = [];
  const instance2Order = [];
  
  instance1.interceptors.request.use(config => {
    instance1Order.push('I1');
    return config;
  });
  
  instance2.interceptors.request.use(config => {
    instance2Order.push('I2');
    return config;
  });

  try {
    await instance1.get('/test-instance1');
    await instance2.get('/test-instance2');
    
    assertArrayEqual(instance1Order, ['I1'], 
      'Instance 1 should only have its own interceptors');
    assertArrayEqual(instance2Order, ['I2'], 
      'Instance 2 should only have its own interceptors');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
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
  console.log(`Interceptor test server running on ${BASE_URL}`);
  runInterceptorOrderingTests().catch(err => {
    console.error('Test runner error:', err);
    process.exit(1);
  });
});
