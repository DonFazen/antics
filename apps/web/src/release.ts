export const REPO = 'https://github.com/sumithprabhu/antics'
/** Turn on once the package is on npm. Until then it is installed from the GitHub release. */
export const ON_NPM: boolean = false
export const INSTALL = `npm install ${ON_NPM ? 'antics-ui' : `${REPO}/releases/download/v0.4.0/antics-ui-0.4.0.tgz`}`
