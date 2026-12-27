import baseConfig, { angularProject } from '../../eslint.config.mjs';

export default [...baseConfig, ...angularProject('libs/solver-lib', 'ng-squaredle-solver', 'ngSquaredleSolver')];
