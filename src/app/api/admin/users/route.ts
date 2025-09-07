import { NextRequest, NextResponse } from 'next/server'
import { adminDb, adminAuth } from '@/lib/firebase-admin'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search')
    const role = searchParams.get('role')

    // Get users from Firebase Auth
    const listUsersResult = await adminAuth.listUsers(1000) // Get first 1000 users
    let users = listUsersResult.users

    // Get additional user data from Firestore
    const userDataPromises = users.map(async (user: any) => {
      try {
        const userDoc = await adminDb.collection('users').doc(user.uid).get()
        const userData = userDoc.exists ? userDoc.data() : {}
        
        return {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || userData?.displayName || 'N/A',
          photoURL: user.photoURL || userData?.photoURL,
          emailVerified: user.emailVerified,
          disabled: user.disabled,
          creationTime: user.metadata.creationTime,
          lastSignInTime: user.metadata.lastSignInTime,
          role: userData?.role || 'user',
          phoneNumber: user.phoneNumber || userData?.phoneNumber,
          ...userData
        }
      } catch (error) {
        console.error(`Error fetching user data for ${user.uid}:`, error)
        return {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'N/A',
          photoURL: user.photoURL,
          emailVerified: user.emailVerified,
          disabled: user.disabled,
          creationTime: user.metadata.creationTime,
          lastSignInTime: user.metadata.lastSignInTime,
          role: 'user'
        }
      }
    })

    const enrichedUsers = await Promise.all(userDataPromises)

    // Apply filters
    let filteredUsers = enrichedUsers

    if (search) {
      const searchLower = search.toLowerCase()
      filteredUsers = filteredUsers.filter(user =>
        user.email?.toLowerCase().includes(searchLower) ||
        user.displayName?.toLowerCase().includes(searchLower) ||
        user.uid.toLowerCase().includes(searchLower)
      )
    }

    if (role && role !== 'all') {
      filteredUsers = filteredUsers.filter(user => user.role === role)
    }

    // Sort by creation time (newest first)
    filteredUsers.sort((a, b) => 
      new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime()
    )

    // Apply pagination
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex)

    // Get statistics
    const totalUsers = filteredUsers.length
    const activeUsers = filteredUsers.filter(user => 
      user.lastSignInTime && 
      new Date(user.lastSignInTime).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000 // Active in last 30 days
    ).length
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const newUsersToday = filteredUsers.filter(user => 
      new Date(user.creationTime).getTime() >= today.getTime()
    ).length

    const adminUsers = filteredUsers.filter(user => user.role === 'admin').length
    const regularUsers = filteredUsers.filter(user => user.role === 'user').length
    const verifiedUsers = filteredUsers.filter(user => user.emailVerified).length

    const response = {
      users: paginatedUsers,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalItems: totalUsers,
        itemsPerPage: limit,
        hasNextPage: endIndex < totalUsers,
        hasPreviousPage: page > 1
      },
      statistics: {
        totalUsers,
        activeUsers,
        newUsersToday,
        adminUsers,
        regularUsers,
        verifiedUsers,
        disabledUsers: filteredUsers.filter(user => user.disabled).length
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, updates } = body

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Update user in Firebase Auth if needed
    const authUpdates: any = {}
    if (updates.disabled !== undefined) {
      authUpdates.disabled = updates.disabled
    }
    if (updates.emailVerified !== undefined) {
      authUpdates.emailVerified = updates.emailVerified
    }
    if (updates.displayName) {
      authUpdates.displayName = updates.displayName
    }

    if (Object.keys(authUpdates).length > 0) {
      await adminAuth.updateUser(userId, authUpdates)
    }

    // Update user data in Firestore
    const userRef = adminDb.collection('users').doc(userId)
    await userRef.update({
      ...updates,
      updatedAt: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'User updated successfully'
    })

  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Delete user from Firebase Auth
    await adminAuth.deleteUser(userId)

    // Delete user data from Firestore
    await adminDb.collection('users').doc(userId).delete()

    // Clean up user's data
    const collections = ['portfolios', 'wishlists', 'transactions']
    for (const collection of collections) {
      const snapshot = await adminDb
        .collection(collection)
        .where('userId', '==', userId)
        .get()

      const batch = adminDb.batch()
      snapshot.docs.forEach((doc: any) => {
        batch.delete(doc.ref)
      })
      await batch.commit()
    }

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    )
  }
}
