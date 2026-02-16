import express, { Request, Response } from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeWhatsApp } from './whatsapp';
import { getClient, getClientState, sendText, getChatMessages, getChatInfo, getContactInfo } from './whatsapp';
import bcrypt from 'bcrypt';

dotenv.config();

const PORT = process.env.PORT || 21465;
const SESSION_SECRET = process.env.SESSION_SECRET || 'your-secret-key-change-in-production';

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io with CORS
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Generate token for session
export function generateSessionToken(session: string): string {
  const hash = bcrypt.hashSync(session + SESSION_SECRET, 10);
  return hash;
}

export function verifySessionToken(token: string, session: string): boolean {
  return bcrypt.compareSync(session + SESSION_SECRET, token);
}

// Routes
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'WhatsApp System API',
    version: '1.0.0',
    endpoints: {
      session: '/api/session',
      qr: '/api/session/qrcode',
      status: '/api/session/status',
      startSession: '/api/session/start',
      send: '/api/send-message',
      messages: '/api/messages/:phone',
      chatInfo: '/api/chat/:phone',
      contactInfo: '/api/contact/:phone',
    },
    docs: '/docs',
  });
});

// Session routes
app.get('/api/session/status', async (req: Request, res: Response) => {
  try {
    const clientState = getClientState();
    res.json({
      status: 'success',
      data: clientState,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

app.get('/api/session/qrcode', async (req: Request, res: Response) => {
  try {
    const clientState = getClientState();
    res.json({
      status: 'success',
      data: {
        qrCode: clientState.qrCode,
        hasPhoneCode: clientState.hasPhoneCode,
        isPhoneVerified: clientState.isPhoneVerified,
        hasQRCode: clientState.hasQRCode,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

app.post('/api/session/start', async (req: Request, res: Response) => {
  try {
    const { session, secretKey } = req.body;

    if (!session) {
      return res.status(400).json({
        status: 'error',
        message: 'Session name is required',
      });
    }

    // Initialize WhatsApp
    const whatsappClient = await initializeWhatsApp({
      session: session,
      puppeteerOptions: {
        headless: false,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        userDataDir: `./tokens/${session}`,
      },
      catchQR: true,
      catchEvent: true,
      autoClose: false,
      logQR: true,
      devtools: false,
      browserArgs: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    res.json({
      status: 'success',
      message: 'WhatsApp session initialized',
      session: session,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to initialize session',
    });
  }
});

app.get('/api/session/generate-token', async (req: Request, res: Response) => {
  try {
    const { session } = req.query;

    if (!session) {
      return res.status(400).json({
        status: 'error',
        message: 'Session name is required',
      });
    }

    const token = generateSessionToken(session as string);
    res.json({
      status: 'success',
      data: {
        session: session,
        token: token,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to generate token',
    });
  }
});

// Send message route
app.post('/api/send-message', async (req: Request, res: Response) => {
  try {
    const { session, token, phone, message, options = {} } = req.body;

    // Verify session token
    if (!verifySessionToken(token as string, session as string)) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid session token',
      });
    }

    if (!phone) {
      return res.status(400).json({
        status: 'error',
        message: 'Phone number is required',
      });
    }

    if (!message) {
      return res.status(400).json({
        status: 'error',
        message: 'Message is required',
      });
    }

    // Send message
    const result = await sendText(phone, message, options);

    // Broadcast to all connected clients
    io.emit('mensagem-enviada', {
      phone,
      message,
      timestamp: new Date().toISOString(),
      result,
    });

    res.json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to send message',
    });
  }
});

// Get messages route
app.get('/api/messages/:phone', async (req: Request, res: Response) => {
  try {
    const { session, token, limit = 50 } = req.query;

    // Verify session token
    if (!verifySessionToken(token as string, session as string)) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid session token',
      });
    }

    const messages = await getChatMessages(req.params.phone as string, parseInt(limit as string));

    res.json({
      status: 'success',
      data: {
        phone: req.params.phone,
        count: messages.length,
        messages,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to get messages',
    });
  }
});

// Get chat info route
app.get('/api/chat/:phone', async (req: Request, res: Response) => {
  try {
    const { session, token } = req.query;

    // Verify session token
    if (!verifySessionToken(token as string, session as string)) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid session token',
      });
    }

    const phone = Array.isArray(req.params.phone) ? req.params.phone[0] : (req.params.phone || '');
    const chatInfo = await getChatInfo(phone);

    res.json({
      status: 'success',
      data: chatInfo,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to get chat info',
    });
  }
});

// Get contact info route
app.get('/api/contact/:phone', async (req: Request, res: Response) => {
  try {
    const { session, token } = req.query;

    // Verify session token
    if (!verifySessionToken(token as string, session as string)) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid session token',
      });
    }

    const phone = Array.isArray(req.params.phone) ? req.params.phone[0] : (req.params.phone || '');
    const contactInfo = await getContactInfo(phone);

    res.json({
      status: 'success',
      data: contactInfo,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to get contact info',
    });
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  // Send initial connection status
  socket.emit('connection-status', {
    status: 'connected',
    message: 'Connected to WhatsApp server',
  });

  // Send current session status on connect
  const clientState = getClientState();
  socket.emit('session-status', clientState);

  // Listen for message sending from client
  socket.on('send-message', async (data) => {
    const { session, token, phone, message, options } = data;

    // Verify session token
    if (!verifySessionToken(token, session)) {
      socket.emit('error', {
        status: 'error',
        message: 'Invalid session token',
      });
      return;
    }

    try {
      const result = await sendText(phone, message, options);

      // Broadcast to all connected clients
      io.emit('mensagem-enviada', {
        phone,
        message,
        timestamp: new Date().toISOString(),
        result,
        source: socket.id,
      });

      socket.emit('mensagem-enviada', {
        phone,
        message,
        timestamp: new Date().toISOString(),
        result,
        source: socket.id,
        broadcast: true,
      });
    } catch (error) {
      socket.emit('error', {
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to send message',
      });
    }
  });

  // Listen for request to get messages
  socket.on('get-messages', async (data) => {
    const { session, token, phone, limit } = data;

    // Verify session token
    if (!verifySessionToken(token, session)) {
      socket.emit('error', {
        status: 'error',
        message: 'Invalid session token',
      });
      return;
    }

    try {
      const messages = await getChatMessages(phone, limit);

      socket.emit('messages-received', {
        phone,
        count: messages.length,
        messages,
      });
    } catch (error) {
      socket.emit('error', {
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to get messages',
      });
    }
  });

  // Listen for request to get chat info
  socket.on('get-chat-info', async (data) => {
    const { session, token, phone } = data;

    // Verify session token
    if (!verifySessionToken(token, session)) {
      socket.emit('error', {
        status: 'error',
        message: 'Invalid session token',
      });
      return;
    }

    try {
      const chatInfo = await getChatInfo(phone);

      socket.emit('chat-info', {
        phone,
        ...chatInfo,
      });
    } catch (error) {
      socket.emit('error', {
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to get chat info',
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Start server
server.listen(PORT, () => {
  console.log('🚀 WhatsApp System Server running on port', PORT);
  console.log('📍 API Endpoints:');
  console.log('   • GET  /api/session/status');
  console.log('   • GET  /api/session/qrcode');
  console.log('   • POST /api/session/start');
  console.log('   • POST /api/send-message');
  console.log('   • GET  /api/messages/:phone');
  console.log('   • GET  /api/chat/:phone');
  console.log('   • GET  /api/contact/:phone');
  console.log('📍 WebSocket: ws://localhost:' + PORT);
});
