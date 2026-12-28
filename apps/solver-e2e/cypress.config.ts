import { defineConfig } from 'cypress';
import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset';

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  e2e: {
    ...nxE2EPreset(__dirname, { webServerCommands: { default: 'npx nx run solver:serve:development', production: 'npx nx run solver:serve:production' } }),
  },
});
