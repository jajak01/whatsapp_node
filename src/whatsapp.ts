import { Whatsapp } from '@wppconnect-team/wppconnect';

let whatsappClient: any = null;
let isConnected = false;
let qrCode: string | null = null;
let phoneCode: string | null = null;
let isPhoneVerified = false;

export interface WPPConfig {
  session: string;
  puppeteerOptions: {
    headless: boolean;
    args: string[];
    userDataDir: string;
  };
  catchQR: boolean;
  catchEvent: boolean;
  autoClose: boolean;
  logQR: boolean;
  devtools: boolean;
  browserArgs: string[];
}

const defaultConfig: WPPConfig = {
  session: 'main-session',
  puppeteerOptions: {
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    userDataDir: './tokens/session-data',
  },
  catchQR: true,
  catchEvent: true,
  autoClose: false,
  logQR: true,
  devtools: false,
  browserArgs: ['--no-sandbox', '--disable-setuid-sandbox'],
};

// Initialize WhatsApp
export async function initializeWhatsApp(config: WPPConfig = defaultConfig): Promise<any> {
  try {
    console.log('🔧 Initializing WhatsApp...');

    const wppconnect = require('@wppconnect-team/wppconnect');
    whatsappClient = await wppconnect.create({
      session: config.session,
      puppeteerOptions: config.puppeteerOptions,
      catchQR: config.catchQR,
      catchEvent: config.catchEvent,
      autoClose: config.autoClose,
      logQR: config.logQR,
      devtools: config.devtools,
      browserArgs: config.browserArgs,
    });

    // Event Listeners
    if (whatsappClient && whatsappClient.onStateChange) {
      whatsappClient.onStateChange((state: any) => {
        console.log('📱 WhatsApp State:', state);
      });
    }

    if (whatsappClient && whatsappClient.onMessage) {
      whatsappClient.onMessage(async (msg: any) => {
        console.log('📨 New message:', msg.body);
        return true;
      });
    }

    if (whatsappClient && whatsappClient.onQRReceived) {
      whatsappClient.onQRReceived((qr: any) => {
        qrCode = qr;
        console.log('📱 QR Code received:', qr.substring(0, 20) + '...');
      });
    }

    if (whatsappClient && whatsappClient.onStateChange) {
      whatsappClient.onStateChange((state: any) => {
        console.log('🔌 Connection state:', state);
      });
    }

    // Connect to WhatsApp
    await whatsappClient.start();

    console.log('✅ WhatsApp client initialized successfully');
    isConnected = true;

    return whatsappClient;
  } catch (error) {
    console.error('❌ Error initializing WhatsApp:', error);
    throw error;
  }
}

// Export helper functions
export async function sendText(phone: string, message: string, options: any = {}) {
  if (!whatsappClient) throw new Error('WhatsApp client not initialized');

  try {
    const result = await whatsappClient.sendText(phone, message, options);
    return result;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}

export async function getChatMessages(phone: string, limit: number = 50) {
  if (!whatsappClient) throw new Error('WhatsApp client not initialized');

  try {
    const messages = await whatsappClient.getChatMessages(phone, limit);
    return messages;
  } catch (error) {
    console.error('Error getting messages:', error);
    throw error;
  }
}

export async function getChatInfo(phone: string) {
  if (!whatsappClient) throw new Error('WhatsApp client not initialized');

  try {
    const chat = await whatsappClient.getChatById(phone);
    return {
      name: chat.name,
      type: chat.type || 'UNKNOWN',
      isGroup: chat.isGroup || false,
      isReadOnly: chat.isReadOnly || false,
      isEnterprise: chat.isEnterprise || false,
    };
  } catch (error) {
    console.error('Error getting chat info:', error);
    throw error;
  }
}

export async function getContactInfo(phone: string) {
  if (!whatsappClient) throw new Error('WhatsApp client not initialized');

  try {
    const contact = await whatsappClient.getContactById(phone);
    return {
      name: contact.name,
      pushname: contact.pushname,
      isContact: contact.isContact,
      isBlock: contact.isBlock,
    };
  } catch (error) {
    console.error('Error getting contact info:', error);
    throw error;
  }
}

export function getClient(): any {
  return whatsappClient;
}

export function getClientState() {
  return {
    isConnected,
    hasQRCode: !!qrCode,
    hasPhoneCode: !!phoneCode,
    isPhoneVerified,
    qrCode,
    phoneCode,
  };
}

export function updatePhoneCode(code: string) {
  phoneCode = code;
  isPhoneVerified = false;
}

export function setPhoneVerified() {
  isPhoneVerified = true;
}

export function getSessionStatus() {
  if (!whatsappClient) {
    return {
      status: 'disconnected',
      message: 'WhatsApp client not initialized',
    };
  }

  return {
    status: isConnected ? 'connected' : 'disconnected',
    session: whatsappClient.session,
  };
}
