# WhatsApp System

A multi-client WhatsApp access system built with Express.js, Socket.io, and WPPConnect. This system allows multiple client devices to access a single WhatsApp session for reading and writing messages.

## 🎯 Features

- **Single WhatsApp Connection**: Connect one WhatsApp account to the server
- **Multi-Client Access**: Multiple clients can connect simultaneously
- **Real-time Events**: WebSocket-based real-time message and status updates
- **HTTP API**: RESTful API for message sending and retrieval
- **Authentication**: Secure session token-based authentication
- **Message History**: View chat history for any contact
- **Beautiful UI**: Intuitive web interface for client access

## 📋 Architecture

```
[WhatsApp Login (1 person)] → [WPPConnect Server] → [8+ Client Devices]
                    ↓                                    ↓
              [WhatsApp Session]                    [Read/Write API]
```

## 🚀 Installation

1. Navigate to the project directory:
```bash
cd D:\My Code\whatapp_sys
```

2. Install dependencies:
```bash
npm install
```

3. Copy and configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` to configure your settings:
```env
PORT=21465
SESSION_SECRET=your-secret-key-change-in-production
SESSION_NAME=main-session
NODE_ENV=development
```

## 🏃‍♂️ Running the Server

### Development Mode (with TypeScript)
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

The server will start on `http://localhost:21465`

## 🔑 Authentication

1. Generate a session token:
```bash
GET /api/session/generate-token?session=main-session
```

2. Use the token to authenticate client requests:
```bash
Authorization: Bearer $2b$10$...
```

## 📡 API Endpoints

### Session Management
- `GET /api/session/status` - Check session status
- `GET /api/session/qrcode` - Get QR code and phone code status
- `POST /api/session/start` - Start WhatsApp session
- `GET /api/session/generate-token` - Generate session token

### Message Operations
- `POST /api/send-message` - Send a message
- `GET /api/messages/:phone` - Get message history

### Chat Operations
- `GET /api/chat/:phone` - Get chat information
- `GET /api/contact/:phone` - Get contact information

## 🌐 WebSocket Events

### Server → Client
- `connection-status` - Connection status update
- `session-status` - Session status changes
- `qrCode` - QR code received
- `phoneCode` - Phone verification code
- `session-logged` - Session successfully logged in
- `received-message` - Incoming message received
- `mensagem-enviada` - Message sent successfully
- `messages-received` - Message history received
- `chat-info` - Chat information received
- `error` - Error occurred

### Client → Server
- `send-message` - Send a message
- `get-messages` - Get message history
- `get-chat-info` - Get chat information
- `verify-phone-code` - Verify phone code

## 🎨 Client Interface

Open `http://localhost:21465` in your browser to access the client interface:

1. **Generate Token**: Click "Generate Token" button
2. **Start Session**: Click "Start Session" to connect WhatsApp
3. **Scan QR Code**: Use WhatsApp on your phone to scan the QR code
4. **Send Messages**: Enter phone number and message, then send
5. **View Messages**: See incoming messages in real-time

## 📱 Client Usage Examples

### Using cURL

```bash
# Send a message
curl -X POST "http://localhost:21465/api/send-message" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "session": "main-session",
    "token": "YOUR_TOKEN",
    "phone": "5511999999999",
    "message": "Hello from client!"
  }'

# Get message history
curl -X GET "http://localhost:21465/api/messages/5511999999999?session=main-session&token=YOUR_TOKEN"
```

### Using JavaScript (Fetch API)

```javascript
// Send message
fetch('http://localhost:21465/api/send-message', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN'
  },
  body: JSON.stringify({
    session: 'main-session',
    token: 'YOUR_TOKEN',
    phone: '5511999999999',
    message: 'Hello!'
  })
});

// Listen for real-time messages
const socket = io('http://localhost:21465');

socket.on('received-message', (data) => {
  console.log('New message:', data);
});
```

### Using WebSocket

```javascript
const socket = io('http://localhost:21465');

socket.on('qrCode', (data) => {
  console.log('QR Code:', data.data);
});

socket.emit('send-message', {
  session: 'main-session',
  token: 'YOUR_TOKEN',
  phone: '5511999999999',
  message: 'Hello!'
});
```

## 🔒 Security Notes

- **Session Secret**: Change `SESSION_SECRET` in `.env` to a strong random string
- **HTTPS**: Use HTTPS in production to protect tokens and messages
- **Rate Limiting**: Implement rate limiting to prevent abuse
- **Token Storage**: Tokens should be stored securely in production

## 📁 Project Structure

```
whatapp_sys/
├── src/
│   ├── whatsapp.ts      # WPPConnect integration
│   └── server.ts        # Express + Socket.io server
├── public/
│   └── index.html       # Client interface
├── tokens/              # Session storage (created automatically)
├── .env                 # Environment variables
├── .env.example         # Environment template
├── package.json
└── README.md
```

## 🐛 Troubleshooting

### WhatsApp not connecting
- Make sure Puppeteer is properly installed
- Check that the `tokens` directory exists and is writable
- Verify that WhatsApp Web works in your browser

### Multiple clients can't connect
- Ensure WebSocket is properly configured
- Check CORS settings in `server.ts`
- Verify session token authentication

### Messages not sending
- Check that the phone number format is correct (with country code)
- Verify the session token is valid
- Ensure WhatsApp session is properly logged in

## 📄 License

MIT

## 🤝 Support

For issues and questions:
- Check the [WPPConnect GitHub Repository](https://github.com/wppconnect-team/wppconnect)
- Join the [WPPConnect Discord](https://discord.gg/JU5JGGKGNG)

## 🙏 Credits

Built with [WPPConnect](https://github.com/wppconnect-team/wppconnect) and [Socket.io](https://socket.io/)
