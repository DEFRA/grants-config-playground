import { FeatureControls } from '@defra/feature-controls-client'

import { config } from '#/config.js'

const EXAMPLE_NUMBER_LIST_PATH = 'featureControls.exampleNumberList'
const DOES_NOT_EXIST_PATH = 'featureControls.doesNotExist'
const featureControls = new FeatureControls({
  configObject: config,
  featureSetup: {
    EXAMPLE_NUMBER_LIST: { configPath: EXAMPLE_NUMBER_LIST_PATH },
    DOES_NOT_EXIST: { configPath: DOES_NOT_EXIST_PATH }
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
