require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gym-biometric';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// MongoDB Connection
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

// ==================== MODELS ====================

// Member Schema
const memberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required']
  },
  biometricId: {
    type: String,
    required: [true, 'Biometric ID is required'],
    unique: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'INACTIVE'],
    default: 'ACTIVE'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Member = mongoose.model('Member', memberSchema);

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  biometricId: {
    type: String,
    required: true,
    trim: true
  },
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    default: null
  },
  deviceId: {
    type: String,
    default: 'unknown'
  },
  punchTime: {
    type: Date,
    default: Date.now
  },
  rawPayload: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Attendance = mongoose.model('Attendance', attendanceSchema);

// ==================== ROUTES ====================

// Health check
app.get('/', (req, res) => {
  res.json({ 
    message: 'Gym Biometric Backend API',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// Create member
app.post('/api/members', async (req, res) => {
  try {
    const { name, biometricId, status } = req.body;

    // Validation
    if (!name || !biometricId) {
      return res.status(400).json({ 
        error: 'Name and biometricId are required' 
      });
    }

    // Check if biometricId already exists
    const existing = await Member.findOne({ biometricId });
    if (existing) {
      return res.status(400).json({ 
        error: 'Biometric ID already exists' 
      });
    }

    const member = new Member({ name, biometricId, status });
    await member.save();

    console.log('✅ Member created:', member.biometricId);
    res.status(201).json(member);

  } catch (error) {
    console.error('❌ Error creating member:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all members
app.get('/api/members', async (req, res) => {
  try {
    const members = await Member.find().sort({ createdAt: -1 });
    res.json(members);
  } catch (error) {
    console.error('❌ Error fetching members:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create attendance (called by ADMS bridge)
app.post('/api/attendance', async (req, res) => {
  try {
    const payload = req.body;
    console.log('📥 Attendance payload received:', JSON.stringify(payload, null, 2));

    // Extract biometricId from payload (adjust field name as needed)
    const biometricId = payload.biometricId || payload.userId || payload.user_id || payload.id;
    const deviceId = payload.deviceId || payload.device_id || payload.serialNumber || 'unknown';
    const punchTime = payload.punchTime || payload.timestamp || payload.time || new Date();

    if (!biometricId) {
      console.warn('⚠️  No biometricId found in payload');
      // Still return 200 OK as per requirements
      return res.status(200).json({ 
        success: true,
        message: 'Attendance logged (no biometricId found)',
        timestamp: new Date().toISOString()
      });
    }

    // Try to find member by biometricId
    const member = await Member.findOne({ biometricId: biometricId.toString() });
    
    if (member) {
      console.log(`✅ Member found: ${member.name} (${member.biometricId})`);
    } else {
      console.log(`⚠️  No member found for biometricId: ${biometricId}`);
    }

    // Store attendance record
    const attendance = new Attendance({
      biometricId: biometricId.toString(),
      memberId: member ? member._id : null,
      deviceId,
      punchTime,
      rawPayload: payload
    });

    await attendance.save();
    console.log('✅ Attendance recorded:', attendance._id);

    // Always return 200 OK quickly
    res.status(200).json({ 
      success: true,
      message: 'Attendance recorded',
      attendanceId: attendance._id,
      memberFound: !!member,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error recording attendance:', error);
    // Still return 200 OK as per requirements
    res.status(200).json({ 
      success: true,
      message: 'Attendance logged with error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Get all attendance records
app.get('/api/attendance', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const attendance = await Attendance.find()
      .populate('memberId', 'name biometricId status')
      .sort({ punchTime: -1 })
      .limit(limit);
    
    res.json(attendance);
  } catch (error) {
    console.error('❌ Error fetching attendance:', error);
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 MongoDB: ${MONGODB_URI}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await mongoose.connection.close();
  console.log('✅ MongoDB connection closed');
  process.exit(0);
});
