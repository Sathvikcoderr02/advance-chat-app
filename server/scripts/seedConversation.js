const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../src/models/User');
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');

// Load environment variables
dotenv.config();

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';

async function seedConversation() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Get the test users
    const user1 = await User.findOne({ email: 'test@example.com' });
    const user2 = await User.findOne({ email: 'test2@example.com' });

    if (!user1 || !user2) {
      throw new Error('Test users not found. Please make sure both test users exist.');
    }

    // Try to find or create a conversation
    let conversation;
    try {
      // First try to find an existing conversation
      conversation = await Conversation.findOne({
        participants: { $all: [user1._id, user2._id], $size: 2 }
      });

      // If no conversation exists, create one
      if (!conversation) {
        // First remove any existing conversations with the same participants but different order
        await Conversation.deleteMany({
          $or: [
            { 'participants.0': user1._id, 'participants.1': user2._id },
            { 'participants.0': user2._id, 'participants.1': user1._id }
          ]
        });

        // Create a new conversation
        conversation = new Conversation({
          participants: [user1._id, user2._id],
          unreadCount: new Map([
            [user1._id.toString(), 0],
            [user2._id.toString(), 0]
          ])
        });
        await conversation.save();
        console.log('Created new conversation:', conversation._id);
      } else {
        console.log('Found existing conversation:', conversation._id);
      }
    } catch (error) {
      if (error.code === 11000) {
        // Handle duplicate key error by finding the existing conversation
        console.log('Duplicate key error, finding existing conversation...');
        conversation = await Conversation.findOne({
          $or: [
            { 'participants.0': user1._id, 'participants.1': user2._id },
            { 'participants.0': user2._id, 'participants.1': user1._id }
          ]
        });
        
        if (conversation) {
          console.log('Found existing conversation after duplicate key error:', conversation._id);
        } else {
          throw new Error('Could not find or create conversation');
        }
      } else {
        throw error;
      }
    }

    // Create some test messages
    const messages = [
      {
        conversationId: conversation._id,
        sender: user1._id,
        receiver: user2._id,
        content: 'Hello testuser2, this is testuser!',
        isRead: false
      },
      {
        conversationId: conversation._id,
        sender: user2._id,
        receiver: user1._id,
        content: 'Hi testuser! This is testuser2 replying to you.',
        isRead: false
      },
      {
        conversationId: conversation._id,
        sender: user1._id,
        receiver: user2._id,
        content: 'How are you doing today?',
        isRead: false
      }
    ];

    // Clear existing messages for this conversation
    await Message.deleteMany({ conversationId: conversation._id });
    
    // Insert test messages
    const createdMessages = await Message.insertMany(messages);
    console.log(`Created ${createdMessages.length} test messages`);

    // Update conversation with last message
    conversation.lastMessage = createdMessages[createdMessages.length - 1]._id;
    await conversation.save();

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding conversation:', error);
    process.exit(1);
  }
}

seedConversation();
