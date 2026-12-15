import { FeatureControls } from '@defra/feature-controls-client'

import { config } from '#/config.js'

const featureControls = new FeatureControls({
  configObject: config,
  featureSetup: {
    EXAMPLE_NUMBER_LIST: { configPath: 'featureControls.exampleNumberList' },
    DOES_NOT_EXIST: { configPath: 'featureControls.doesNotExist' }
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
        defaultValue: config.get('featureControls.exampleNumberList')
      }),
      featureControls.getFeature('DOES_NOT_EXIST', {
        defaultValue: config.get('featureControls.doesNotExist')
      })
    ])
    return h.response({
      exampleNumberList: config.get('featureControls.exampleNumberList'),
      doesNotExist: config.get('featureControls.doesNotExist')
    })
  }
}
