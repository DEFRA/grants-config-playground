import { FeatureControls } from '@defra/feature-controls-client'

import { config } from '#/config.js'

const EXAMPLE_NUMBER_LIST_PATH = 'featureControls.exampleNumberList'
const DOES_NOT_EXIST_PATH = 'featureControls.doesNotExist'
const EXAMPLE_NUMBER_PATH = 'featureControls.exampleNumber'

// Dev harness for the v1.3.0 onChange hook: each custom function records the
// value it was handed, so GET /feature-control-changes can report what the
// client pushed through. EXAMPLE_NUMBER is convict-bound; EXAMPLE_TOGGLE is
// not, proving the hook fires with or without a configPath.
const changes = {}
const recordChange = (flag) => (value) => {
  changes[flag] = `${flag} has been changed to ${JSON.stringify(value)}`
}

const featureControls = new FeatureControls({
  configObject: config,
  featureSetup: {
    EXAMPLE_NUMBER_LIST: { configPath: EXAMPLE_NUMBER_LIST_PATH },
    DOES_NOT_EXIST: { configPath: DOES_NOT_EXIST_PATH },
    EXAMPLE_NUMBER: {
      configPath: EXAMPLE_NUMBER_PATH,
      onChange: recordChange('EXAMPLE_NUMBER')
    },
    EXAMPLE_TOGGLE: { onChange: recordChange('EXAMPLE_TOGGLE') }
  }
})

export const featureControl = {
  method: 'GET',
  path: '/feature-control/{name}',
  handler: async (request, h) => {
    const result = await featureControls.getFeature(request.params.name, {
      defaultValue: false
    })
    return h.response(result)
  }
}

export const featureControlScopes = {
  method: 'GET',
  path: '/feature-control-scopes/{name}',
  handler: async (request, h) => {
    // getFeatureScopes returns the whole scope-map (value keyed by scope)
    // rather than resolving a single scope, so this demonstrates the full map
    // a v2 feature carries. An absent flag yields { default: <defaultValue> }.
    const result = await featureControls.getFeatureScopes(request.params.name, {
      defaultValue: false
    })
    return h.response(result)
  }
}

export const featureControlValues = {
  method: 'GET',
  path: '/feature-control-values',
  handler: async (_request, h) => {
    // Fetch so the convict-bound entries reflect the current broker values
    // before we read them back. An absent flag defaults to the current config
    // value, leaving its entry unchanged.
    await Promise.all([
      featureControls.getFeature('EXAMPLE_NUMBER_LIST', {
        defaultValue: config.get(EXAMPLE_NUMBER_LIST_PATH)
      }),
      featureControls.getFeature('DOES_NOT_EXIST', {
        defaultValue: config.get(DOES_NOT_EXIST_PATH)
      })
    ])
    return h.response({
      exampleNumberList: config.get(EXAMPLE_NUMBER_LIST_PATH),
      doesNotExist: config.get(DOES_NOT_EXIST_PATH)
    })
  }
}

export const featureControlChanges = {
  method: 'GET',
  path: '/feature-control-changes',
  handler: async (_request, h) => {
    // Fetching both flags drives the onChange hooks, which populate `changes`.
    // EXAMPLE_NUMBER defaults to its current config value so an absent flag
    // leaves the bound entry unchanged; EXAMPLE_TOGGLE has no config anchor.
    await Promise.all([
      featureControls.getFeature('EXAMPLE_NUMBER', {
        defaultValue: config.get(EXAMPLE_NUMBER_PATH)
      }),
      featureControls.getFeature('EXAMPLE_TOGGLE', { defaultValue: false })
    ])
    return h.response(changes)
  }
}
