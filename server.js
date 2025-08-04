const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const { sequelize, Chat, User } = require('./models');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ✅ Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// ✅ Routes
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const groupRoutes = require('./routes/group'); 

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/groups', groupRoutes); 

// ✅ Serve Frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// ============================
// ✅ Socket.IO Real-Time Chat with Groups
// ============================
io.on('connection', (socket) => {
  console.log('✅ User connected to socket');

  // ✅ User joins a specific group room
  socket.on('joinGroup', (groupId) => {
    if (!groupId) return;
    socket.join(`group_${groupId}`);
    console.log(`✅ User joined group_${groupId}`);
  });

  // ✅ User leaves a group room when switching
  socket.on('leaveGroup', (groupId) => {
    socket.leave(`group_${groupId}`);
    console.log(`🚪 User left group_${groupId}`);
  });

  // ✅ Send message to a specific group
  socket.on('sendMessage', async (data) => {
    try {
      if (!data.groupId || !data.userId || !data.message?.trim()) {
        console.log('⚠️ Invalid message data');
        return;
      }

      // ✅ Save message to DB with groupId
      const chat = await Chat.create({
        message: data.message,
        userId: data.userId,
        groupId: data.groupId
      });

      // ✅ Get sender info
      const user = await User.findByPk(data.userId);

      const payload = {
        sender: user?.name || 'Unknown',
        message: chat.message,
        groupId: data.groupId,
        createdAt: chat.createdAt
      };

      // ✅ Broadcast only to the users in that group
      io.to(`group_${data.groupId}`).emit('newMessage', payload);
      console.log(`📢 Message sent to group_${data.groupId}`);
    } catch (err) {
      console.error('❌ Socket message error:', err);
    }
  });

  // ✅ Handle Disconnect
  socket.on('disconnect', () => {
    console.log('❌ User disconnected from socket');
  });
});

// ============================
// ✅ Start Server
// ============================
sequelize.sync()
  .then(() => {
    console.log('✅ Database connected and synced');
    server.listen(process.env.PORT || 3000, () => {
      console.log(`✅ Server running at http://localhost:${process.env.PORT || 3000}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to connect to database:', err);
  });
