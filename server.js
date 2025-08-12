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

// ✅ Attach io instance to app so controllers can use it
app.set('io', io);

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
  console.log('✅ User connected:', socket.id);

  // ✅ Join group room
  socket.on('joinGroup', (groupId) => {
    if (!groupId) return;
    socket.join(`group_${groupId}`);
    console.log(`✅ ${socket.id} joined group_${groupId}`);
  });

  // ✅ Leave group room
  socket.on('leaveGroup', (groupId) => {
    socket.leave(`group_${groupId}`);
    console.log(`🚪 ${socket.id} left group_${groupId}`);
  });

  // ✅ Handle new message
  socket.on('sendMessage', async (data) => {
    try {
      const { message, userId, groupId } = data;
      if (!message?.trim() || !userId || !groupId) return;

      const chat = await Chat.create({ message, userId, groupId });
      const user = await User.findByPk(userId);

      const payload = {
        sender: user?.name || 'Unknown',
        message: chat.message,
        groupId,
        createdAt: chat.createdAt
      };

      io.to(`group_${groupId}`).emit('newMessage', payload);
      console.log(`📨 Message broadcasted to group_${groupId}`);
    } catch (err) {
      console.error('❌ Error sending message:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
  });
});

// ============================
// ✅ Start Server
// ============================
sequelize.sync()
  .then(() => {
    console.log('✅ Database connected and synced');
    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`✅ Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => console.error('❌ Database connection failed:', err));
