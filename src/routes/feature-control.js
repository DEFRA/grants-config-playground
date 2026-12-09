import { FeatureControls } from '@defra/feature-controls-client'

const featureControls = new FeatureControls()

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
