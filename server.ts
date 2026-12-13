import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import {
  buildMembershipStatusEmailPayload,
  validateMembershipEmailInput,
  type MembershipEmailDecision,
} from './src/utils/emailNotifications.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfigFile {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseConfigFile {
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, 'firebase-applet-config.json'),
      'utf8'
    );
    return JSON.parse(raw) as FirebaseConfigFile;
  } catch {
    return {};
  }
}

const FIREBASE_CONFIG = loadFirebaseConfig();
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY?.trim() ||
  process.env.VITE_FIREBASE_API_KEY?.trim() ||
  FIREBASE_CONFIG.apiKey ||
  '';
const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID?.trim() ||
  process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
  FIREBASE_CONFIG.projectId ||
  '';
const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID?.trim() ||
  process.env.VITE_FIREBASE_DATABASE_ID?.trim() ||
  FIREBASE_CONFIG.firestoreDatabaseId ||
  '(default)';
const BOOTSTRAPPED_ADMIN_EMAIL = (
  process.env.ADMIN_BOOTSTRAP_EMAIL?.trim() || 'moha.abushrida@fit.sebhau.edu.ly'
).toLowerCase();

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email?: string } | null> {
  if (!idToken || !FIREBASE_API_KEY) {
    return null;
  }
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      return null;
    }
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

async function verifyMembershipApprovalAuthority(
  caller: { uid: string; email?: string },
  idToken: string
): Promise<boolean> {
  if (caller.email && caller.email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  if (!FIREBASE_PROJECT_ID || !idToken) {
    return false;
  }
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/roles/${encodeURIComponent(
      caller.uid
    )}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) {
      return false;
    }
    const docData = (await res.json()) as {
      fields?: {
        role?: { stringValue?: string };
        grantedPermissions?: {
          arrayValue?: { values?: Array<{ stringValue?: string }> };
        };
      };
    };
    const role = docData.fields?.role?.stringValue ?? '';
    if (role === 'super_admin') {
      return true;
    }
    const perms =
      docData.fields?.grantedPermissions?.arrayValue?.values?.map((v) => v.stringValue ?? '') ?? [];
    return perms.includes('membership_approvals');
  } catch {
    return false;
  }
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  return raw.replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
}

async function dispatchEmail(payload: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{
  delivered: boolean;
  deliveryStatus: 'sent' | 'queued_no_smtp' | 'failed';
  provider: string;
  errorMessage?: string;
}> {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || '587');
  const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser || 'ITSU Portal <noreply@itsu.it.edu.ly>';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return {
        delivered: true,
        deliveryStatus: 'sent',
        provider: 'smtp',
      };
    } catch (error) {
      return {
        delivered: false,
        deliveryStatus: 'failed',
        provider: 'smtp',
        errorMessage: sanitizeErrorMessage(error),
      };
    }
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom =
    process.env.RESEND_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    'ITSU Portal <onboarding@resend.dev>';

  if (resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
      });
      if (!res.ok) {
        const bodyText = await res.text().catch(() => '');
        return {
          delivered: false,
          deliveryStatus: 'failed',
          provider: 'resend',
          errorMessage: sanitizeErrorMessage(`Resend ${res.status}: ${bodyText}`),
        };
      }
      return {
        delivered: true,
        deliveryStatus: 'sent',
        provider: 'resend',
      };
    } catch (error) {
      return {
        delivered: false,
        deliveryStatus: 'failed',
        provider: 'resend',
        errorMessage: sanitizeErrorMessage(error),
      };
    }
  }

  return {
    delivered: false,
    deliveryStatus: 'queued_no_smtp',
    provider: 'none',
  };
}

const EMAIL_RATE_LIMIT_WINDOW_MS = 60_000;
const EMAIL_RATE_LIMIT_MAX_REQUESTS = 30;
const emailRateLimitStore = new Map<string, number[]>();

function checkEmailRateLimit(key: string): boolean {
  const now = Date.now();
  const windowStart = now - EMAIL_RATE_LIMIT_WINDOW_MS;
  const recent = (emailRateLimitStore.get(key) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= EMAIL_RATE_LIMIT_MAX_REQUESTS) {
    emailRateLimitStore.set(key, recent);
    return false;
  }
  recent.push(now);
  emailRateLimitStore.set(key, recent);
  if (emailRateLimitStore.size > 500) {
    for (const [k, timestamps] of emailRateLimitStore.entries()) {
      if (timestamps.every((ts) => ts <= windowStart)) {
        emailRateLimitStore.delete(k);
      }
    }
  }
  return true;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasSmtp = Boolean(
      process.env.SMTP_HOST?.trim() &&
        process.env.SMTP_USER?.trim() &&
        process.env.SMTP_PASS?.trim()
    );
    const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
    res.json({
      ok: true,
      firebaseConfigured: Boolean(FIREBASE_API_KEY && FIREBASE_PROJECT_ID),
      emailTransport: hasSmtp ? 'smtp' : hasResend ? 'resend' : 'none',
    });
  });

  app.post(
    '/api/notifications/membership-status-email',
    async (req: Request, res: Response) => {
      const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);
      if (!checkEmailRateLimit(`ip:${clientIp}`)) {
        res.status(429).json({
          ok: false,
          error: 'Too many requests; please wait a minute before retrying.',
        });
        return;
      }

      const authHeader = req.headers.authorization ?? '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verifiedCaller = await verifyFirebaseIdToken(token);
      if (!verifiedCaller) {
        res.status(401).json({
          ok: false,
          error: 'Unauthorized: valid Firebase ID token is required.',
        });
        return;
      }

      if (!checkEmailRateLimit(`uid:${verifiedCaller.uid}`)) {
        res.status(429).json({
          ok: false,
          error: 'Too many requests for this account; please wait a minute before retrying.',
        });
        return;
      }

      const isAuthorized = await verifyMembershipApprovalAuthority(verifiedCaller, token);
      if (!isAuthorized) {
        res.status(403).json({
          ok: false,
          error: 'Forbidden: membership approval permission is required.',
        });
        return;
      }

      const body = (req.body ?? {}) as {
        recipientEmail?: string;
        recipientName?: string;
        studentId?: string;
        status?: MembershipEmailDecision;
        cardNumber?: string;
        rejectionReason?: string;
      };

      const validationError = validateMembershipEmailInput(body);
      if (validationError) {
        res.status(400).json({ ok: false, error: validationError });
        return;
      }

      const emailPayload = buildMembershipStatusEmailPayload({
        recipientEmail: body.recipientEmail ?? '',
        recipientName: body.recipientName ?? '',
        studentId: body.studentId ?? '',
        status: body.status as MembershipEmailDecision,
        cardNumber: body.cardNumber,
        rejectionReason: body.rejectionReason,
      });

      const result = await dispatchEmail(emailPayload);
      res.json({
        ok: true,
        delivered: result.delivered,
        deliveryStatus: result.deliveryStatus,
        provider: result.provider,
        subject: emailPayload.subject,
        ...(result.errorMessage ? { errorMessage: result.errorMessage } : {}),
      });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { index: false }));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ITSU server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
