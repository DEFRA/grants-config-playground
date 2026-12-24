import { health } from '#/routes/health.js'
import {
  featureControl,
  featureControlScopes,
  featureControlValues,
  featureControlChanges
} from '#/routes/feature-control.js'

export const router = {
  plugin: {
    name: 'router',
    register: (server, _options) => {
      server.route([
        health,
        featureControl,
        featureControlScopes,
        featureControlValues,
        featureControlChanges
      ])
    }
  }
}
