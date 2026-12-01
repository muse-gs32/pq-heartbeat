# PQ Heartbeat — demo video script (≤ 3 min)

No narration needed: record the screen, show each step for a few seconds,
with the on-screen captions below burned in or added as titles.
Total target: ~90 seconds.

## Shots

1. **Terminal — project files (5s)**
   `ls` in the repo. Caption: "PQ Heartbeat — QoreChain Quantum Pass".

2. **Terminal — `pnpm heartbeat` (25s)**
   Run the heartbeat live. Show: account, contract, "count before 0",
   "heartbeat tx sent", "mined in block (status success)",
   "count after 1". Caption: "Hybrid-signed heartbeat sent and read back".

3. **Browser — proof page (20s)**
   Open http://localhost:8787 (run `pnpm serve` first).
   Show the rendered proof.json: contract, heartbeat tx hash, block,
   "hybridVerified: true", ML-DSA-87 signature 4627 bytes.
   Caption: "On-chain proof: pqc_hybrid_verify = verified".

4. **Browser — explorer (20s)**
   https://explore.qore.network, switch to Testnet, paste the heartbeat
   tx hash. Show the transaction detail (success, block, from address).
   Caption: "Verified on the QoreChain testnet explorer".

5. **Browser — project page (10s)**
   https://build.qorechain.io/p/pq-heartbeat
   Caption: "PQ Heartbeat — Build Before Q-Day, Quantum Pass".

## Notes

- Record at 1080p, keep the whole video under 3:00.
- Upload to YouTube (Public or Unlisted) and paste the link into the
  Video field on the project page before the Dec 2 23:59 UTC deadline.
- The throwaway testnet account and contract addresses are in README.md
  under "Testnet proof" — use those hashes for the explorer shot.
