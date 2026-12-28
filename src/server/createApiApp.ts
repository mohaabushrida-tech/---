/**
 * مسارات السيرفر الخلفية (/api)
 * أبرز الصادرات: VerifiedCaller، ApiEmailResult، CreateApiAppOptions، createApiApp
 */
import compression from 'compression';
import express, { type Express, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import {
  buildMembershipStatusEmailPayload,
  validateMembershipEmailInput,
  type MembershipEmailDecision,
} from '../utils/communications/emailNotifications.ts';
import { clientErrorTelemetrySchema } from '../utils/core/schemas.ts';
import {
  SlidingWindowRateLimiter,
  buildContentSecurityPolicy,
  normalizeClientIp,
  sanitizeLogValue,
} from '../utils/rbac/serverSecurity.ts';

export interface VerifiedCaller {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

export interface ApiEmailResult {
  delivered: boolean;
  deliveryStatus: 'sent' | 'queued_no_smtp' | 'failed';
  provider: string;
  errorMessage?: string;
}

export interface CreateApiAppOptions {
  isDev?: boolean;
  firebaseApiKey?: string;
  firebaseProjectId?: string;
  firestoreDatabaseId?: string;
  bootstrappedAdminEmail?: string;
  appCheckSiteKey?: string;
  verifyIdToken?: (idToken: string) => Promise<VerifiedCaller | null>;
  verifyApprovalAuthority?: (caller: VerifiedCaller, idToken: string) => Promise<boolean>;
  dispatchEmail?: (payload: {
    to: string;
    subject: string;
    text: string;
    html: string;
  }) => Promise<ApiEmailResult>;
  emailLimiter?: SlidingWindowRateLimiter;
  telemetryLimiter?: SlidingWindowRateLimiter;
  logClientError?: (payload: Record<string, unknown>) => void;
}

function sanitizeErrorMessage(err: unknown): string {
  return sanitizeLogValue(err ?? 'Unknown error', 280);
}

export function createApiApp(options: CreateApiAppOptions = {}): Express {
  const isDev = options.isDev ?? process.env.NODE_ENV !== 'production';
  const firebaseApiKey = options.firebaseApiKey ?? '';
  const firebaseProjectId = options.firebaseProjectId ?? '';
  const firestoreDatabaseId = options.firestoreDatabaseId ?? '(default)';
  const bootstrappedAdminEmail = (
    options.bootstrappedAdminEmail ??
    process.env.ADMIN_BOOTSTRAP_EMAIL ??
    process.env.VITE_ADMIN_BOOTSTRAP_EMAIL ??
    'moha.abushrida@fit.sebhau.edu.ly'
  ).toLowerCase();

  const verifyIdTokenFn =
    options.verifyIdToken ??
    (async (idToken: string): Promise<VerifiedCaller | null> => {
      if (!idToken || !firebaseApiKey) {
        return null;
      }
      try {
        const res = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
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
          users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
        };
        const user = data.users?.[0];
        if (!user?.localId) {
          return null;
        }
        return {
          uid: user.localId,
          email: user.email,
          emailVerified: Boolean(user.emailVerified),
        };
      } catch {
        return null;
      }
    });

  const verifyApprovalAuthorityFn =
    options.verifyApprovalAuthority ??
    (async (caller: VerifiedCaller, idToken: string): Promise<boolean> => {
      if (caller.emailVerified === false) {
        return false;
      }
      const isBootstrapEmail = Boolean(
        caller.email && caller.email.trim().toLowerCase() === bootstrappedAdminEmail
      );
      if (!firebaseProjectId || !idToken) {
        return false;
      }
      try {
        const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          firebaseProjectId
        )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/roles/${encodeURIComponent(
          caller.uid
        )}`;
        const res = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });
        if (!res.ok) {
          return res.status === 404 && isBootstrapEmail;
        }
        const docData = (await res.json()) as {
          fields?: {
            role?: { stringValue?: string };
            handoffToUid?: { stringValue?: string };
            grantedPermissions?: {
              arrayValue?: { values?: Array<{ stringValue?: string }> };
            };
          };
        };
        const handoffToUid = docData.fields?.handoffToUid?.stringValue?.trim() ?? '';
        if (isBootstrapEmail && !handoffToUid) {
          return true;
        }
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
    });

  let cachedSmtpKey = '';
  let cachedTransporter: ReturnType<typeof nodemailer.createTransport> | null = null;

  const dispatchEmailFn =
    options.dispatchEmail ??
    (async (payload: {
      to: string;
      subject: string;
      text: string;
      html: string;
    }): Promise<ApiEmailResult> => {
      const smtpHost = process.env.SMTP_HOST?.trim();
      const smtpUser = process.env.SMTP_USER?.trim();
      const smtpPass = process.env.SMTP_PASS?.trim();
      const smtpPort = Number(process.env.SMTP_PORT || '587');
      const smtpFrom =
        process.env.SMTP_FROM?.trim() || smtpUser || 'ITSU Portal <itsu@fit.sebhau.edu.ly>';

      if (smtpHost && smtpUser && smtpPass) {
        try {
          const safePort = Number.isFinite(smtpPort) ? smtpPort : 587;
          const smtpKey = `${smtpHost}:${safePort}:${smtpUser}`;
          if (!cachedTransporter || cachedSmtpKey !== smtpKey) {
            cachedTransporter = nodemailer.createTransport({
              host: smtpHost,
              port: safePort,
              secure: safePort === 465,
              auth: {
                user: smtpUser,
                pass: smtpPass,
              },
            });
            cachedSmtpKey = smtpKey;
          }
          await cachedTransporter.sendMail({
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
    });

  const emailLimiter =
    options.emailLimiter ??
    new SlidingWindowRateLimiter({
      windowMs: 60_000,
      maxRequests: 30,
      maxTrackedKeys: 500,
    });

  const telemetryLimiter =
    options.telemetryLimiter ??
    new SlidingWindowRateLimiter({
      windowMs: 60_000,
      maxRequests: 20,
      maxTrackedKeys: 500,
    });

  const logClientError =
    options.logClientError ??
    ((payload: Record<string, unknown>) => {
      console.warn(JSON.stringify(payload));
    });

  const app = express();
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
    const appCheckConfigured = Boolean(
      options.appCheckSiteKey?.trim() || process.env.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim()
    );
    res.json({
      ok: true,
      firebaseConfigured: Boolean(firebaseApiKey && firebaseProjectId),
      appCheckConfigured,
      emailTransport: hasSmtp ? 'smtp' : hasResend ? 'resend' : 'none',
      checkedAt: new Date().toISOString(),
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
      const verifiedCaller = await verifyIdTokenFn(token);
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

      const isAuthorized = await verifyApprovalAuthorityFn(verifiedCaller, token);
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

      const result = await dispatchEmailFn(emailPayload);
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
      const verifiedCaller = token ? await verifyIdTokenFn(token) : null;
      const entry = parsed.data;
      logClientError({
        event: 'itsu_client_error',
        source: sanitizeLogValue(entry.source, 40),
        operationType: entry.operationType ? sanitizeLogValue(entry.operationType, 32) : null,
        path: entry.path ? sanitizeLogValue(entry.path, 160) : null,
        verifiedUid: verifiedCaller?.uid ?? null,
        message: sanitizeLogValue(entry.message, 280),
        at: new Date().toISOString(),
      });
      res.status(202).json({ ok: true });
    } catch {
      res.status(500).json({ ok: false, error: 'Unable to process telemetry event.' });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  return app;
}
