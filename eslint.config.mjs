import next from 'eslint-config-next/core-web-vitals';

const config = [{ ignores: ['.next/**', '.local/**', 'node_modules/**', 'mobile/**'] }, ...next];

export default config;
