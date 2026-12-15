const { afterEach, beforeEach, test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { CalvenAPI } = require('..')

let server
let baseUrl
let requests
let tokenLifetimeSeconds

beforeEach(async () => {
  requests = []
  tokenLifetimeSeconds = 3600

  server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      requests.push({ url: req.url, body: JSON.parse(body) })
      const isAuth = req.url.endsWith('/v1/auth/')
      const expiration = Math.ceil(Date.now() / 1000) + tokenLifetimeSeconds
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(isAuth ? { token: 'token', expiration } : {}))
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
