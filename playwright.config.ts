import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
  testDir:'./tests',testMatch:process.env.STORE_FRONTEND==='legacy'?['store.spec.ts','checkout.spec.ts']:'studio.spec.ts',workers:2,
  use:{baseURL:'http://127.0.0.1:3210',launchOptions:{executablePath:process.env.CHROMIUM_PATH||undefined}},
  projects:[
    {name:'desktop',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:960}}},
    {name:'mobile',use:{...devices['Pixel 7']}}
  ],
  webServer:{command:'npm start -- --hostname 127.0.0.1 --port 3210',url:'http://127.0.0.1:3210/fr',reuseExistingServer:false,
    env:{NEXT_PUBLIC_SITE_URL:'http://127.0.0.1:3210',NEXT_TELEMETRY_DISABLED:'1'}}
})
