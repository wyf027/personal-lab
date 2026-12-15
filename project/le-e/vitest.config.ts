import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Vue TUI uses client render functions in Node. Keep Node's URL handling for
// fixtures and only change how the Vue plugin compiles terminal components.
const components = vue()
if (typeof components.transform === 'object') {
  const transform = components.transform.handler
  components.transform.handler = function (code, id, options) {
    return transform.call(this, code, id, options?.ssr ? { ...options, ssr: false } : options)
  }
}

export default defineConfig({
  plugins: [components],
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
})
