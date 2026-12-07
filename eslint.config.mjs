import {defineConfig,globalIgnores} from 'eslint/config'
import next from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...next,...typescript,
  globalIgnores(['.next/**','.open-next/**','next-env.d.ts']),
  {
    rules:{
      // Catalog photos use a fixed set of owned or administrator-uploaded assets.
      '@next/next/no-img-element':'off',
    },
  },
])
