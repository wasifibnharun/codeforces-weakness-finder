const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const source = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

// Run the browser's script with fake DOM elements and optional network doubles.
function loadApp(names, globals = {}) {
  const elements = new Map();
  const charts = [];
  function element(id) {
    if (!elements.has(id)) {
      const classes = new Set();
      elements.set(id, {
        textContent: '',
        innerHTML: '',
        style: {},
        classList: {
          add: (name) => classes.add(name),
          remove: (name) => classes.delete(name),
          contains: (name) => classes.has(name),
          toggle(name, enabled) {
            if (enabled) classes.add(name);
            else classes.delete(name);
          }
        },
        addEventListener() {},
        setAttribute() {},
        removeAttribute() {},
        focus() {},
        getContext() { return id; },
        querySelectorAll() { return []; }
      });
    }
    return elements.get(id);
  }

  const context = vm.createContext({
    document: { getElementById: element },
    Chart: class {
      constructor(id, config) { charts.push({ id, config }); }
      destroy() {}
    },
    performance,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    setTimeout,
    clearTimeout,
    AbortController,
    URL,
    ...globals
  });
  const closing = /\}\)\(\);\s*$/;
  if (!source || !closing.test(source)) throw new Error('Could not find the app script.');
  const instrumented = source.replace(closing, `globalThis.app = { ${names.join(', ')} };\n})();`);
  vm.runInContext(instrumented, context, { filename: 'index.html' });
  return { app: context.app, element, charts, context };
}

module.exports = { loadApp };
