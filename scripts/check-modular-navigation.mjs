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
assert.equal(moduleForPath('/usuarios').id, 'financeiro');
assert.equal(moduleForPath('/contas-a-pagar', '?modulo=invalido').id, 'financeiro');
assert.equal(sharedNavigationItems[0].to, '/configuracoes');
assert.ok(!navigation.financeiroNavigationItems.some(({ to }) => to === '/clientes'));

for (const path of ['/configuracoes', '/configuracoes/empresa', '/configuracoes/pessoas', '/configuracoes/usuarios']) {
  assert.equal(moduleForPath(path).id, 'financeiro');
  assert.equal(moduleForPath(path, '?modulo=invalido').id, 'financeiro');
  for (const modulo of businessModules.filter(({ available }) => available)) {
    assert.equal(moduleForPath(path, `?modulo=${modulo.id}`).id, modulo.id);
  }
}
console.log('Navegação modular e acesso global a Configurações verificados.');
