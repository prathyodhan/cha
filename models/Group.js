module.exports = (sequelize, DataTypes) => {
  const Group = sequelize.define('Group', {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  }, {
    tableName: 'Groups',
    freezeTableName: true
  });

  Group.associate = (models) => {
    Group.belongsTo(models.User, { foreignKey: 'createdBy', as: 'creator' });
    Group.hasMany(models.GroupMember, { foreignKey: 'groupId', as: 'members' }); // ✅ this alias MUST match query
    Group.hasMany(models.Chat, { foreignKey: 'groupId', as: 'chats' });
  };

  return Group;
};
