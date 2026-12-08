# Original MIPS STORE export

This directory preserves the React/Vite and Express application from the three uploaded archives. Paths inside this directory follow the export, including `src/main.tsx` and `server.ts`. The root Next.js application is the Cloudflare Workers deployment target.

For isolated legacy development, supply a local Firebase client configuration called `firebase-applet-config.json` using the example schema. Use a test Firebase project and synthetic data. The recovery and initial admin setup flows in this historical application require separate security review before any public exposure.

The tracked defaults exclude imported customer reviews. The Firebase configuration, runtime state, and uploaded customer files stay outside Git.
