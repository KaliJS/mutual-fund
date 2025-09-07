/**
 * Test utility for Indian API integration
 */

export async function testIndianAPI() {
  const baseURL = 'https://stock.indianapi.in'
  const apiKey = process.env.NEXT_PUBLIC_INDIAN_API_KEY || 'sk-live-CpxFGwOgPJlsuLTQTxmQs8bHC8TxwT52A4mPjEOP'
  
  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  }

  console.log('🔍 Testing Indian Stock Market API...')
  console.log('Base URL:', baseURL)
  console.log('API Key:', apiKey.substring(0, 10) + '...')

  try {
    // Test 1: Market indices
    console.log('\n1️⃣ Testing market indices endpoint...')
    const indicesResponse = await fetch(`${baseURL}/market/indices`, { headers })
    console.log('Status:', indicesResponse.status)
    
    if (indicesResponse.ok) {
      const indicesData = await indicesResponse.json()
      console.log('✅ Market indices data received:', Object.keys(indicesData))
      console.log('Sample data:', JSON.stringify(indicesData, null, 2).substring(0, 500) + '...')
    } else {
      console.log('❌ Market indices failed:', await indicesResponse.text())
    }

    // Test 2: Mutual funds
    console.log('\n2️⃣ Testing mutual funds endpoint...')
    const fundsResponse = await fetch(`${baseURL}/mutual-funds`, { headers })
    console.log('Status:', fundsResponse.status)
    
    if (fundsResponse.ok) {
      const fundsData = await fundsResponse.json()
      console.log('✅ Mutual funds data received:', Object.keys(fundsData))
      console.log('Sample data:', JSON.stringify(fundsData, null, 2).substring(0, 500) + '...')
    } else {
      console.log('❌ Mutual funds failed:', await fundsResponse.text())
    }

    // Test 3: Check available endpoints
    console.log('\n3️⃣ Testing API info endpoint...')
    const infoResponse = await fetch(`${baseURL}/info`, { headers })
    console.log('Status:', infoResponse.status)
    
    if (infoResponse.ok) {
      const infoData = await infoResponse.json()
      console.log('✅ API info received:', Object.keys(infoData))
      console.log('Available endpoints:', infoData.endpoints || 'Not provided')
    } else {
      console.log('❌ API info failed:', await infoResponse.text())
    }

  } catch (error) {
    console.error('🚨 API test failed with error:', error)
  }
}

// Test individual mutual fund
export async function testMutualFundByCode(schemeCode: string) {
  const baseURL = 'https://stock.indianapi.in'
  const apiKey = process.env.NEXT_PUBLIC_INDIAN_API_KEY || 'sk-live-CpxFGwOgPJlsuLTQTxmQs8bHC8TxwT52A4mPjEOP'
  
  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  }

  console.log(`🔍 Testing mutual fund with scheme code: ${schemeCode}`)

  try {
    const response = await fetch(`${baseURL}/mutual-funds/${schemeCode}`, { headers })
    console.log('Status:', response.status)
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Fund data received:', JSON.stringify(data, null, 2))
    } else {
      console.log('❌ Fund fetch failed:', await response.text())
    }
  } catch (error) {
    console.error('🚨 Fund test failed:', error)
  }
}

// Test historical data
export async function testHistoricalData(schemeCode: string, days: number = 30) {
  const baseURL = 'https://stock.indianapi.in'
  const apiKey = process.env.NEXT_PUBLIC_INDIAN_API_KEY || 'sk-live-CpxFGwOgPJlsuLTQTxmQs8bHC8TxwT52A4mPjEOP'
  
  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  }

  console.log(`🔍 Testing historical data for ${schemeCode} (${days} days)`)

  try {
    const response = await fetch(`${baseURL}/mutual-funds/${schemeCode}/history?days=${days}`, { headers })
    console.log('Status:', response.status)
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Historical data received:', Object.keys(data))
      console.log('Data points:', data.data?.length || 'Unknown')
      console.log('Sample:', JSON.stringify(data.data?.slice(0, 3), null, 2))
    } else {
      console.log('❌ Historical data failed:', await response.text())
    }
  } catch (error) {
    console.error('🚨 Historical data test failed:', error)
  }
}

// Run all tests
export async function runAllTests() {
  console.log('🚀 Starting comprehensive Indian API tests...\n')
  
  await testIndianAPI()
  
  // Test with some common scheme codes
  const testCodes = ['120503', '101206', '119551'] // Common ICICI, SBI, HDFC codes
  
  for (const code of testCodes) {
    console.log('\n' + '='.repeat(50))
    await testMutualFundByCode(code)
    await testHistoricalData(code, 10)
  }
  
  console.log('\n✅ All tests completed!')
}
