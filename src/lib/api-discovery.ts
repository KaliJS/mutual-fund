/**
 * API Discovery utility for Indian Stock Market API
 * This helps identify the correct endpoints and data structure
 */

export async function discoverIndianAPI() {
  const baseURL = 'https://stock.indianapi.in'
  const apiKey = process.env.NEXT_PUBLIC_INDIAN_API_KEY
  
  if (!apiKey) {
    console.error('❌ API Key not found. Please set NEXT_PUBLIC_INDIAN_API_KEY')
    return
  }

  const headers = {
    'X-Api-Key': `${apiKey}`,
    'Content-Type': 'application/json'
  }

  console.log('🔍 Discovering Indian Stock Market API endpoints...')
  console.log('Base URL:', baseURL)
  console.log('API Key:', apiKey.substring(0, 15) + '...')

  // Documented endpoints from https://indianapi.in/indian-stock-market
  const endpointsToTest = [
    // Documented endpoints
    '/stock',                          // Get company data by name
    '/industry_search',                // Industry search
    '/mutual_fund_search',             // Mutual fund search
    '/trending',                       // Top gainers/losers
    '/fetch_52_week_high_low_data',   // 52 week high/low
    '/NSE_most_active',               // NSE most active stocks
    '/BSE_most_active',               // BSE most active stocks
    '/mutual_funds',                  // Mutual funds data
    '/price_shockers',                // Price shockers
    '/commodities',                   // Commodity futures data
    
    // Root endpoints
    '/',
    '/api',
    '/docs',
    '/health',
    '/status',
    
    // Alternative patterns (just in case)
    '/market',
    '/indices',
    '/stocks',
    '/equity'
  ]

  const results = {
    working: [] as string[],
    unauthorized: [] as string[],
    notFound: [] as string[],
    error: [] as string[]
  }

  for (const endpoint of endpointsToTest) {
    try {
      console.log(`Testing: ${baseURL}${endpoint}`)
      
      const response = await fetch(`${baseURL}${endpoint}`, {
        headers,
        method: 'GET'
      })

      const status = response.status
      const contentType = response.headers.get('content-type') || ''
      
      if (status === 200) {
        try {
          const data = await response.json()
          console.log(`✅ ${endpoint} (${status}) - ${contentType}`)
          console.log('   Sample data:', JSON.stringify(data, null, 2).substring(0, 200) + '...')
          results.working.push(endpoint)
        } catch (jsonError) {
          const text = await response.text()
          console.log(`✅ ${endpoint} (${status}) - ${contentType}`)
          console.log('   Response (non-JSON):', text.substring(0, 100) + '...')
          results.working.push(endpoint)
        }
      } else if (status === 401 || status === 403) {
        console.log(`🔒 ${endpoint} (${status}) - Unauthorized/Forbidden`)
        results.unauthorized.push(endpoint)
      } else if (status === 404) {
        console.log(`❌ ${endpoint} (${status}) - Not Found`)
        results.notFound.push(endpoint)
      } else {
        const errorText = await response.text()
        console.log(`⚠️  ${endpoint} (${status}) - Error: ${errorText.substring(0, 100)}`)
        results.error.push(endpoint)
      }

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
      
    } catch (error) {
      console.log(`💥 ${endpoint} - Network Error:`, error)
      results.error.push(endpoint)
    }
  }

  // Summary
  console.log('\n📋 DISCOVERY SUMMARY:')
  console.log('='.repeat(50))
  console.log(`✅ Working endpoints (${results.working.length}):`, results.working)
  console.log(`🔒 Auth required (${results.unauthorized.length}):`, results.unauthorized)
  console.log(`❌ Not found (${results.notFound.length}):`, results.notFound)
  console.log(`💥 Errors (${results.error.length}):`, results.error)

  return results
}

// Test specific endpoint with detailed response
export async function testSpecificEndpoint(endpoint: string) {
  const baseURL = 'https://stock.indianapi.in'
  const apiKey = process.env.NEXT_PUBLIC_INDIAN_API_KEY
  
  if (!apiKey) {
    console.error('❌ API Key not found')
    return
  }

  const headers = {
    'X-Api-Key': `${apiKey}`,
    'Content-Type': 'application/json'
  }

  console.log(`🔍 Testing specific endpoint: ${baseURL}${endpoint}`)

  try {
    const response = await fetch(`${baseURL}${endpoint}`, {
      headers,
      method: 'GET'
    })

    console.log('Status:', response.status)
    console.log('Status Text:', response.statusText)
    console.log('Headers:', Object.fromEntries(response.headers.entries()))

    if (response.ok) {
      const data = await response.json()
      console.log('✅ Response Data:', JSON.stringify(data, null, 2))
    } else {
      const errorText = await response.text()
      console.log('❌ Error Response:', errorText)
    }
  } catch (error) {
    console.error('💥 Network Error:', error)
  }
}

// Quick test for documented endpoints
export async function quickAPITest() {
  console.log('🚀 Running quick API test for documented endpoints...')
  
  // Test the documented endpoints from https://indianapi.in/indian-stock-market
  const priorityEndpoints = [
    '/trending',           // Most important - market overview
    '/mutual_funds',       // Mutual fund data
    '/NSE_most_active',   // NSE market data
    '/stock',             // Individual stock data
    '/mutual_fund_search' // Search functionality
  ]

  console.log('📋 Testing priority endpoints based on IndianAPI documentation:')
  for (const endpoint of priorityEndpoints) {
    await testSpecificEndpoint(endpoint)
    console.log('-'.repeat(60))
  }
}
