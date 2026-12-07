// Test-only: lets Node import modules that import .png files
export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('.png')) {
    return { url: new URL(specifier, context.parentURL).href, shortCircuit: true };
  }
  // Vite lets relative imports skip the .js extension; Node does not
  if (/^\.\.?\//.test(specifier) && !/\.\w+$/.test(specifier)) {
    return nextResolve(specifier + '.js', context);
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.png')) {
    return { format: 'module', source: 'export default "stub.png";', shortCircuit: true };
  }
  return nextLoad(url, context);
}
