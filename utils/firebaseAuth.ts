import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, Auth, User } from 'firebase/auth';
import firebaseConfigJson from '../firebase-applet-config.json';

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let cachedAccessToken: string | null = null;

export async function getFirebaseApp(): Promise<FirebaseApp> {
  if (firebaseApp) return firebaseApp;

  try {
    let firebaseConfig: any = firebaseConfigJson;
    
    // Fallback fetch if static config is empty or missing apiKey
    if (!firebaseConfig || !firebaseConfig.apiKey) {
      try {
        const response = await fetch('/firebase-applet-config.json');
        if (response.ok) {
          firebaseConfig = await response.json();
        }
      } catch (fetchErr) {
        console.warn('Failed to fetch firebase-applet-config.json:', fetchErr);
      }
    }
    
    if (!firebaseConfig || !firebaseConfig.apiKey) {
      throw new Error('اطلاعات پیکربندی معتبر گوگل یافت نشد.');
    }

    if (getApps().length > 0) {
      firebaseApp = getApp();
    } else {
      firebaseApp = initializeApp(firebaseConfig);
    }
    return firebaseApp;
  } catch (error: any) {
    console.warn('Failed to initialize Firebase app dynamically:', error);
    throw new Error(`پیکربندی گوگل هنوز تکمیل نشده است. علت خطا: ${error.message || error}`);
  }
}

export async function getFirebaseAuth(): Promise<Auth> {
  if (firebaseAuth) return firebaseAuth;
  const app = await getFirebaseApp();
  firebaseAuth = getAuth(app);
  return firebaseAuth;
}

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  const authInstance = await getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  
  // Request profile, email, and Google Drive scopes
  provider.addScope('https://www.googleapis.com/auth/userinfo.profile');
  provider.addScope('https://www.googleapis.com/auth/userinfo.email');
  provider.addScope('https://www.googleapis.com/auth/drive.file');
  
  const result = await signInWithPopup(authInstance, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  
  if (!credential?.accessToken) {
    throw new Error('موفق به دریافت توکن دسترسی گوگل نشدیم.');
  }
  
  cachedAccessToken = credential.accessToken;
  // Save access token and user info in localStorage so we can backup/restore seamlessly!
  localStorage.setItem('google_access_token', cachedAccessToken);
  localStorage.setItem('google_user_email', result.user.email || '');
  localStorage.setItem('google_user_name', result.user.displayName || '');
  
  return { user: result.user, accessToken: cachedAccessToken };
};

export const getCachedAccessToken = (): string | null => {
  if (cachedAccessToken) return cachedAccessToken;
  return localStorage.getItem('google_access_token');
};

export const logoutGoogle = async () => {
  try {
    const authInstance = await getFirebaseAuth();
    await authInstance.signOut();
  } catch (e) {
    console.warn("Firebase signout error:", e);
  }
  cachedAccessToken = null;
  localStorage.removeItem('google_access_token');
  localStorage.removeItem('google_user_email');
  localStorage.removeItem('google_user_name');
};
