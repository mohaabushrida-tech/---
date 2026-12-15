import 'dotenv/config';
import compression from 'compression';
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
import { clientErrorTelemetrySchema } from './src/utils/schemas.ts';
import {
  SlidingWindowRateLimiter,
  buildContentSecurityPolicy,
  normalizeClientIp,
  sanitizeLogValue,
} from './src/utils/serverSecurity.ts';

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
  return sanitizeLogValue(err ?? 'Unknown error', 280);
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

const emailLimiter = new SlidingWindowRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  maxTrackedKeys: 500,
});

const telemetryLimiter = new SlidingWindowRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  maxTrackedKeys: 500,
});

async function startServer() {
  const app = express();
  const isDev = process.env.NODE_ENV !== 'production';
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(compression({ threshold: 1024 }));
  app.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', buildContentSecurityPolicy(isDev));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    next();
  });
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
      appCheckConfigured: Boolean(process.env.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim()),
      emailTransport: hasSmtp ? 'smtp' : hasResend ? 'resend' : 'none',
    });
  });

  app.post(
    '/api/notifications/membership-status-email',
    async (req: Request, res: Response) => {
      const clientIp = normalizeClientIp(req.ip, req.socket.remoteAddress);
      if (!emailLimiter.allow(`ip:${clientIp}`)) {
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

      if (!emailLimiter.allow(`uid:${verifiedCaller.uid}`)) {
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

  app.post('/api/logs/client-error', async (req: Request, res: Response) => {
    try {
      const clientIp = normalizeClientIp(req.ip, req.socket.remoteAddress);
      if (!telemetryLimiter.allow(`ip:${clientIp}`)) {
        res.status(429).json({ ok: false, error: 'Too many telemetry events.' });
        return;
      }
      const parsed = clientErrorTelemetrySchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: 'Invalid telemetry payload.' });
        return;
      }
      const authHeader = req.headers.authorization ?? '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verifiedCaller = token ? await verifyFirebaseIdToken(token) : null;
      const entry = parsed.data;
      console.warn(
        JSON.stringify({
          event: 'itsu_client_error',
          source: sanitizeLogValue(entry.source, 40),
          operationType: entry.operationType ? sanitizeLogValue(entry.operationType, 32) : null,
          path: entry.path ? sanitizeLogValue(entry.path, 160) : null,
          verifiedUid: verifiedCaller?.uid ?? null,
          message: sanitizeLogValue(entry.message, 280),
          at: new Date().toISOString(),
        })
      );
      res.status(202).json({ ok: true });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to process telemetry event.' });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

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
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const baseName = path.basename(filePath);
          if (
            baseName === 'sw.js' ||
            baseName === 'registerSW.js' ||
            baseName === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else if (/\.(png|svg|ico|webp|woff2?)$/i.test(baseName)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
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
