# Gym Biometric Backend

Simple Node.js + Express + MongoDB backend for testing a gym biometric attendance system.

## Features

- ✅ Member management
- ✅ Attendance tracking
- ✅ Integration with ADMS bridge (zkteco-adms)
- ✅ Minimal setup, no authentication
- ✅ Logs all incoming payloads

## Requirements

- Node.js 16+ 
- MongoDB (local or remote)

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Setup environment:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set your MongoDB URI:
   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/gym-biometric
   ```

3. **Start MongoDB** (if running locally):
   ```bash
   # Windows
   mongod
   
   # Or use MongoDB Compass / Docker
   ```

4. **Run the server:**
   ```bash
   npm start
   
   # Or for development with auto-reload:
   npm run dev
   ```

Server will be running at `http://localhost:3000`

## API Endpoints

### Health Check
```
GET /
```

### Members

**Create a member:**
```bash
POST /api/members
Content-Type: application/json

{
  "name": "John Doe",
  "biometricId": "12345",
  "status": "ACTIVE"
}
```

**Get all members:**
```bash
GET /api/members
```

### Attendance

**Record attendance** (called by ADMS bridge):
```bash
POST /api/attendance
Content-Type: application/json

{
  "biometricId": "12345",
  "deviceId": "device-001",
  "punchTime": "2024-01-15T10:30:00Z"
}
```

**Get all attendance records:**
```bash
GET /api/attendance?limit=100
```

## Integration with zkteco-adms

The `zkteco-adms` bridge will send attendance events to this backend.

Configure your ADMS bridge to send POST requests to:
```
http://localhost:3000/api/attendance
```

The attendance endpoint accepts flexible payload formats and extracts:
- `biometricId` (or `userId`, `user_id`, `id`)
- `deviceId` (or `device_id`, `serialNumber`)
- `punchTime` (or `timestamp`, `time`)

**Example integration:**

In your ADMS bridge code, send attendance data:
```javascript
const axios = require('axios');

async function sendAttendance(data) {
  try {
    await axios.post('http://localhost:3000/api/attendance', {
      biometricId: data.userId,
      deviceId: data.deviceId,
      punchTime: data.time,
      // ... any additional fields
    });
  } catch (error) {
    console.error('Failed to send attendance:', error.message);
  }
}
```

## Database Models

### Member
```javascript
{
  name: String,          // required
  biometricId: String,   // required, unique
  status: String,        // ACTIVE | INACTIVE
  createdAt: Date
}
```

### Attendance
```javascript
{
  biometricId: String,   // required
  memberId: ObjectId,    // ref to Member (optional)
  deviceId: String,
  punchTime: Date,
  rawPayload: Object,    // stores complete incoming data
  createdAt: Date
}
```

## Notes

- ⚡ Attendance endpoint always returns 200 OK for reliability
- 📝 All incoming payloads are logged to console
- 🔄 If member not found by biometricId, attendance is still recorded
- 🚫 No authentication or authorization
- 🚫 No payment logic
- 🚫 No frontend included

## Testing

**Create a test member:**
```bash
curl -X POST http://localhost:3000/api/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","biometricId":"9999"}'
```

**Send test attendance:**
```bash
curl -X POST http://localhost:3000/api/attendance \
  -H "Content-Type: application/json" \
  -d '{"biometricId":"9999","deviceId":"test-device"}'
```

**View results:**
```bash
curl http://localhost:3000/api/members
curl http://localhost:3000/api/attendance
```

## Troubleshooting

**MongoDB connection failed:**
- Ensure MongoDB is running
- Check MONGODB_URI in `.env`
- Try: `mongodb://127.0.0.1:27017/gym-biometric`

**Port already in use:**
- Change PORT in `.env` to another port (e.g., 3001)

## Project Structure

```
gym/
├── server.js         # Main application file
├── package.json      # Dependencies
├── .env              # Environment variables (create from .env.example)
├── .env.example      # Environment template
├── .gitignore        # Git ignore rules
└── README.md         # This file
```
