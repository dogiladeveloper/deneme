# Confidential Voting dApp — Zama TFHE Demo

A minimal confidential voting demo using Zama TFHE (WASM) in the browser and a Vercel Serverless function to aggregate ciphertexts.

## Demo
- Live demo (deployed on Vercel): *[Add your Vercel URL after deploy]*
- Video GIF: *[Add short demo video link]*

## How it works (short)
1. Client (browser) loads TFHE WASM and generates a keypair client-side.
2. User selects a vote (0 or 1) and encrypts it locally.
3. Ciphertext is serialized and posted to `/api/vote`.
4. Server stores ciphertexts and homomorphically adds them, returning an aggregated ciphertext.
5. Client downloads aggregated ciphertext and decrypts it locally with the private key.

## How to run locally
1. `npm install`
2. `npm run dev`
3. Open `http://localhost:5173`

## Deploying
1. Push this repo to GitHub.
2. Import repository to Vercel. Use `npm run build` and output `dist`.

## Caveats / Next steps
- The demo uses in-memory aggregation (`global.votes`) for simplicity; for production use a durable store.
- Serialization/deserialization helpers depend on the exact `tfhe-js` API; inspect the package docs and adjust `src/tfhe-client.js` and `api/vote.js` accordingly.
