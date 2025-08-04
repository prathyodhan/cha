// ✅ Import required modules and models
const { Op } = require('sequelize');
const { Chat, User } = require('../models');
const extractToken = require('../utils/extractToken');

// ✅ Send message to a group
exports.sendMessage = async (req, res) => {
  try {
    const userId = extractToken(req);
    if (!userId) return res.status(401).json({ message: 'Token missing or malformed' });

    const { message, groupId } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const chat = await Chat.create({
      message,
      userId,
      groupId
    });

    res.status(201).json({ message: 'Message sent', chat });
  } catch (err) {
    console.error('sendMessage error:', err);
    res.status(500).json({ message: 'Server error occurred' });
  }
};

// ✅ Get messages for a specific group
exports.getMessages = async (req, res) => {
  try {
    const { groupId, lastMessageId } = req.query;

    if (!groupId) {
      return res.status(400).json({ message: 'groupId is required' });
    }

    const whereCondition = {
      groupId,
      ...(lastMessageId ? { id: { [Op.gt]: lastMessageId } } : {})
    };

    const messages = await Chat.findAll({
      where: whereCondition,
      include: {
        model: User,
        attributes: ['name']
      },
      order: [['createdAt', 'ASC']]
    });

    res.status(200).json(messages);
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};
