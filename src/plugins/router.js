import { health } from '#/routes/health.js'
import {
  featureControl,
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
        featureControlValues,
        featureControlChanges
      ])
    }
  }
}
