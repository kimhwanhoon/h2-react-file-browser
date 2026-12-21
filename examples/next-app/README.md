# Next.js App Router example

Run `npm install` and `npm run dev` in this folder, then open the local address reported by Next.js. The server page passes plain entries to the client component. The component owns controlled navigation. Import the file browser stylesheet once in the root layout.

Run `npm run build` and `npm start` to try the production build. To reproduce the package integration test from the repository root, build a candidate with `npm run check:packages` and run `node scripts/check-hosts.mjs next candidate`. Use `registry` in place of `candidate` to check the published version.

[Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

## React Hook Form picker

The `/attachment-form` route uses the picker inside a React Hook Form `Controller`. **Select** commits IDs to the field, **Cancel** restores the last confirmed selection, and **Save article** submits the host form. An empty submission announces an error and moves focus to the picker. **Reset attachments** clears both the draft and the form. A status message shows changes since the last reset.

[React Hook Form Controller](https://react-hook-form.com/docs/usecontroller/controller)
