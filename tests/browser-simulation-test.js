'use strict';

/**
 * Browser Simulation Test for XHR Adapter
 * 
 * This test simulates a browser environment in Node.js by:
 * 1. Mocking XMLHttpRequest
 * 2. Setting up global browser-like objects
 * 3. Loading the browser bundle
 * 4. Running tests against the XHR adapter
 * 
 * This allows testing browser-specific code in a Docker/CI environment
 * without needing a real browser.
 */

const http = require('http');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

// ============================================
// Mock Browser Environment
// ============================================

class MockXMLHttpRequest {
  constructor() {
    this.readyState = 0;
    this.status = 0;
    this.statusText = '';
    this.responseText = '';
    this.response = '';
    this.responseType = '';
    this.timeout = 0;
    this._headers = {};
    this._requestHeaders = {};
    this._aborted = false;
    
    // Event handlers
    this.onreadystatechange = null;
    this.ontimeout = null;
    this.onerror = null;
    this.onabort = null;
  }

  open(method, url, async) {
    this._method = method;
    this._url = url;
    this._async = async;
    this.readyState = 1;
  }

  setRequestHeader(name, value) {
    this._requestHeaders[name] = value;
  }

  getAllResponseHeaders() {
    return Object.entries(this._headers)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
  }

  send(data) {
    this._data = data;
    this.readyState = 2;
    
    // Parse URL to determine host/port
    const urlObj = new URL(this._url);
    const httpModule = urlObj.protocol === 'https:' ? require('https') : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: this._method,
      headers: this._requestHeaders
    };

    const self = this;  // Keep reference to this
    
    const req = httpModule.request(options, (res) => {
      let responseData = '';
      
      res.on('data', chunk => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (self._aborted) return;
        
        self.status = res.statusCode;
        self.statusText = res.statusMessage || '';
        self._headers = res.headers;
        self.responseText = responseData;
        self.response = responseData;
        self.readyState = 4;
        
        if (self.onreadystatechange) {
          self.onreadystatechange();
        }
      });
    });

    req.on('error', (err) => {
      if (self._aborted) return;
      self.status = 0;
      self.statusText = err.message;
      if (self.onerror) {
        self.onerror(new Error('Network Error'));
      }
    });

    if (this.timeout > 0) {
      req.setTimeout(this.timeout, () => {
        self._aborted = true;
        req.destroy();
        if (self.ontimeout) {
          self.ontimeout();
        }
      });
    }

    if (data) {
      req.write(data);
    }
    req.end();
  }

  abort() {
    this._aborted = true;
    if (this.onabort) {
      this.onabort();
    }
  }
}

// Create a mock browser context
function createBrowserContext() {
  const context = {
    // Browser globals
    window: {},
    document: {},
    navigator: { userAgent: 'Node.js Browser Simulation' },
    XMLHttpRequest: MockXMLHttpRequest,
    
    // JavaScript globals
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    setInterval: setInterval,
    clearInterval: clearInterval,
    Promise: Promise,
    Array: Array,
    Object: Object,
    JSON: JSON,
    Error: Error,
    Date: Date,
    Math: Math,
    RegExp: RegExp,
    String: String,
    Number: Number,
    Boolean: Boolean,
    Function: Function,
    undefined: undefined,
    
    // For UMD wrapper - these should NOT be defined for browser bundle
    // module: undefined,
    // exports: undefined,
    // define: undefined,
  };
  
  // Set up self-referential window
  context.window.window = context.window;
  context.window.document = context.document;
  context.window.navigator = context.navigator;
  context.window.XMLHttpRequest = context.XMLHttpRequest;
  context.window.console = context.console;
  context.window.Object = context.Object;
  context.window.Array = context.Array;
  
  // Set up globalThis and self
  context.self = context.window;
  context.globalThis = context.window;
  
  return context;
}

// ============================================
// Test Suite
// ============================================

const PORT = 3336;
const BASE_URL = `http://localhost:${PORT}`;

// Create test server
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
      'X-Server-Header': 'test-value'
    });
    res.end(JSON.stringify(response));
  });
});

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

async function runBrowserSimulationTests() {
  console.log('\n========================================');
  console.log('  Browser Simulation Test Suite');
  console.log('  Testing XHR Adapter in Node.js');
  console.log('========================================\n');

  // Create browser context
  const browserContext = createBrowserContext();
  
  // Load the browser bundle
  const browserBundlePath = path.join(__dirname, '../dist/axios.browser.js');
  const browserBundle = fs.readFileSync(browserBundlePath, 'utf8');
  
  // Create a context and run the script
  // The UMD wrapper assigns to global.axios when module/exports/define are not available
  vm.createContext(browserContext);
  
  // Execute the bundle with `this` bound to the context
  // We wrap the UMD to explicitly call it with our context as `this`
  const wrappedScript = new vm.Script(`
    (function() {
      // Temporarily set this as the global
      const originalGlobalThis = typeof globalThis !== 'undefined' ? globalThis : undefined;
      this.globalThis = this;
      
      // Execute the UMD
      ${browserBundle}
    }).call(this);
  `);
  
  wrappedScript.runInContext(browserContext);
  
  // Access axios from the context
  const axios = browserContext.axios;
  
  if (!axios) {
    console.log('❌ FAIL: Failed to load axios from browser bundle');
    console.log('Available context keys:', Object.keys(browserContext).filter(k => !k.startsWith('_')));
    process.exit(1);
  }
  
  // ============================================
  // TEST 1: Browser Environment Detection
  // ============================================
  console.log('--- Test 1: Browser Environment Detection ---');
  
  const envInfo = axios.env.info();
  console.log('Environment Info:', JSON.stringify(envInfo, null, 2));
  
  assert(axios.env.isBrowser === true, 'Should detect browser environment');
  assert(axios.env.isNode === false, 'Should NOT detect Node.js environment');
  assert(axios.env.hasXHR === true, 'Should have XHR available');

  // ============================================
  // TEST 2: Axios Instance
  // ============================================
  console.log('\n--- Test 2: Axios Instance ---');
  
  assert(typeof axios === 'function', 'axios should be a function');
  assert(typeof axios.get === 'function', 'axios.get should be available');
  assert(typeof axios.post === 'function', 'axios.post should be available');
  assert(typeof axios.create === 'function', 'axios.create should be available');

  // ============================================
  // TEST 3: GET Request
  // ============================================
  console.log('\n--- Test 3: GET Request ---');
  
  try {
    const response = await axios.get(`${BASE_URL}/test-get`);
    assert(response.status === 200, 'GET should return 200');
    // Parse response data if it's a string
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    assert(data.method === 'GET', 'Method should be GET');
    console.log(`  GET Response: ${JSON.stringify(data).substring(0, 100)}...`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 4: POST Request
  // ============================================
  console.log('\n--- Test 4: POST Request ---');
  
  try {
    // Send data as JSON string for XHR
    const postData = JSON.stringify({ name: 'test', value: 123 });
    const response = await axios.post(`${BASE_URL}/test-post`, postData, {
      headers: { 'Content-Type': 'application/json' }
    });
    assert(response.status === 200, 'POST should return 200');
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    assert(data.method === 'POST', 'Method should be POST');
    console.log(`  POST Response: ${JSON.stringify(data).substring(0, 100)}...`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    console.log(`  Stack: ${error.stack}`);
    testsFailed++;
  }

  // ============================================
  // TEST 5: Request Interceptors (LIFO)
  // ============================================
  console.log('\n--- Test 5: Request Interceptors (LIFO) ---');
  
  const reqOrder = [];
  
  axios.interceptors.request.use(config => {
    reqOrder.push('A');
    return config;
  });
  
  axios.interceptors.request.use(config => {
    reqOrder.push('B');
    return config;
  });
  
  try {
    await axios.get(`${BASE_URL}/test-req-interceptor`);
    const orderStr = JSON.stringify(reqOrder);
    assert(orderStr === '["B","A"]', `Request interceptors should execute LIFO (B, A), got: ${orderStr}`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 6: Response Interceptors (FIFO)
  // ============================================
  console.log('\n--- Test 6: Response Interceptors (FIFO) ---');
  
  // Create fresh instance
  const freshAxios = axios.create({});
  const resOrder = [];
  
  freshAxios.interceptors.response.use(response => {
    resOrder.push('X');
    return response;
  });
  
  freshAxios.interceptors.response.use(response => {
    resOrder.push('Y');
    return response;
  });
  
  try {
    await freshAxios.get(`${BASE_URL}/test-res-interceptor`);
    const orderStr = JSON.stringify(resOrder);
    assert(orderStr === '["X","Y"]', `Response interceptors should execute FIFO (X, Y), got: ${orderStr}`);
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 7: Custom Headers
  // ============================================
  console.log('\n--- Test 7: Custom Headers ---');
  
  try {
    const response = await axios.get(`${BASE_URL}/test-headers`, {
      headers: {
        'X-Custom-Header': 'custom-value'
      }
    });
    assert(response.status === 200, 'Request with headers should return 200');
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    assert(data.headers['x-custom-header'] === 'custom-value', 
      'Custom header should be sent');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 8: Response Headers
  // ============================================
  console.log('\n--- Test 8: Response Headers ---');
  
  try {
    const response = await axios.get(`${BASE_URL}/test-res-headers`);
    assert(response.headers['x-server-header'] === 'test-value', 
      'Response headers should be parsed correctly');
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
    testsFailed++;
  }

  // ============================================
  // TEST 9: Error Handling
  // ============================================
  console.log('\n--- Test 9: Error Handling ---');
  
  try {
    await axios.get(`${BASE_URL}/nonexistent-404`);
    // The server returns 200 for all paths, so we need to test actual network error
  } catch (error) {
    assert(error.response !== undefined, 'Should have error response');
  }

  // ============================================
  // TEST 10: Timeout
  // ============================================
  console.log('\n--- Test 10: Timeout ---');
  
  // Create a slow endpoint
  const slowServer = http.createServer((req, res) => {
    setTimeout(() => {
      res.writeHead(200);
      res.end('too late');
    }, 5000);
  });
  
  await new Promise(resolve => slowServer.listen(3337, resolve));
  
  try {
    await axios.get('http://localhost:3337/slow', { timeout: 100 });
    assert(false, 'Should have timed out');
  } catch (error) {
    assert(error.code === 'ECONNABORTED', 'Should timeout with ECONNABORTED');
  } finally {
    slowServer.close();
  }

  // ============================================
  // Summary
  // ============================================
  console.log('\n========================================');
  console.log(`  Test Summary: ${testsPassed} passed, ${testsFailed} failed`);
  console.log('========================================\n');
  
  server.close();
  process.exit(testsFailed > 0 ? 1 : 0);
}

// Start server and run tests
server.listen(PORT, () => {
  console.log(`Browser simulation test server running on ${BASE_URL}`);
  runBrowserSimulationTests().catch(err => {
    console.error('Test runner error:', err);
    process.exit(1);
  });
});
