import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://mutualfundtracker.com'
  
  // Static pages
  const staticPages = [
    '',
    '/funds',
    '/dashboard',
    '/portfolio',
    '/markets',
    '/about',
    '/auth/signin',
    '/auth/signup',
    '/privacy',
    '/terms'
  ]

  // Fund category pages
  const fundCategories = [
    'large-cap',
    'mid-cap',
    'small-cap',
    'balanced',
    'equity',
    'debt',
    'hybrid'
  ]

  const staticSitemap = staticPages.map((page) => ({
    url: `${baseUrl}${page}`,
    lastModified: new Date(),
    changeFrequency: page === '' ? 'daily' as const : 'weekly' as const,
    priority: page === '' ? 1 : page === '/funds' ? 0.9 : 0.8,
  }))

  const categorySitemap = fundCategories.map((category) => ({
    url: `${baseUrl}/funds/category/${category}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [...staticSitemap, ...categorySitemap]
}
