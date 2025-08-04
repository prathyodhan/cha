const { Group, GroupMember, User } = require('../models');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');

// ✅ Extract User ID
function getUserId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const token = authHeader.replace("Bearer ", "");
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.id;
  } catch (err) {
    console.error("❌ JWT Verification Error:", err.message);
    return null;
  }
}

// ✅ Create Group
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

// ✅ Get User Groups
exports.getMyGroups = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    console.log("🔹 Fetching groups for user:", userId);

    const groups = await Group.findAll({
      include: [
        {
          model: GroupMember,
          as: 'members', // ✅ Must match alias in Group.js
          where: { userId },
          attributes: ['role', 'userId']
        }
      ]
    });

    console.log("✅ Groups found:", groups.length);
    res.json(groups);
  } catch (err) {
    console.error("❌ getMyGroups error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ Invite User
// ✅ Add User by Email
exports.addUserByEmail = async (req, res) => {
  const adminId = getUserId(req);
  if (!adminId) return res.status(401).json({ message: 'Unauthorized' });

  const { groupId, email } = req.body;
  if (!groupId || !email) return res.status(400).json({ message: 'Group ID and Email are required' });

  try {
    // Check if requester is admin
    const isAdmin = await GroupMember.findOne({
      where: { groupId, userId: adminId, role: 'admin' },
    });

    if (!isAdmin) {
      return res.status(403).json({ message: 'Only admins can add users' });
    }

    // Find user by email
    const userToAdd = await User.findOne({ where: { email } });
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already in group
    const existing = await GroupMember.findOne({
      where: { groupId, userId: userToAdd.id },
    });
    if (existing) {
      return res.status(400).json({ message: 'User already in group' });
    }

    // Add user to group
    await GroupMember.create({
      groupId,
      userId: userToAdd.id,
      role: 'member',
    });

    res.json({ success: true, message: 'User added to group' });
  } catch (err) {
    console.error("❌ Error in addUserByEmail:", err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};


// ✅ Promote User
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

// ✅ Remove User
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
// ✅ User Leaves Group
exports.leaveGroup = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { groupId } = req.body;

    if (!groupId) return res.status(400).json({ message: 'Group ID is required' });

    // Check membership
    const member = await GroupMember.findOne({ where: { groupId, userId } });
    if (!member) return res.status(404).json({ message: 'You are not a member of this group' });

    // Optional (safety): prevent last admin from leaving
    if (member.role === 'admin') {
      const adminCount = await GroupMember.count({ where: { groupId, role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'You are the last admin. Promote someone else before leaving.' });
      }
    }

    await GroupMember.destroy({ where: { groupId, userId } });
    res.json({ success: true, message: 'You left the group' });
  } catch (err) {
    console.error('❌ leaveGroup error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};


// ✅ Search Users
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
