const { sequelize, DataTypes } = require('../config/database');

const User = require('./User')(sequelize, DataTypes);
const Chat = require('./Chat')(sequelize, DataTypes);
const Group = require('./Group')(sequelize, DataTypes);
const GroupMember = require('./GroupMember')(sequelize, DataTypes);

User.hasMany(Chat, { foreignKey: 'userId', onDelete: 'CASCADE' });
Chat.belongsTo(User, { foreignKey: 'userId' });

Group.hasMany(Chat, { foreignKey: 'groupId', onDelete: 'CASCADE' });
Chat.belongsTo(Group, { foreignKey: 'groupId' });

User.belongsToMany(Group, { through: GroupMember, foreignKey: 'userId' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'groupId' });

Group.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

GroupMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
GroupMember.belongsTo(Group, { foreignKey: 'groupId', as: 'group' });

User.hasMany(GroupMember, { foreignKey: 'userId', onDelete: 'CASCADE' });
Group.hasMany(GroupMember, { foreignKey: 'groupId', as: 'members', onDelete: 'CASCADE' });

module.exports = {
  sequelize,
  User,
  Chat,
  Group,
  GroupMember
};
