# Next.js App Router example

Run `npm install` and `npm run dev` in this folder, then open the local address reported by Next.js. The server page passes plain entries to the client component. The component owns controlled navigation. Import the file browser stylesheet once in the root layout.

Run `npm run build` and `npm start` to try the production build. To reproduce the package integration test from the repository root, build a candidate with `npm run check:packages` and run `node scripts/check-hosts.mjs next candidate`. Use `registry` in place of `candidate` to check the published version.

[Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
