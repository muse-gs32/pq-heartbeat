# AI usage

This project was built with the help of AI coding tools (Meta's Muse agent,
driving the implementation, and the QoreChain documentation).

- The project was scaffolded with the official `create-qorechain-dapp`
  (Hardhat template, `@qorechain/sdk` 0.14.0) and follows the official
  Workshop 1 flow ("Your first hybrid-signed transaction") step by step:
  throwaway testnet account, faucet funding, `pnpm window register`,
  `pnpm window open`, `pnpm deploy:testnet`, and on-chain verification of
  the hybrid signature.
- The heartbeat script (`scripts/heartbeat.ts`), the proof page
  (`public/index.html`) and the static server (`scripts/serve.mjs`) were
  written by the AI agent and reviewed against the official docs.
- All transactions were sent to the QoreChain **testnet** only, from a fresh
  throwaway account, with test QOR from the dashboard faucet. No real funds
  were used.
