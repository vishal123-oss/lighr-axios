'use strict';

/**
 * Dummy Backend API Server
 * 
 * This server provides various endpoints for testing axios functionality:
 * - GET /api/users - List all users
 * - GET /api/users/:id - Get specific user
 * - POST /api/users - Create new user
 * - PUT /api/users/:id - Update user
 * - PATCH /api/users/:id - Partial update user
 * - DELETE /api/users/:id - Delete user
 * - GET /api/delay/:ms - Delayed response (for testing cancellation)
 * - GET /api/error/:code - Return specific error code
 * - GET /api/headers - Echo request headers
 * - POST /api/echo - Echo request body
 */

const http = require('http');
const url = require('url');

// In-memory data store
let users = [
  { id: 1, name: 'John Doe', email: 'john@example.com', role: 'admin' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'user' },
  { id: 3, name: 'Bob Wilson', email: 'bob@example.com', role: 'user' }
];

let nextUserId = 4;

// CORS headers
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  'Access-Control-Max-Age': '86400'
};

/**
 * Parse request body
 */
function parseBody(req, callback) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  req.on('end', () => {
    try {
      callback(null, body ? JSON.parse(body) : {});
    } catch (e) {
      callback(e, null);
    }
  });
}

/**
 * Send JSON response
 */
function sendJSON(res, statusCode, data, headers = {}) {
  const responseHeaders = {
    'Content-Type': 'application/json',
    ...CORS_HEADERS,
    ...headers
  };
  res.writeHead(statusCode, responseHeaders);
  res.end(JSON.stringify(data, null, 2));
}

/**
 * Send error response
 */
function sendError(res, statusCode, message) {
  sendJSON(res, statusCode, { error: message, status: statusCode });
}

/**
 * Route handlers
 */
const routes = {
  // GET /api/users - List all users
  'GET /api/users': function(req, res) {
    sendJSON(res, 200, {
      data: users,
      count: users.length,
      message: 'Users retrieved successfully'
    });
  },

  // GET /api/users/:id - Get specific user
  'GET /api/users/:id': function(req, res, params) {
    const user = users.find(u => u.id === parseInt(params.id));
    if (!user) {
      return sendError(res, 404, 'User not found');
    }
    sendJSON(res, 200, {
      data: user,
      message: 'User retrieved successfully'
    });
  },

  // POST /api/users - Create new user
  'POST /api/users': function(req, res) {
    parseBody(req, (err, body) => {
      if (err) {
        return sendError(res, 400, 'Invalid JSON body');
      }
      if (!body.name || !body.email) {
        return sendError(res, 400, 'Name and email are required');
      }
      
      const newUser = {
        id: nextUserId++,
        name: body.name,
        email: body.email,
        role: body.role || 'user'
      };
      users.push(newUser);
      
      sendJSON(res, 201, {
        data: newUser,
        message: 'User created successfully'
      });
    });
  },

  // PUT /api/users/:id - Update user
  'PUT /api/users/:id': function(req, res, params) {
    const userIndex = users.findIndex(u => u.id === parseInt(params.id));
    if (userIndex === -1) {
      return sendError(res, 404, 'User not found');
    }
    
    parseBody(req, (err, body) => {
      if (err) {
        return sendError(res, 400, 'Invalid JSON body');
      }
      if (!body.name || !body.email) {
        return sendError(res, 400, 'Name and email are required');
      }
      
      users[userIndex] = {
        id: users[userIndex].id,
        name: body.name,
        email: body.email,
        role: body.role || users[userIndex].role
      };
      
      sendJSON(res, 200, {
        data: users[userIndex],
        message: 'User updated successfully'
      });
    });
  },

  // PATCH /api/users/:id - Partial update user
  'PATCH /api/users/:id': function(req, res, params) {
    const userIndex = users.findIndex(u => u.id === parseInt(params.id));
    if (userIndex === -1) {
      return sendError(res, 404, 'User not found');
    }
    
    parseBody(req, (err, body) => {
      if (err) {
        return sendError(res, 400, 'Invalid JSON body');
      }
      
      users[userIndex] = {
        ...users[userIndex],
        ...body,
        id: users[userIndex].id // Prevent ID change
      };
      
      sendJSON(res, 200, {
        data: users[userIndex],
        message: 'User partially updated successfully'
      });
    });
  },

  // DELETE /api/users/:id - Delete user
  'DELETE /api/users/:id': function(req, res, params) {
    const userIndex = users.findIndex(u => u.id === parseInt(params.id));
    if (userIndex === -1) {
      return sendError(res, 404, 'User not found');
    }
    
    const deletedUser = users.splice(userIndex, 1)[0];
    sendJSON(res, 200, {
      data: deletedUser,
      message: 'User deleted successfully'
    });
  },

  // GET /api/delay/:ms - Delayed response (for testing cancellation)
  'GET /api/delay/:ms': function(req, res, params) {
    const delay = parseInt(params.ms) || 1000;
    
    // Store timeout ID so we can clear it if request is aborted
    const timeoutId = setTimeout(() => {
      sendJSON(res, 200, {
        message: `Response after ${delay}ms delay`,
        delay: delay,
        timestamp: new Date().toISOString()
      });
    }, delay);

    // Handle request abortion
    req.on('close', () => {
      clearTimeout(timeoutId);
    });
  },

  // GET /api/error/:code - Return specific error code
  'GET /api/error/:code': function(req, res, params) {
    const code = parseInt(params.code) || 500;
    const messages = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable'
    };
    sendError(res, code, messages[code] || 'Unknown Error');
  },

  // GET /api/headers - Echo request headers
  'GET /api/headers': function(req, res) {
    sendJSON(res, 200, {
      headers: req.headers,
      message: 'Request headers echoed'
    });
  },

  // POST /api/echo - Echo request body
  'POST /api/echo': function(req, res) {
    parseBody(req, (err, body) => {
      if (err) {
        return sendError(res, 400, 'Invalid JSON body');
      }
      sendJSON(res, 200, {
        body: body,
        headers: req.headers,
        method: req.method,
        url: req.url,
        message: 'Request echoed'
      });
    });
  },

  // GET /api/status - Server status
  'GET /api/status': function(req, res) {
    sendJSON(res, 200, {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage()
    });
  }
};

/**
 * Match route with parameters
 */
function matchRoute(method, pathname) {
  // Try exact match first
  const exactKey = `${method} ${pathname}`;
  if (routes[exactKey]) {
    return { handler: routes[exactKey], params: {} };
  }

  // Try pattern match
  for (const routeKey of Object.keys(routes)) {
    const [routeMethod, routePath] = routeKey.split(' ');
    if (routeMethod !== method) continue;

    // Convert route pattern to regex
    const paramNames = [];
    const regexPattern = routePath.replace(/:([^/]+)/g, (match, name) => {
      paramNames.push(name);
      return '([^/]+)';
    });

    const regex = new RegExp(`^${regexPattern}$`);
    const match = pathname.match(regex);

    if (match) {
      const params = {};
      paramNames.forEach((name, index) => {
        params[name] = match[index + 1];
      });
      return { handler: routes[routeKey], params };
    }
  }

  return null;
}

/**
 * Main request handler
 */
function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  console.log(`${new Date().toISOString()} - ${req.method} ${pathname}`);

  const route = matchRoute(req.method, pathname);

  if (route) {
    try {
      route.handler(req, res, route.params);
    } catch (err) {
      console.error('Route handler error:', err);
      sendError(res, 500, 'Internal Server Error');
    }
  } else {
    sendError(res, 404, 'Endpoint not found');
  }
}

/**
 * Start the server
 */
function startServer(port = 3456) {
  const server = http.createServer(handleRequest);
  
  server.listen(port, () => {
    console.log(`\n========================================`);
    console.log(`Dummy API Server running on port ${port}`);
    console.log(`========================================`);
    console.log(`\nAvailable endpoints:`);
    console.log(`  GET    /api/status          - Server status`);
    console.log(`  GET    /api/users           - List all users`);
    console.log(`  GET    /api/users/:id       - Get specific user`);
    console.log(`  POST   /api/users           - Create user`);
    console.log(`  PUT    /api/users/:id       - Update user`);
    console.log(`  PATCH  /api/users/:id       - Partial update user`);
    console.log(`  DELETE /api/users/:id       - Delete user`);
    console.log(`  GET    /api/delay/:ms       - Delayed response`);
    console.log(`  GET    /api/error/:code     - Return error code`);
    console.log(`  GET    /api/headers         - Echo headers`);
    console.log(`  POST   /api/echo            - Echo request`);
    console.log(`\nPress Ctrl+C to stop\n`);
  });

  return server;
}

// Start if run directly
if (require.main === module) {
  startServer();
}

module.exports = { startServer, routes };
