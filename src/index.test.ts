import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { API } from './index.js'

const TOPIC0_LIST = [
  '0x39e7dab4d9618a43afb362845a4c3f2e013ee5684c30abceaf3c64712d74f753', // Uniswap Swap
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', // Erc20 Transfer
  '0x52acb05cebbd3cd39715469f22afbf5a17496295ef3bc9bb5944056c63ccaa09', // Morpho Repay
]
const PORT = 9876

describe('API GET handler', { timeout: 50_000 }, () => {
  let server: ReturnType<API['start']>

  beforeAll(() => {
    server = new API().start(PORT)
  })

  afterAll(() => {
    server.stop()
  })

  it('should return 200 for a valid request with mock topic0', async () => {
    const url = new URL(`http://localhost:${PORT}`)
    url.searchParams.set('network', 'ethereum-mainnet')
    url.searchParams.set('fromBlock', '17000000')
    url.searchParams.set('toBlock', '17000500')
    for (const t of TOPIC0_LIST) {
      url.searchParams.append('topic0', t)
    }

    const res = await fetch(url)
    const body = await res.json()
    expect(res.status).toBe(200)

    console.log(body)
  })
})
