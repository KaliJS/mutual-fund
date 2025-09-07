import { initializeApp, getApps } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

// Check if we have valid Firebase configuration
const hasValidFirebaseConfig = 
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY && 
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== 'demo-api-key' &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== 'demo-project'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'demo-project.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'demo-project.appspot.com',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || 'demo-app-id',
}

// Only initialize Firebase if we have valid config
let app: any
let auth: any
let db: any
let storage: any

if (hasValidFirebaseConfig) {
  // Initialize Firebase with real config
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
  auth = getAuth(app)
  db = getFirestore(app)
  storage = getStorage(app)
} else {
  console.warn('⚠️  Firebase configuration not found or using demo values.')
  console.warn('📖 Please setup Firebase by following these steps:')
  console.warn('   1. Run: node setup-env.js')
  console.warn('   2. Or manually create .env.local with your Firebase credentials')
  console.warn('   3. See firebase-setup-guide.md for detailed instructions')
  
  // Create mock objects for development
  app = null
  auth = {
    currentUser: null,
    onAuthStateChanged: () => () => {},
    signInWithEmailAndPassword: () => Promise.reject(new Error('Firebase not configured')),
    createUserWithEmailAndPassword: () => Promise.reject(new Error('Firebase not configured')),
    signInWithPopup: () => Promise.reject(new Error('Firebase not configured')),
    signOut: () => Promise.reject(new Error('Firebase not configured')),
  }
  db = {
    collection: () => ({
      doc: () => ({
        set: () => Promise.reject(new Error('Firebase not configured')),
        get: () => Promise.resolve({ exists: false }),
      })
    })
  }
  storage = {}
}

export { auth, db, storage }

// Connect to emulators in development (optional)
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Only run emulator connections on client side and in development
  // Uncomment these lines if you want to use Firebase emulators
  // try {
  //   connectAuthEmulator(auth, 'http://localhost:9099')
  //   connectFirestoreEmulator(db, 'localhost', 8080)
  //   connectStorageEmulator(storage, 'localhost', 9199)
  // } catch (error) {
  //   console.log('Emulator connection failed:', error)
  // }
}

export default app
