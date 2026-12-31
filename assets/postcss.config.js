// PrimeReact's stylesheet is built from a handful of fixed colours. Pointing them at variables lets
// a colour palette restyle every dialog, menu and table; without one, the original colour is used.
const PRIME_COLOURS = {
  '#1e1e1e': '--prime-panel',
  '#121212': '--prime-ground',
  '#383838': '--prime-border',
  '#64b5f6': '--prime-accent',
  '#93cbf9': '--prime-accent-soft',
  '#212529': '--prime-on-accent',
};

const themedPrime = () => ({
  postcssPlugin: 'themed-prime',
  Once(root) {
    root.walkAtRules('layer', layer => {
      if (layer.params !== 'primereact') {
        return;
      }

      layer.walkDecls(decl => {
        // Its own variables are read by the default windows too, so they get the same treatment
        decl.value = decl.value.replace(/#[0-9a-f]{6}\b/gi, hex => {
          const variable = PRIME_COLOURS[hex.toLowerCase()];
          return variable ? `var(${variable}, ${hex})` : hex;
        });
        // The see-through accent behind selected rows and menu items
        decl.value = decl.value.replace(
          /rgba\(100, 181, 246, ([\d.]+)\)/g,
          (_, alpha) => `rgb(var(--prime-accent-rgb, 100 181 246) / ${alpha})`,
        );
      });
    });
  },
});
themedPrime.postcss = true;

module.exports = {
  plugins: [require('tailwindcss'), themedPrime(), require('autoprefixer')],
};
