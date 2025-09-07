'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { 
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
  updateProfile
} from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import toast from 'react-hot-toast'

interface UserData {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  role: 'user' | 'admin'
  createdAt: Date
  lastLoginAt: Date
  isEmailVerified: boolean
}

interface AuthContextType {
  user: User | null
  userData: UserData | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  logOut: () => Promise<void>
  sendVerificationEmail: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user)
        await fetchUserData(user.uid)
      } else {
        setUser(null)
        setUserData(null)
      }
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const fetchUserData = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid))
      if (userDoc.exists()) {
        const data = userDoc.data()
        setUserData({
          ...data,
          createdAt: data.createdAt?.toDate(),
          lastLoginAt: data.lastLoginAt?.toDate(),
        } as UserData)
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
    }
  }

  const createUserDocument = async (user: User, additionalData: any = {}) => {
    try {
      const userRef = doc(db, 'users', user.uid)
      const userSnap = await getDoc(userRef)

      if (!userSnap.exists()) {
        const userData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || additionalData.displayName,
          photoURL: user.photoURL,
          role: 'user',
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isEmailVerified: user.emailVerified,
          ...additionalData,
        }

        await setDoc(userRef, userData)
        setUserData(userData)
      } else {
        // Update last login
        await setDoc(userRef, { lastLoginAt: new Date() }, { merge: true })
        await fetchUserData(user.uid)
      }
    } catch (error: any) {
      console.error('Error creating user document:', error)
      
      // Handle permission errors gracefully
      if (error.code === 'permission-denied') {
        toast.error('Permission denied. Please contact support if this issue persists.')
        console.error('Firestore permission denied. Check your security rules.')
        // Set basic user data from auth object
        setUserData({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || '',
          photoURL: user.photoURL || undefined,
          role: 'user',
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isEmailVerified: user.emailVerified,
        })
      } else {
        toast.error('Failed to create user profile. Please try again.')
        throw error
      }
    }
  }

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      if (!auth.createUserWithEmailAndPassword) {
        toast.error('Firebase not configured. Please check your environment variables.')
        return
      }
      const { user } = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(user, { displayName })
      await createUserDocument(user, { displayName })
      await sendEmailVerification(user)
      toast.success('Account created successfully! Please verify your email.')
    } catch (error: any) {
      if (error.message.includes('Firebase not configured')) {
        toast.error('Please configure Firebase first. Check the console for setup instructions.')
      } else {
        toast.error(error.message)
      }
      throw error
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password)
      await createUserDocument(user)
      toast.success('Signed in successfully!')
    } catch (error: any) {
      toast.error(error.message)
      throw error
    }
  }

  const signInWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider()
      const { user } = await signInWithPopup(auth, provider)
      console.log('user', user,auth ,provider)
      await createUserDocument(user)
      toast.success('Signed in with Google successfully!')
    } catch (error: any) {
      toast.error(error.message)
      throw error
    }
  }

  const logOut = async () => {
    try {
      await signOut(auth)
      toast.success('Signed out successfully!')
    } catch (error: any) {
      toast.error(error.message)
      throw error
    }
  }

  const sendVerificationEmail = async () => {
    try {
      if (user) {
        await sendEmailVerification(user)
        toast.success('Verification email sent!')
      }
    } catch (error: any) {
      toast.error(error.message)
      throw error
    }
  }

  const value = {
    user,
    userData,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    logOut,
    sendVerificationEmail,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
