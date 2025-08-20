const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const { faker } = require('@faker-js/faker');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import models
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');
const User = require('../src/models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';

// Enable debug logging
mongoose.set('debug', true);

// Sample conversation data
const SAMPLE_CONVERSATIONS = [
  {
    participants: ['testuser', 'testuser1'],
    messages: [
      { sender: 'testuser', content: 'Hey there! How are you doing today?' },
      { sender: 'testuser1', content: "I'm doing great, thanks for asking! Just working on some new features." },
      { sender: 'testuser', content: 'That sounds interesting! Need any help with that?' },
      { sender: 'testuser1', content: 'Actually, yes! Could you review my latest PR when you get a chance?' },
      { sender: 'testuser', content: 'Sure thing! I\'ll take a look at it this afternoon.' },
    ]
  },
  {
    participants: ['testuser1', 'testuser2'],
    messages: [
      { sender: 'testuser1', content: 'Hi! Do we have a meeting scheduled for tomorrow?' },
      { sender: 'testuser2', content: 'Yes, at 2 PM in the main conference room.' },
      { sender: 'testuser1', content: 'Perfect, thanks! What\'s the agenda?' },
      { sender: 'testuser2', content: 'We\'ll be discussing the Q2 roadmap and resource allocation.' },
    ]
  },
  {
    participants: ['testuser', 'testuser2'],
    messages: [
      { sender: 'testuser', content: 'Did you see the latest design mockups?' },
      { sender: 'testuser2', content: 'Not yet, are they in the shared drive?' },
      { sender: 'testuser', content: 'Yes, I just uploaded them. Here\'s the link: drive/designs' },
      { sender: 'testuser2', content: 'Thanks! I\'ll review them and get back to you with feedback.' },
    ]
  }
];

async function seedConversations() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Get all users
    const users = await User.find({});
    const usersMap = {};
    users.forEach(user => {
      usersMap[user.username] = user._id;
    });

    // Process each conversation
    for (const conv of SAMPLE_CONVERSATIONS) {
      try {
        // Get user IDs for participants
        const participantIds = conv.participants.map(username => usersMap[username]).filter(Boolean);
        
        if (participantIds.length !== 2) {
          console.warn(`Skipping conversation - could not find both participants: ${conv.participants.join(' and ')}`);
          continue;
        }

        const [user1Id, user2Id] = participantIds;
        const [user1, user2] = [conv.participants[0], conv.participants[1]];

        console.log(`\nProcessing conversation between ${user1} and ${user2}`);

        // Check if conversation already exists between these two users
        let conversation = await Conversation.findOne({
          participants: { $all: participantIds, $size: 2 }
        });
        
        if (!conversation) {
          console.log('Creating new conversation...');
          try {
            // Create new conversation
            conversation = new Conversation({
              participants: participantIds,
              unreadCount: new Map()
            });
            await conversation.save();
            console.log('Created new conversation:', conversation._id);
          } catch (error) {
            console.error('Error creating conversation:', error.message);
            continue;
          }
        } else {
          console.log('Found existing conversation:', conversation._id);
        }

        // Add messages
        for (const msg of conv.messages) {
          const senderId = usersMap[msg.sender];
          if (!senderId) {
            console.warn(`Skipping message - user not found: ${msg.sender}`);
            continue;
          }

          const receiverId = participantIds.find(id => !id.equals(senderId));
          
          // Check if message already exists
          const existingMessage = await Message.findOne({
            conversationId: conversation._id,
            sender: senderId,
            content: msg.content
          });

          if (!existingMessage) {
            console.log(`Adding message from ${msg.sender}: ${msg.content.substring(0, 30)}...`);
            const message = new Message({
              content: msg.content,
              sender: senderId,
              receiver: receiverId,
              conversationId: conversation._id,
              isRead: Math.random() > 0.3, // 70% chance of being read
              createdAt: faker.date.recent({ days: 7 })
            });
            await message.save();
            
            // Update conversation with last message
            conversation.lastMessage = message._id;
            conversation.updatedAt = message.createdAt;
            await conversation.save();
          }
        }

        console.log(`Successfully processed conversation between ${user1} and ${user2}`);
      } catch (error) {
        console.error(`Error processing conversation between ${conv.participants.join(' and ')}:`, error);
      }
    }

    console.log('\nAll conversations processed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding conversations:', error);
    process.exit(1);
  }
}

// Install faker if not already installed
if (!require('@faker-js/faker')) {
  console.log('Installing @faker-js/faker...');
  const { execSync } = require('child_process');
  execSync('npm install @faker-js/faker --save-dev', { stdio: 'inherit' });
  console.log('@faker-js/faker installed successfully!');
}

seedConversations();
