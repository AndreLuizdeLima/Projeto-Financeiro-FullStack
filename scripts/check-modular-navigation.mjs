import assert from 'node:assert/strict';
import ts from '../frontend/node_modules/typescript/lib/typescript.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const load = (file, imports = {}) => {
  const source = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports, URLSearchParams, require: (name) => imports[name] ?? new Proxy({}, { get: () => () => null }) });
  return exports;
};
const navigation = load('frontend/src/modules/financeiro/navigation.ts');
const { businessModules, moduleForPath, sharedNavigationItems } = load('frontend/src/modules/registry.ts', { './financeiro/navigation': navigation });
for (const item of navigation.financeiroNavigationItems) assert.equal(moduleForPath(item.to).id, 'financeiro');
for (const path of ['/fiscal', '/fiscal/', '/fiscal/documento']) assert.equal(moduleForPath(path).id, 'fiscal');
for (const path of ['/usuarios', '/', '/fiscal-outro']) assert.equal(moduleForPath(path).id, 'financeiro');
assert.equal(businessModules.length, 2);
assert.equal(sharedNavigationItems[0].to, '/usuarios');
assert.equal(businessModules[1].navigation.length, 1);
console.log('Navegação modular: rotas financeiras, Fiscal, fallback e menus verificados.');

assert.equal(moduleForPath('/usuarios', '?modulo=fiscal').id, 'fiscal');
assert.equal(moduleForPath('/usuarios', '?modulo=financeiro').id, 'financeiro');
assert.equal(moduleForPath('/usuarios', '?modulo=invalido').id, 'financeiro');
assert.equal(moduleForPath('/usuarios/editar', '?modulo=fiscal').id, 'fiscal');
assert.equal(moduleForPath('/contas-a-pagar', '?modulo=fiscal').id, 'financeiro');
assert.equal(moduleForPath('/fiscal', '?modulo=financeiro').id, 'fiscal');
