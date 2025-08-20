const { createMessage } = require('../controllers/messageController');
const User = require('../models/User');

// Store active users with their socket IDs
const activeUsers = new Map();

const initializeSocket = (io) => {
  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Handle user authentication
    socket.on('authenticate', async (token) => {
      try {
        if (!token) {
          throw new Error('No token provided');
        }

        // Verify JWT
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Get user from database
        const user = await User.findById(decoded.id);
        if (!user) {
          throw new Error('User not found');
        }

        // Store user in active users map
        activeUsers.set(user._id.toString(), {
          socketId: socket.id,
          userId: user._id,
          username: user.username,
        });

        // Update user's online status
        user.isOnline = true;
        await user.save();

        // Join user to their personal room
        socket.join(user._id.toString());

        // Notify all users about the new online user
        io.emit('user:status', {
          userId: user._id,
          isOnline: true,
        });

        // Send list of online users to the connected client
        const onlineUsers = Array.from(activeUsers.values()).map(user => ({
          id: user.userId,
          username: user.username,
          isOnline: true,
        }));

        socket.emit('users:online', onlineUsers);

        console.log(`User authenticated: ${user.username} (${user._id})`);
      } catch (error) {
        console.error('Authentication error:', error.message);
        socket.emit('error', { message: 'Authentication failed' });
      }
    });

    // Handle private messages
    socket.on('message:send', async (data) => {
      try {
        const { content, receiverId, conversationId } = data;
        const senderId = getUserIdFromSocket(socket.id);

        if (!senderId) {
          throw new Error('User not authenticated');
        }

        // Create message in database
        const { message, conversation } = await createMessage({
          body: { content, receiverId, conversationId },
          user: { id: senderId },
        });

        // Get receiver's socket ID
        const receiver = activeUsers.get(receiverId);

        // Emit to sender (for confirmation)
        io.to(socket.id).emit('message:new', message);

        // Emit to receiver if online
        if (receiver) {
          io.to(receiver.socketId).emit('message:new', message);
        }

        // Notify participants about conversation update
        conversation.participants.forEach(participant => {
          const participantId = participant.toString();
          if (participantId !== senderId) {
            const participantSocket = activeUsers.get(participantId);
            if (participantSocket) {
              io.to(participantSocket.socketId).emit('conversation:updated', {
                conversationId: conversation._id,
                lastMessage: message,
              });
            }
          }
        });
      } catch (error) {
        console.error('Message send error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing:start', (data) => {
      const { conversationId, receiverId } = data;
      const senderId = getUserIdFromSocket(socket.id);

      if (!senderId) return;

      const receiver = activeUsers.get(receiverId);
      if (receiver) {
        io.to(receiver.socketId).emit('typing:started', {
          conversationId,
          userId: senderId,
        });
      }
    });

    socket.on('typing:stop', (data) => {
      const { conversationId, receiverId } = data;
      const senderId = getUserIdFromSocket(socket.id);

      if (!senderId) return;

      const receiver = activeUsers.get(receiverId);
      if (receiver) {
        io.to(receiver.socketId).emit('typing:stopped', {
          conversationId,
          userId: senderId,
        });
      }
    });

    // Handle message read receipts
    socket.on('message:read', async (data) => {
      try {
        const { messageIds, conversationId } = data;
        const userId = getUserIdFromSocket(socket.id);

        if (!userId) return;

        // Update messages as read in database
        await Message.updateMany(
          {
            _id: { $in: messageIds },
            receiver: userId,
            isRead: false,
          },
          {
            $set: {
              isRead: true,
              readAt: new Date(),
            },
          }
        );

        // Notify sender that messages were read
        const messages = await Message.find({ _id: { $in: messageIds } });
        const senders = [...new Set(messages.map(msg => msg.sender.toString()))];

        senders.forEach(senderId => {
          const sender = activeUsers.get(senderId);
          if (sender) {
            io.to(sender.socketId).emit('messages:read', {
              messageIds,
              conversationId,
              readBy: userId,
              readAt: new Date(),
            });
          }
        });
      } catch (error) {
        console.error('Message read error:', error);
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log('Client disconnected:', socket.id);
      
      // Find and remove user from active users
      let userId = null;
      for (const [id, user] of activeUsers.entries()) {
        if (user.socketId === socket.id) {
          userId = id;
          activeUsers.delete(id);
          break;
        }
      }

      // Update user's online status if they were authenticated
      if (userId) {
        try {
          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen: new Date(),
          });

          // Notify all users about the offline status
          io.emit('user:status', {
            userId,
            isOnline: false,
            lastSeen: new Date(),
          });
        } catch (error) {
          console.error('Error updating user status on disconnect:', error);
        }
      }
    });
  });
};

// Helper function to get user ID from socket ID
const getUserIdFromSocket = (socketId) => {
  for (const [_, user] of activeUsers.entries()) {
    if (user.socketId === socketId) {
      return user.userId;
    }
  }
  return null;
};

module.exports = { initializeSocket };
