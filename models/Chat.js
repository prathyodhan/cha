module.exports = (sequelize, DataTypes) => {
  const Chat = sequelize.define('Chat', {
    message: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: true, // ✅ allow null for 1-to-1 chats
    },
  });
  return Chat;
};
