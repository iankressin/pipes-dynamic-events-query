import 'dotenv/config'
import type { PortalRange } from '@subsquid/pipes'
import { EvmQueryBuilder, evmPortalSource } from '@subsquid/pipes/evm'

// Add all the supported chains here
export const availableNetworks = ['ethereum-mainnet', 'base-mainnet', 'binance-mainnet'] as const
type Network = (typeof availableNetworks)[number]

class DynamicEventsQuery {
  constructor(
    readonly range: PortalRange,
    private readonly network: Network,
    private readonly topic0: string[],
  ) {}

  async fetchEventsData() {
    const pipe = evmPortalSource({
      portal: `https://portal.sqd.dev/datasets/${this.network}`,
      query: this.buildQuery(),
    })

    const res = []
    for await (const { data } of pipe) {
      const parsedRes = data.blocks.flatMap((block) =>
        block.logs.map((log) => ({
          ...block.header,
          ...log,
        })),
      )

      res.push(parsedRes)
    }

    return res
  }

  buildQuery() {
    return new EvmQueryBuilder()
      .addFields({
        block: {
          number: true,
          hash: true,
        },
        log: {
          logIndex: true,
          transactionIndex: true,
          transactionHash: true,
          address: true,
          data: true,
          topics: true,
        },
      })
      .addLog({
        range: this.range,
        request: {
          topic0: this.topic0,
        },
      })
  }
}

export class API {
  start(port = 3000) {
    return Bun.serve({
      port,
      fetch: (req) => this.handleGetRequest(req),
    })
  }

  async handleGetRequest(req: Request): Promise<Response> {
    try {
      const url = new URL(req.url)
      const topic0 = url.searchParams.getAll('topic0')
      const network = url.searchParams.get('network') as Network | undefined
      const from = url.searchParams.get('fromBlock')
      const to = url.searchParams.get('toBlock') ?? undefined

      if (!from) throw new Error('From block missing')
      if (!network || !availableNetworks.includes(network)) throw new Error('Networks missing')
      if (!topic0.length) throw new Error('Topic0 missing')

      const dynamicQuery = new DynamicEventsQuery(
        {
          from,
          to,
        },
        network,
        topic0,
      )

      const res = await dynamicQuery.fetchEventsData()

      return Response.json(res)
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 400 })
    }
  }
}

if (typeof Bun !== 'undefined' && Bun.main === import.meta.path) {
  void new API().start()
}
