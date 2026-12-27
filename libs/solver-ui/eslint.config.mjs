import baseConfig, { angularProject } from '../../eslint.config.mjs';

export default [...baseConfig, ...angularProject('libs/solver-ui', 'mt')];
