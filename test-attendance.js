/**
 * Test script to send sample attendance data
 * Run with: node test-attendance.js
 */

const http = require('http');

const API_URL = 'http://localhost:3000';

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting tests...\n');

  try {
    // 1. Create test member
    console.log('1️⃣  Creating test member...');
    const memberResult = await makeRequest('POST', '/api/members', {
      name: 'Test Member',
      biometricId: '12345',
      status: 'ACTIVE'
    });
    console.log('   Response:', memberResult.status, memberResult.data);
    console.log('');

    // 2. Send attendance for existing member
    console.log('2️⃣  Sending attendance for existing member...');
    const attendanceResult1 = await makeRequest('POST', '/api/attendance', {
      biometricId: '12345',
      deviceId: 'test-device-001',
      punchTime: new Date().toISOString()
    });
    console.log('   Response:', attendanceResult1.status, attendanceResult1.data);
    console.log('');

    // 3. Send attendance for non-existing member
    console.log('3️⃣  Sending attendance for non-existing member...');
    const attendanceResult2 = await makeRequest('POST', '/api/attendance', {
      biometricId: '99999',
      deviceId: 'test-device-001',
      punchTime: new Date().toISOString()
    });
    console.log('   Response:', attendanceResult2.status, attendanceResult2.data);
    console.log('');

    // 4. Get all members
    console.log('4️⃣  Fetching all members...');
    const membersResult = await makeRequest('GET', '/api/members');
    console.log('   Total members:', membersResult.data.length);
    console.log('');

    // 5. Get all attendance
    console.log('5️⃣  Fetching all attendance records...');
    const attendanceResult = await makeRequest('GET', '/api/attendance');
    console.log('   Total records:', attendanceResult.data.length);
    console.log('');

    console.log('✅ All tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('   Make sure the server is running at', API_URL);
  }
}

// Run tests
runTests();
