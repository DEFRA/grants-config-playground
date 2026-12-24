import { describe, it, expect, beforeEach, vi } from 'vitest'

// The broker is the only external system these routes touch, and the client
// reaches it over fetch, which the test setup mocks globally. Each test resets
// modules so the module-level FeatureControls client and the convict config it
// binds to start fresh, with no cached values or state bleeding between tests.
const importRoutes = () => import('#/routes/feature-control.js')

const brokerReturns = (responder) => global.fetchMock.mockResponse(responder)

const found = (value, scopes = []) => JSON.stringify({ value, scopes })

const notFound = () => ({ status: 404 })

const mockH = () => ({ response: vi.fn((payload) => payload) })

describe('feature-control routes', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  describe('GET /feature-control/{name}', () => {
    it('is configured', async () => {
      const { featureControl } = await importRoutes()
      expect(featureControl.method).toBe('GET')
      expect(featureControl.path).toBe('/feature-control/{name}')
    })

    it('returns the broker result for the named feature', async () => {
      brokerReturns(found(true, ['grant.playground']))
      const { featureControl } = await importRoutes()

      const result = await featureControl.handler(
        { params: { name: 'SOME_FLAG' } },
        mockH()
      )

      expect(result).toEqual({ value: true, scopes: ['grant.playground'] })
    })

    it('falls back to the default when the feature is absent', async () => {
      brokerReturns(notFound)
      const { featureControl } = await importRoutes()

      const result = await featureControl.handler(
        { params: { name: 'MISSING' } },
        mockH()
      )

      expect(result).toEqual({ value: false, scopes: [] })
    })
  })

  describe('GET /feature-control-scopes/{name}', () => {
    it('is configured', async () => {
      const { featureControlScopes } = await importRoutes()
      expect(featureControlScopes.method).toBe('GET')
      expect(featureControlScopes.path).toBe('/feature-control-scopes/{name}')
    })

    it('returns the whole scope-map for the named feature', async () => {
      brokerReturns(
        found({ default: 2, 'grant.playground': 5 }, ['grant.playground'])
      )
      const { featureControlScopes } = await importRoutes()

      const result = await featureControlScopes.handler(
        { params: { name: 'EXAMPLE_NUMBER' } },
        mockH()
      )

      expect(result).toEqual({
        value: { default: 2, 'grant.playground': 5 },
        scopes: ['grant.playground']
      })
    })

    it('wraps the default as a scope-map when the feature is absent', async () => {
      brokerReturns(notFound)
      const { featureControlScopes } = await importRoutes()

      const result = await featureControlScopes.handler(
        { params: { name: 'MISSING' } },
        mockH()
      )

      expect(result).toEqual({ value: { default: false }, scopes: [] })
    })
  })

  describe('GET /feature-control-values', () => {
    it('is configured', async () => {
      const { featureControlValues } = await importRoutes()
      expect(featureControlValues.method).toBe('GET')
      expect(featureControlValues.path).toBe('/feature-control-values')
    })

    it('returns the convict-bound values fetched from the broker', async () => {
      brokerReturns((request) =>
        request.url.endsWith('/EXAMPLE_NUMBER_LIST')
          ? found([1, 2, 3])
          : notFound()
      )
      const { featureControlValues } = await importRoutes()

      const result = await featureControlValues.handler({}, mockH())

      expect(result).toEqual({
        exampleNumberList: [1, 2, 3],
        doesNotExist: false
      })
    })

    it('leaves the config defaults when both flags are absent', async () => {
      brokerReturns(notFound)
      const { featureControlValues } = await importRoutes()

      const result = await featureControlValues.handler({}, mockH())

      expect(result).toEqual({ exampleNumberList: [], doesNotExist: false })
    })
  })

  describe('GET /feature-control-changes', () => {
    it('is configured', async () => {
      const { featureControlChanges } = await importRoutes()
      expect(featureControlChanges.method).toBe('GET')
      expect(featureControlChanges.path).toBe('/feature-control-changes')
    })

    it('returns the messages recorded by the custom onChange functions', async () => {
      brokerReturns((request) =>
        request.url.endsWith('/EXAMPLE_NUMBER') ? found(42) : found(true)
      )
      const { featureControlChanges } = await importRoutes()

      const result = await featureControlChanges.handler({}, mockH())

      expect(result).toEqual({
        EXAMPLE_NUMBER: 'EXAMPLE_NUMBER has been changed to 42',
        EXAMPLE_TOGGLE: 'EXAMPLE_TOGGLE has been changed to true'
      })
    })

    it('records the convict-bound flag against its validated config value', async () => {
      brokerReturns((request) =>
        request.url.endsWith('/EXAMPLE_NUMBER') ? found(42) : notFound()
      )
      const { featureControlChanges } = await importRoutes()
      const { config } = await import('#/config.js')

      await featureControlChanges.handler({}, mockH())

      expect(config.get('featureControls.exampleNumber')).toBe(42)
    })
  })
})
