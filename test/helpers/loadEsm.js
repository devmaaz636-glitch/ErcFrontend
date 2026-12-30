// Loads an app source file (ES module) for node's test runner. Imports named in
// `mocks` are replaced; any other import is the real package or file.
const babel = require('@babel/core');
const fs = require('node:fs');
const path = require('node:path');

function loadEsm(file, mocks = {}) {
  const full = path.resolve(__dirname, '../../', file);
  const { code } = babel.transformSync(fs.readFileSync(full, 'utf8'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
    babelrc: false,
    configFile: false,
  });
  const mod = { exports: {} };
  const localRequire = (request) => {
    if (Object.prototype.hasOwnProperty.call(mocks, request)) return mocks[request];
    if (request.startsWith('.')) return loadEsm(path.relative(path.resolve(__dirname, '../../'), path.resolve(path.dirname(full), request)) + (path.extname(request) ? '' : '.js'), mocks);
    return require(request);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, localRequire);
  return mod.exports;
}

module.exports = { loadEsm };
