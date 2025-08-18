module.exports = (sequelize, DataTypes) => {
  const Chat = sequelize.define('Chat', {
    message: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: true, 
    },
  });
  return Chat;
};
