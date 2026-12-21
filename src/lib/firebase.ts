import { initializeApp } from 'firebase/app';
import type { AppCheck } from 'firebase/app-check';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';
import { reportClientError } from '../utils/clientTelemetry';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const firebaseConfig = {
  ...defaultFirebaseConfig,
  ...(viteEnv.VITE_FIREBASE_API_KEY?.trim() ? { apiKey: viteEnv.VITE_FIREBASE_API_KEY.trim() } : {}),
  ...(viteEnv.VITE_FIREBASE_AUTH_DOMAIN?.trim()
    ? { authDomain: viteEnv.VITE_FIREBASE_AUTH_DOMAIN.trim() }
    : {}),
  ...(viteEnv.VITE_FIREBASE_PROJECT_ID?.trim()
    ? { projectId: viteEnv.VITE_FIREBASE_PROJECT_ID.trim() }
    : {}),
  ...(viteEnv.VITE_FIREBASE_STORAGE_BUCKET?.trim()
    ? { storageBucket: viteEnv.VITE_FIREBASE_STORAGE_BUCKET.trim() }
    : {}),
  ...(viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim()
    ? { messagingSenderId: viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID.trim() }
    : {}),
  ...(viteEnv.VITE_FIREBASE_APP_ID?.trim() ? { appId: viteEnv.VITE_FIREBASE_APP_ID.trim() } : {}),
  ...(viteEnv.VITE_FIREBASE_DATABASE_ID?.trim()
    ? { firestoreDatabaseId: viteEnv.VITE_FIREBASE_DATABASE_ID.trim() }
    : {}),
};

export const app = initializeApp(firebaseConfig);

function createPersistentFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        app,
        {
          experimentalAutoDetectLongPolling: true,
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const appCheckReady: Promise<AppCheck | null> = (async () => {
  if (typeof window === 'undefined') return null;
  const siteKey = viteEnv.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim();
  if (!siteKey) return null;
  try {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
    return initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('Firebase App Check initialization skipped:', err);
    return null;
  }
})();

export const db = createPersistentFirestore();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function sendErrorTelemetryBestEffort(info: FirestoreErrorInfo): void {
  void reportClientError('firestore', info.error, {
    operationType: info.operationType,
    path: info.path ?? 'unknown',
    getIdToken: async () => (auth.currentUser ? await auth.currentUser.getIdToken() : null),
  });
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  sendErrorTelemetryBestEffort(errInfo);
  throw new Error(JSON.stringify(errInfo));
}

function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error && typeof error.code === 'string' ? error.code.toLowerCase() : '';
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    message.includes('the client is offline') ||
    message.includes('unavailable')
  );
}

async function testConnection(retried = false): Promise<void> {
  if (!firebaseConfig.projectId?.trim() || !firebaseConfig.firestoreDatabaseId?.trim()) {
    console.error('Please check your Firebase configuration.');
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (!isOfflineOrUnavailableError(error)) {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      console.warn('Firestore is operating in offline mode because the device is offline.');
      return;
    }

    if (!retried) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await testConnection(true);
      return;
    }

    console.error('Please check your Firebase configuration.');
  }
}

void testConnection();
