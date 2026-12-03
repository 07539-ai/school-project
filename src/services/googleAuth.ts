import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signOut,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase safely without throwing duplicate app errors
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Scopes matching OAuth setup
export const SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.events',
];

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  try {
    return onAuthStateChanged(
      auth,
      async (user: User | null) => {
        if (user) {
          if (cachedAccessToken) {
            if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
          } else if (!isSigningIn) {
            cachedAccessToken = null;
            if (onAuthFailure) onAuthFailure();
          }
        } else {
          cachedAccessToken = null;
          if (onAuthFailure) onAuthFailure();
        }
      },
      (error) => {
        console.warn('Auth state listener error:', error);
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    );
  } catch (err) {
    console.warn('Failed to attach auth state listener:', err);
    return () => {};
  }
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ไม่สามารถรับ Access Token จาก Google ได้');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign In error:', error);
    if (error?.code === 'auth/popup-closed-by-user') {
      throw new Error('หน้าต่างเข้าสู่ระบบถูกปิดก่อนดำเนินการเสร็จสิ้น');
    } else if (error?.code === 'auth/popup-blocked') {
      throw new Error('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัป');
    } else if (error?.code === 'auth/cancelled-popup-request') {
      throw new Error('มีการเปิดหน้าต่างลงชื่อเข้าใช้อยู่แล้ว');
    }
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logout = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

/**
 * Base64 URL encode utility for UTF-8 strings (supports Thai language characters safely)
 */
function utf8ToBase64Url(str: string): string {
  const utf8Bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Send an email via Google Workspace Gmail API
 */
export async function sendGmailEmail({
  to,
  subject,
  htmlBody,
  senderName = 'โรงเรียนจิตรลดา',
}: {
  to: string;
  subject: string;
  htmlBody: string;
  senderName?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const token = getAccessToken();
  if (!token) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบด้วย Google ก่อนส่งอีเมล' };
  }

  try {
    // Construct RFC 2822 formatted message with base64 encoded subject for Thai characters
    const encodedSubject = `=?utf-8?B?${btoa(
      unescape(encodeURIComponent(subject))
    )}?=`;
    const encodedSender = `=?utf-8?B?${btoa(
      unescape(encodeURIComponent(senderName))
    )}?=`;

    const rawMessage = [
      `From: ${encodedSender} <me>`,
      `To: ${to}`,
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=utf-8',
      '',
      htmlBody,
    ].join('\r\n');

    const base64UrlMessage = utf8ToBase64Url(rawMessage);

    const response = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: base64UrlMessage,
        }),
      }
    );

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || `Gmail API Error: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, messageId: data.id };
  } catch (err: any) {
    console.error('Failed to send email via Gmail:', err);
    return { success: false, error: err.message || 'ส่งอีเมลไม่สำเร็จ' };
  }
}

/**
 * Create a deadline reminder event in Google Calendar
 */
export async function createCalendarReminderEvent({
  title,
  description,
  startIso,
  endIso,
  location,
}: {
  title: string;
  description: string;
  startIso: string;
  endIso: string;
  location?: string;
}): Promise<{ success: boolean; eventId?: string; htmlLink?: string; error?: string }> {
  const token = getAccessToken();
  if (!token) {
    return { success: false, error: 'กรุณาเข้าสู่ระบบด้วย Google ก่อนบันทึกลงปฏิทิน' };
  }

  try {
    const event = {
      summary: `[กำหนดส่ง] ${title}`,
      description: `${description}\n\nบันทึกจากระบบส่งใบตอบรับออนไลน์`,
      location: location || 'ออนไลน์',
      start: {
        dateTime: startIso,
        timeZone: 'Asia/Bangkok',
      },
      end: {
        dateTime: endIso,
        timeZone: 'Asia/Bangkok',
      },
      colorId: '11', // Red/Flamingo for urgent deadline reminder
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 1440 }, // 1 day before
          { method: 'popup', minutes: 180 },  // 3 hours before
          { method: 'email', minutes: 1440 }, // email 1 day before
        ],
      },
    };

    const response = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    );

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || `Calendar API Error: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, eventId: data.id, htmlLink: data.htmlLink };
  } catch (err: any) {
    console.error('Failed to create calendar event:', err);
    return { success: false, error: err.message || 'บันทึกลงปฏิทินไม่สำเร็จ' };
  }
}
