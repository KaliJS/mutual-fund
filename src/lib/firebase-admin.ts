import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Check if Firebase admin credentials are available
const hasValidCredentials = 
  process.env.FIREBASE_PROJECT_ID && 
  process.env.FIREBASE_CLIENT_EMAIL && 
  process.env.FIREBASE_PRIVATE_KEY

let app: any
let adminAuth: any
let adminDb: any

if (hasValidCredentials) {
  const firebaseAdminConfig = {
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  }

  // Initialize Firebase Admin
  app = getApps().length === 0 ? initializeApp(firebaseAdminConfig) : getApps()[0]

  // Initialize Firebase Admin services
  adminAuth = getAuth(app)
  adminDb = getFirestore(app)
} else {
  console.warn('Firebase Admin credentials not found. Some features may not work.')
  
  // Create mock objects for build process
  adminAuth = {
    listUsers: () => Promise.resolve({ users: [] }),
    updateUser: () => Promise.resolve({}),
    deleteUser: () => Promise.resolve({}),
  }
  
  adminDb = {
    collection: () => ({
      doc: () => ({
        set: () => Promise.resolve({}),
        update: () => Promise.resolve({}),
        delete: () => Promise.resolve({}),
        get: () => Promise.resolve({ exists: false, data: () => ({}) }),
      }),
      where: () => ({
        get: () => Promise.resolve({ docs: [] }),
        limit: () => ({
          get: () => Promise.resolve({ empty: true, docs: [] }),
        }),
      }),
      orderBy: () => ({
        get: () => Promise.resolve({ docs: [] }),
      }),
    }),
  }
}

export { adminAuth, adminDb }
export default app
