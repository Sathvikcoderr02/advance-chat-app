const User = require('../models/User');
const Conversation = require('../models/Conversation');

// @desc    Get all users (except current user)
// @route   GET /api/users
// @access  Private
exports.getUsers = async (req, res) => {
  try {
    // Get all users except the current user
    const users = await User.find({ _id: { $ne: req.user.id } })
      .select('-password')
      .sort({ username: 1 });

    // Get conversations for the current user to check for existing conversations
    const conversations = await Conversation.find({
      participants: req.user.id
    });

    // Add conversationId to users if they have chatted before
    const usersWithConversations = users.map(user => {
      const conversation = conversations.find(conv => 
        conv.participants.some(participant => 
          participant.toString() === user._id.toString()
        )
      );
      
      return {
        ...user.toObject(),
        conversationId: conversation?._id || null
      };
    });

    res.status(200).json({
      success: true,
      count: usersWithConversations.length,
      data: usersWithConversations,
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// @desc    Update user online status
// @route   PUT /api/users/status
// @access  Private
exports.updateStatus = async (req, res) => {
  try {
    const { isOnline } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        isOnline,
        lastSeen: isOnline ? new Date() : new Date()
      },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};
