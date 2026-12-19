import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SHEETS_SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
for (const scope of SHEETS_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// Keep OAuth access token strictly in memory (never in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

function formatAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/popup-blocked':
      return new Error(
        'El navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio (o abre la app en una pestaña nueva) y vuelve a intentarlo.'
      );
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new Error('Cerraste la ventana de inicio de sesión antes de completar el acceso.');
    case 'auth/unauthorized-domain':
      return new Error(
        `Este dominio (${window.location.hostname}) aún no está autorizado en Firebase Authentication > Authorized domains.`
      );
    case 'auth/operation-not-allowed':
      return new Error(
        'El inicio de sesión con Google no está habilitado en la consola de Firebase Authentication.'
      );
    case 'auth/network-request-failed':
      return new Error('Error de red al conectar con Google. Revisa tu conexión o extensiones.');
    default: {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      return new Error(code ? `${msg} (${code})` : msg);
    }
  }
}

export function initSheetsAuth(
  onAuthSuccess: (user: User, token: string) => void,
  onAuthSignedOut: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthSignedOut();
    }
  });
}

export async function signInWithGoogleSheets(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No se pudo obtener el acceso a Google Sheets. Inténtalo de nuevo.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw formatAuthError(err);
  } finally {
    isSigningIn = false;
  }
}

export function getCachedSheetsToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedSheetsToken(): void {
  cachedAccessToken = null;
}

export async function signOutSheets(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
