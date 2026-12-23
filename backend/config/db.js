const mongoose = require('mongoose');

async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/upward_lms';
  try {
    await mongoose.connect(uri);
    console.log(`Connected to MongoDB (database: ${mongoose.connection.name})`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
}

module.exports = connectDatabase;
