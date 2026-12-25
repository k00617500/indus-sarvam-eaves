# Release (only after you approve the preview)

1. **GitHub:** done. The Android workflow builds an APK on every push. For web on GitHub Pages: Settings, Pages, source GitHub Actions, then run the "Web app" workflow by hand.
2. **Vercel:** import the repository. `vercel.json` sets the build.
3. **Cloudflare:** `npm run build:cloudflare`, then `npx wrangler deploy` (it asks you to sign in). `wrangler.jsonc` serves static files only.
4. **Android:** download the APK from the workflow run. It is signed with a debug key, for testing only.
5. **iOS:** on a Mac, `npx expo prebuild --platform ios`, open in Xcode, sign with your Apple ID and run on a simulator or device.

Before relying on the translations, have native speakers check the phrases and try Sarvam with an authorized account.
