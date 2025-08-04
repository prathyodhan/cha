const { sequelize, DataTypes } = require('../config/database');

// Import models
const User = require('./User')(sequelize, DataTypes);
const Chat = require('./Chat')(sequelize, DataTypes);
const Group = require('./Group')(sequelize, DataTypes);
const GroupMember = require('./GroupMember')(sequelize, DataTypes);

// =====================
// ✅ Associations Setup
// =====================

// 1. User ↔ Chat (One-to-Many)
User.hasMany(Chat, { foreignKey: 'userId', onDelete: 'CASCADE' });
Chat.belongsTo(User, { foreignKey: 'userId' });

// 2. Group ↔ Chat (One-to-Many)
Group.hasMany(Chat, { foreignKey: 'groupId', onDelete: 'CASCADE' });
Chat.belongsTo(Group, { foreignKey: 'groupId' });

// 3. Group ↔ User (Many-to-Many through GroupMember)
User.belongsToMany(Group, { through: GroupMember, foreignKey: 'userId' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'groupId' });

// ✅ 4. Group ↔ User (Creator of Group)
Group.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// ✅ 5. GroupMember ↔ (User & Group)
GroupMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
GroupMember.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });

// ✅ 6. Inverse relations with ALIASES
User.hasMany(GroupMember, { foreignKey: 'userId', onDelete: 'CASCADE' });
Group.hasMany(GroupMember, { foreignKey: 'groupId', as: 'members', onDelete: 'CASCADE' }); // ✅ ALIAS FIXED

// =====================
// ✅ Export models
// =====================
module.exports = {
  sequelize,
  User,
  Chat,
  Group,
  GroupMember
};
