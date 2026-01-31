/**
 * k6 Load Test Script
 *
 * Tests platform under load with concurrent users across multiple tenants.
 * Run: k6 run infra/k6/load-test.js
 *
 * @see https://k6.io/docs/
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const apiDuration = new Trend('api_duration');

// Test configuration
export const options = {
  stages: [
    // Ramp up to 50 users over 1 minute
    { duration: '1m', target: 50 },
    // Stay at 50 users for 3 minutes
    { duration: '3m', target: 50 },
    // Ramp up to 100 users over 1 minute
    { duration: '1m', target: 100 },
    // Stay at 100 users for 3 minutes
    { duration: '3m', target: 100 },
    // Ramp down to 0 over 1 minute
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    // 95% of requests should complete within 500ms
    http_req_duration: ['p(95)<500'],
    // Error rate should be less than 1%
    errors: ['rate<0.01'],
    // Login should complete within 1 second
    login_duration: ['p(95)<1000'],
    // API calls should complete within 300ms
    api_duration: ['p(95)<300'],
  },
};

// Test data - 10 tenants
const TENANTS = [
  'tenant-1', 'tenant-2', 'tenant-3', 'tenant-4', 'tenant-5',
  'tenant-6', 'tenant-7', 'tenant-8', 'tenant-9', 'tenant-10',
];

// API base URL
const BASE_URL = __ENV.API_URL || 'http://localhost:3001';

/**
 * Setup function - runs once before all VUs start
 */
export function setup() {
  console.log(`Running load test against ${BASE_URL}`);
  console.log(`Testing ${TENANTS.length} tenants`);
  
  // Verify API is reachable
  const res = http.get(`${BASE_URL}/health`);
  check(res, {
    'API is healthy': (r) => r.status === 200,
  });
  
  return { tenants: TENANTS };
}

/**
 * Default function - runs for each VU iteration
 */
export default function (data) {
  // Select a random tenant
  const tenant = data.tenants[Math.floor(Math.random() * data.tenants.length)];
  const headers = {
    'Content-Type': 'application/json',
    'X-Tenant-Slug': tenant,
  };

  // Test 1: Health check
  let res = http.get(`${BASE_URL}/health`);
  check(res, {
    'health check OK': (r) => r.status === 200,
  });

  // Test 2: Login attempt (simulated)
  const loginStart = Date.now();
  res = http.post(
    `${BASE_URL}/trpc/auth.login`,
    JSON.stringify({
      email: `user-${__VU}@${tenant}.test`,
      password: 'test-password',
    }),
    { headers }
  );
  loginDuration.add(Date.now() - loginStart);
  
  // Note: In real scenario, would use actual credentials
  // For load testing, we're checking the endpoint responds
  const loginOk = res.status === 200 || res.status === 401;
  check(res, {
    'login endpoint responds': () => loginOk,
  });
  errorRate.add(!loginOk);

  sleep(0.5);

  // Test 3: List memberships
  const apiStart = Date.now();
  res = http.post(
    `${BASE_URL}/trpc/membership.list`,
    JSON.stringify({ limit: 10, offset: 0 }),
    { headers }
  );
  apiDuration.add(Date.now() - apiStart);
  
  const listOk = res.status === 200 || res.status === 401;
  check(res, {
    'membership list responds': () => listOk,
  });
  errorRate.add(!listOk);

  sleep(0.5);

  // Test 4: Get tenant info
  res = http.get(`${BASE_URL}/trpc/tenant.get`, { headers });
  check(res, {
    'tenant get responds': (r) => r.status === 200 || r.status === 401,
  });

  sleep(1);
}

/**
 * Teardown function - runs once after all VUs complete
 */
export function teardown(data) {
  console.log('Load test completed');
}
