const { afterEach, beforeEach, test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { CalvenAPI, ServiceError } = require('..')

let server
let baseUrl
let requests
let tokenLifetimeSeconds
let eventResponse

beforeEach(async () => {
  requests = []
  tokenLifetimeSeconds = 3600
  eventResponse = {}

  server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      requests.push({
        url: req.url,
        headers: req.headers,
        body: JSON.parse(body),
      })
      const isAuth = req.url.endsWith('/v1/auth/')
      const expiration = Math.ceil(Date.now() / 1000) + tokenLifetimeSeconds
      res.setHeader('content-type', 'application/json')
      res.end(
        JSON.stringify(isAuth ? { token: 'token', expiration } : eventResponse)
      )
    })
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterEach(() => {
  server.closeAllConnections()
  server.close()
})

const authRequests = () => requests.filter((r) => r.url.endsWith('/v1/auth/'))

test('uses one token for several requests', async () => {
  const client = CalvenAPI.occupancyClient('key', 'secret', { baseUrl })

  await client.sendOccupancy('source', [])
  await client.sendOccupancy('source', [])

  assert.equal(authRequests().length, 1)
})

test('gets a new token when the old one is about to expire', async () => {
  tokenLifetimeSeconds = 30
  const client = CalvenAPI.occupancyClient('key', 'secret', { baseUrl })

  await client.sendOccupancy('source', [])
  await client.sendOccupancy('source', [])

  assert.equal(authRequests().length, 2)
})

test('returns the response timestamp as a Date', async () => {
  const timestamp = '2026-02-26T01:02:03.000Z'
  eventResponse = { timestamp, results: [] }
  const config = { baseUrl }

  const responses = [
    await CalvenAPI.occupancyClient('key', 'secret', config).sendOccupancy(
      'source',
      []
    ),
    await CalvenAPI.presenceClient('key', 'secret', config).sendPresence(
      'source',
      []
    ),
    await CalvenAPI.timeoffClient('key', 'secret', config).sendTimeOff([]),
  ]

  const expected = { timestamp: new Date(timestamp), results: [] }
  assert.deepEqual(responses, [expected, expected, expected])
})

for (const timeZone of ['America/New_York', 'UTC', 'Australia/Sydney']) {
  test(`sends the time off dates the caller gave in ${timeZone}`, async (t) => {
    const originalTimeZone = process.env.TZ
    process.env.TZ = timeZone
    t.after(() => {
      if (originalTimeZone === undefined) delete process.env.TZ
      else process.env.TZ = originalTimeZone
    })
    const client = CalvenAPI.timeoffClient('key', 'secret', { baseUrl })

    await client.sendTimeOff([
      { startDate: new Date('2026-02-26'), endDate: new Date('2026-02-27') },
      { startDate: new Date(2026, 1, 26), endDate: new Date(2026, 1, 27) },
    ])

    const expected = { startDate: '2026-02-26', endDate: '2026-02-27' }
    assert.deepEqual(requests.at(-1).body.timeOffEvents, [expected, expected])
  })
}

test('throws the exported ServiceError when baseUrl is not a URL', () => {
  assert.throws(
    () => CalvenAPI.occupancyClient('key', 'secret', { baseUrl: 'nope' }),
    (error) => error instanceof ServiceError
  )
})

for (const path of ['', '/', '/external', '/external/']) {
  test(`keeps the path in a baseUrl ending in "${path}"`, async () => {
    const client = CalvenAPI.occupancyClient('key', 'secret', {
      baseUrl: baseUrl + path,
    })

    await client.sendOccupancy('source', [])

    const prefix = path.replace(/\/$/, '')
    assert.deepEqual(
      requests.map((r) => r.url),
      [`${prefix}/v1/auth/`, `${prefix}/v1/occupancy/`]
    )
  })
}

test('sends the correlation ID with every request', async () => {
  const client = CalvenAPI.occupancyClient(
    'key',
    'secret',
    { baseUrl },
    'correlation-id'
  )

  await client.sendOccupancy('source', [])

  assert.deepEqual(
    requests.map((r) => r.headers.correlationid),
    ['correlation-id', 'correlation-id']
  )
})
