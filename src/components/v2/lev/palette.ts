// The Crumb's colours, set on Lev's host as the custom properties colors.ts
// reads. Set on the host, they also stop any same-named portfolio variable
// from reaching him by inheritance.
export const LEV_VARS: Record<string, string> = {
  '--levi-dough': '#f4e8ce',
  '--levi-eye': '#6f4520',
  '--crust-dark': '#6f4520',
  '--crust': '#8b5a2b',
  '--wheat': '#d9b382',
  '--warn': '#b6823b',
};

export const levStyle = (width: string) =>
  Object.entries({ width, ...LEV_VARS })
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
