import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist', { recursive: true });
await mkdir('dist/fonts', { recursive: true });

const fonts = {
  'plex.woff2': ['ibm-plex-sans', 'latin-700-normal'],
  'poppins.woff2': ['poppins', 'latin-400-normal'],
  'poppins-bold.woff2': ['poppins', 'latin-600-normal'],
};

await Promise.all(Object.entries(fonts).map(([filename, [family, variant]]) =>
  copyFile(`node_modules/@fontsource/${family}/files/${family}-${variant}.woff2`, `dist/fonts/${filename}`)
));
