const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
require('dotenv').config();

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';

async function seedContacts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Test contacts data
    const testContacts = [
      {
        username: 'alice',
        email: 'alice@example.com',
        password: 'password123',
        isOnline: true
      },
      {
        username: 'bob',
        email: 'bob@example.com',
        password: 'password123',
        isOnline: true
      },
      {
        username: 'charlie',
        email: 'charlie@example.com',
        password: 'password123',
        isOnline: false
      },
      {
        username: 'diana',
        email: 'diana@example.com',
        password: 'password123',
        isOnline: true
      },
      {
        username: 'eve',
        email: 'eve@example.com',
        password: 'password123',
        isOnline: false
      }
    ];

    // Hash passwords and create users
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    // Create test contacts
    for (const contact of testContacts) {
      // Check if user already exists
      const existingUser = await User.findOne({ 
        $or: [
          { email: contact.email },
          { username: contact.username }
        ]
      });

      if (!existingUser) {
        const newUser = new User({
          username: contact.username,
          email: contact.email,
          password: hashedPassword,
          isOnline: contact.isOnline,
          lastSeen: contact.isOnline ? new Date() : new Date(Date.now() - 24 * 60 * 60 * 1000) // Offline for 1 day
        });
        
        await newUser.save();
        console.log(`Created user: ${contact.username}`);
      } else {
        console.log(`User already exists: ${contact.username}`);
      }
    }

    console.log('Test contacts have been created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding contacts:', error);
    process.exit(1);
  }
}

seedContacts();
