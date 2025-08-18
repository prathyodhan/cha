const { Group, GroupMember, User } = require('../models');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');

function getUserId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const token = authHeader.replace("Bearer ", "");
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.id;
  } catch (err) {
    console.error("JWT Verification Error:", err.message);
    return null;
  }
}

exports.createGroup = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Group name is required' });

    const group = await Group.create({ name, createdBy: userId });
    await GroupMember.create({ groupId: group.id, userId, role: 'admin' });

    res.status(201).json({ success: true, group });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyGroups = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const groups = await Group.findAll({
      include: [
        {
          model: GroupMember,
          as: 'members',
          where: { userId },
          attributes: ['role', 'userId']
        }
      ]
    });

    res.json(groups);
  } catch (err) {
    console.error("getMyGroups error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.addUserByEmail = async (req, res) => {
  const adminId = getUserId(req);
  if (!adminId) return res.status(401).json({ message: 'Unauthorized' });

  const { groupId, email } = req.body;
  if (!groupId || !email) return res.status(400).json({ message: 'Group ID and Email are required' });

  try {
    const isAdmin = await GroupMember.findOne({
      where: { groupId, userId: adminId, role: 'admin' },
    });
    if (!isAdmin) {
      return res.status(403).json({ message: 'Only admins can add users' });
    }

    const userToAdd = await User.findOne({ where: { email } });
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existing = await GroupMember.findOne({
      where: { groupId, userId: userToAdd.id },
    });
    if (existing) {
      return res.status(400).json({ message: 'User already in group' });
    }

    await GroupMember.create({
      groupId,
      userId: userToAdd.id,
      role: 'member',
    });

    res.json({ success: true, message: 'User added to group' });
  } catch (err) {
    console.error("Error in addUserByEmail:", err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.promoteToAdmin = async (req, res) => {
  try {
    const adminId = getUserId(req);
    const { groupId, userId } = req.body;

    const isAdmin = await GroupMember.findOne({ where: { groupId, userId: adminId, role: 'admin' } });
    if (!isAdmin) return res.status(403).json({ message: 'Only admin can promote' });

    await GroupMember.update({ role: 'admin' }, { where: { groupId, userId } });
    res.json({ success: true, message: 'Promoted to admin' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.removeUser = async (req, res) => {
  try {
    const adminId = getUserId(req);
    const { groupId, userId } = req.body;

    const isAdmin = await GroupMember.findOne({ where: { groupId, userId: adminId, role: 'admin' } });
    if (!isAdmin) return res.status(403).json({ message: 'Only admin can remove users' });

    await GroupMember.destroy({ where: { groupId, userId } });
    res.json({ success: true, message: 'User removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.leaveGroup = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { groupId } = req.body;

    if (!groupId) return res.status(400).json({ message: 'Group ID is required' });

    const member = await GroupMember.findOne({ where: { groupId, userId } });
    if (!member) return res.status(404).json({ message: 'You are not a member of this group' });

    if (member.role === 'admin') {
      const adminCount = await GroupMember.count({ where: { groupId, role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'You are the last admin. Promote someone else before leaving.' });
      }
    }

    await GroupMember.destroy({ where: { groupId, userId } });
    res.json({ success: true, message: 'You left the group' });
  } catch (err) {
    console.error('leaveGroup error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const q = req.query.q;
    const users = await User.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${q}%` } },
          { email: { [Op.like]: `%${q}%` } },
          { phone: { [Op.like]: `%${q}%` } }
        ]
      },
      attributes: ['id', 'name', 'email', 'phone']
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

