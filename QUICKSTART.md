# 🚀 Quick Start Guide

## Step 1: Install Dependencies

```bash
cd D:\My Code\whatapp_sys
npm install
```

## Step 2: Start the Server

```bash
npm run dev
```

The server will start on `http://localhost:21465`

## Step 3: Connect WhatsApp

1. Open your browser to `http://localhost:21465`
2. Click "Generate Token"
3. Click "Start Session" button
4. WhatsApp Web will open (headless: false) showing a QR code
5. Scan the QR code with your WhatsApp on your phone
6. Once verified, the client interface will show "Connected to WhatsApp"

## Step 4: Send Messages

1. Enter a phone number (with country code, e.g., `5511999999999`)
2. Enter your message
3. Click "Send Message"

## Step 5: Multiple Clients

Any number of client devices can access the server via:
- **Web Browser**: http://localhost:21465/
- **REST API**: http://localhost:21465/api/*
- **WebSocket**: ws://localhost:21465/

## API Examples

### Send Message
```bash
curl -X POST "http://localhost:21465/api/send-message" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "session": "main-session",
    "token": "YOUR_TOKEN",
    "phone": "5511999999999",
    "message": "Hello from API!"
  }'
```

### Get Session Token
```bash
curl "http://localhost:21465/api/session/generate-token?session=main-session"
```

### Check Session Status
```bash
curl "http://localhost:21465/api/session/status"
```

### Get Message History
```bash
curl "http://localhost:21465/api/messages/5511999999999?session=main-session&token=YOUR_TOKEN&limit=50"
```

## WebSocket Example

```javascript
const socket = io('http://localhost:21465');

socket.on('qrCode', (data) => {
  console.log('QR Code:', data.data);
});

socket.emit('send-message', {
  session: 'main-session',
  token: 'YOUR_TOKEN',
  phone: '5511999999999',
  message: 'Hello via WebSocket!'
});
```

## Project Structure

```
whatapp_sys/
├── src/
│   ├── whatsapp.ts      # WPPConnect integration
│   └── server.ts        # Express + Socket.io server
├── public/
│   └── index.html       # Client interface
├── examples/
│   ├── client-example.js  # Node.js client example
│   └── server-test.js     # Server test script
├── tokens/              # Session storage (created automatically)
├── .env                 # Environment variables
└── package.json
```

## Troubleshooting

### WhatsApp not connecting
- Make sure Puppeteer is properly installed
- Check that the `tokens` directory exists and is writable
- Try with `headless: true` in .env file

### Multiple clients can't connect
- Check that WebSocket is properly configured
- Verify CORS settings in src/server.ts

### Messages not sending
- Check phone number format (with country code)
- Verify session token is valid
- Ensure WhatsApp session is logged in

## Configuration

Edit `.env` file to configure:
```env
PORT=21465
SESSION_SECRET=your-secret-key-change-in-production
SESSION_NAME=main-session
NODE_ENV=development
```

## Next Steps

1. **Production Deployment**:
   - Set `headless: true` in .env for production
   - Change SESSION_SECRET to a strong random string
   - Use HTTPS in production
   - Add rate limiting and authentication

2. **Custom Client**: Build your own client using the REST API or WebSocket

3. **Multi-Session Support**: Add multiple sessions (one per phone number) if needed
