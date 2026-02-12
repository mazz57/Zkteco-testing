/**
 * Example integration between zkteco-adms and gym backend
 * 
 * This file demonstrates how to connect the ADMS bridge (from ../zkteco-adms)
 * with this gym backend to automatically record attendance.
 * 
 * Usage:
 * 1. Ensure MongoDB is running
 * 2. Start gym backend: cd gym && npm start
 * 3. Run this bridge: node bridge-example.js
 * 4. Attendance events from biometric devices will be sent to gym backend
 */

// Import the ADMS client from the zkteco-adms project
// Note: Adjust path if needed
const path = require('path');

// For HTTP requests to gym backend
const http = require('http');

const GYM_API_URL = 'http://localhost:3000/api/attendance';

/**
 * Send attendance data to gym backend
 */
async function sendToGymBackend(attendanceData) {
  return new Promise((resolve, reject) => {
    const url = new URL(GYM_API_URL);
    
    const postData = JSON.stringify(attendanceData);
    
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        console.log('✅ Sent to gym backend:', res.statusCode);
        resolve({ status: res.statusCode, body });
      });
    });

    req.on('error', (error) => {
      console.error('❌ Failed to send to gym backend:', error.message);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Example: Manual setup (without importing zkteco-adms)
 * 
 * If you want to use the actual zkteco-adms package:
 * 
 * const { createADMSClient } = require('../zkteco-adms/src/index.js');
 * 
 * const client = createADMSClient({
 *   host: 'your-device-ip',
 *   port: 4370,
 *   onAttendance: async (data) => {
 *     console.log('📥 Attendance event:', data);
 *     await sendToGymBackend({
 *       biometricId: data.userId,
 *       deviceId: data.deviceId,
 *       punchTime: data.time,
 *       rawPayload: data
 *     });
 *   }
 * });
 * 
 * client.connect();
 */

// Example: Simulate attendance events for testing
function simulateAttendanceEvents() {
  console.log('🔄 Starting attendance event simulator...');
  console.log('   (This simulates what zkteco-adms would send)\n');

  setInterval(async () => {
    // Simulate a biometric punch
    const testData = {
      biometricId: Math.random() > 0.5 ? '12345' : '67890',
      deviceId: 'simulator-device-001',
      punchTime: new Date().toISOString(),
      eventType: 'attendance',
      rawPayload: {
        userId: Math.random() > 0.5 ? '12345' : '67890',
        timestamp: new Date().toISOString(),
        deviceSerial: 'SIM001'
      }
    };

    console.log('📤 Simulated event:', testData.biometricId);
    
    try {
      await sendToGymBackend(testData);
    } catch (error) {
      console.error('Failed to send:', error.message);
    }

  }, 5000); // Send every 5 seconds
}

// Main
console.log('🌉 ADMS Bridge → Gym Backend');
console.log('==============================\n');
console.log('Gym API:', GYM_API_URL);
console.log('');

// For testing, run the simulator
// In production, you would use the actual zkteco-adms client
console.log('Running in SIMULATION mode...');
console.log('To use real devices, configure zkteco-adms client above.\n');

simulateAttendanceEvents();

// Keep process alive
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down bridge...');
  process.exit(0);
});
