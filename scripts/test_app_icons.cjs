const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Exercise the actual icon component with the platform set to web. No browser
// fonts, network request, or native test runner should be required to draw it.
const filename = path.join(__dirname, '../src/components/AppIcon.tsx');
const source = fs.readFileSync(filename, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mockRequire = (moduleName) => {
  if (moduleName === 'react-native') return { Platform: { OS: 'web' }, View: ({ children }) => React.createElement('div', null, children) };
  if (moduleName === '@expo/vector-icons/Ionicons') return { default: () => React.createElement('span', null, 'font icon') };
  return require(moduleName);
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', compiled)(mockRequire, mod, mod.exports);
const AppIcon = mod.exports.default;

const names = [
  'home', 'home-outline', 'barbell-outline', 'restaurant-outline', 'stats-chart-outline',
  'calendar-outline', 'checkmark-circle-outline', 'checkmark-circle', 'arrow-forward', 'arrow-back',
  'chevron-back', 'chevron-forward', 'chevron-up', 'chevron-down', 'add', 'close',
  'checkmark', 'ellipse-outline', 'add-circle-outline', 'swap-horizontal-outline',
  'swap-horizontal', 'trash-outline', 'search-outline', 'create-outline',
  'information-circle-outline', 'chatbubble-ellipses-outline', 'pause', 'play',
  'refresh', 'refresh-outline',
];

for (const name of names) {
  const html = renderToStaticMarkup(React.createElement(AppIcon, { name, size: 21, color: '#245A66' }));
  assert.match(html, /<svg\b[^>]*viewBox="0 0 24 24"/);
  assert.match(html, /<path\b[^>]*d="[^"]+"/);
  assert.match(html, /stroke="#245A66"/);
  assert.doesNotMatch(html, /font icon|ionicons|@font-face/);
}
console.log(`Web icon checks passed: ${names.length} pictograms render as inline SVG without downloading a font.`);
