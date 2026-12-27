import baseConfig, { angularProject } from '../../eslint.config.mjs';

export default [...baseConfig, ...angularProject('apps/solver', 'mt')];
