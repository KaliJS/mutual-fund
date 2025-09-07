import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Get user's wishlist from Firestore
    // Note: Remove orderBy to avoid index requirement for now
    const wishlistSnapshot = await adminDb
      .collection('wishlists')
      .where('userId', '==', userId)
      .get()

    const wishlist = wishlistSnapshot.docs.map((doc: any) => {
      const data = doc.data()
      return {
        ...data,
        addedAt: data.addedAt?.toDate()
      }
    })

    // Sort client-side for now (until we create the index)
    wishlist.sort((a: any, b: any) => {
      const dateA = a.addedAt ? new Date(a.addedAt).getTime() : 0
      const dateB = b.addedAt ? new Date(b.addedAt).getTime() : 0
      return dateB - dateA // desc order
    })

    return NextResponse.json({ wishlist })

  } catch (error) {
    console.error('Error fetching wishlist:', error)
    return NextResponse.json(
      { error: 'Failed to fetch wishlist' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, fundId, fundName, schemeCode } = body

    if (!userId || !fundId || !fundName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if fund is already in wishlist
    const existingWishlist = await adminDb
      .collection('wishlists')
      .where('userId', '==', userId)
      .where('fundId', '==', fundId)
      .limit(1)
      .get()

    if (!existingWishlist.empty) {
      return NextResponse.json(
        { error: 'Fund is already in your wishlist' },
        { status: 400 }
      )
    }

    // Add to wishlist
    const wishlistRef = adminDb.collection('wishlists').doc()
    const wishlistData = {
      id: wishlistRef.id,
      userId,
      fundId,
      fundName,
      schemeCode,
      addedAt: new Date()
    }

    await wishlistRef.set(wishlistData)

    return NextResponse.json({
      success: true,
      wishlist: wishlistData,
      message: 'Fund added to wishlist successfully'
    })

  } catch (error) {
    console.error('Error adding to wishlist:', error)
    return NextResponse.json(
      { error: 'Failed to add fund to wishlist' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const wishlistId = searchParams.get('wishlistId')
    const userId = searchParams.get('userId')
    const fundId = searchParams.get('fundId')

    if (wishlistId) {
      // Delete by wishlist ID
      await adminDb.collection('wishlists').doc(wishlistId).delete()
    } else if (userId && fundId) {
      // Delete by user ID and fund ID
      const wishlistSnapshot = await adminDb
        .collection('wishlists')
        .where('userId', '==', userId)
        .where('fundId', '==', fundId)
        .limit(1)
        .get()

      if (!wishlistSnapshot.empty) {
        await wishlistSnapshot.docs[0].ref.delete()
      }
    } else {
      return NextResponse.json(
        { error: 'Either wishlistId or both userId and fundId are required' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Fund removed from wishlist successfully'
    })

  } catch (error) {
    console.error('Error removing from wishlist:', error)
    return NextResponse.json(
      { error: 'Failed to remove fund from wishlist' },
      { status: 500 }
    )
  }
}
