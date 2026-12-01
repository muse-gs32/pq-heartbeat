/**
 * heartbeat.ts — PQ Heartbeat.
 *
 * Sends one heartbeat to the Counter contract on the QoreChain testnet
 * (qorechain-diana, EVM chain id 9800) and reads it back, then verifies the
 * hybrid-signed window-open transaction on chain via the public REST API.
 *
 * Prerequisites, in order (each needs test QOR from the faucet first):
 *   pnpm window register   # registers the ML-DSA-87 key, once (~0.09 QOR)
 *   pnpm window open       # hybrid-signed; prints `opened: <HASH>`
 *   pnpm deploy:testnet    # deploys Counter inside the open window
 * Then put the `opened:` hash into .env as WINDOW_OPEN_TX.
 *
 * Run:  pnpm heartbeat
 *
 * Writes proof.json (public evidence: addresses, tx hashes, verification).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const REST = "https://api-testnet.qore.host";
const EVM_RPC = "https://evm-testnet.qore.host";
const CHAIN_ID = 9800;
const EXPLORER = "https://explore.qore.network";

const counterAbi = parseAbi([
  "function count() view returns (uint256)",
  "function increment()",
  "event CountChanged(uint256 newCount)",
]);

const diana = {
  id: CHAIN_ID,
  name: "QoreChain Diana Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [EVM_RPC] } },
} as const;

function b64bytes(s: string): number {
  return Buffer.from(s, "base64").length;
}

function b64str(s: string): string {
  return Buffer.from(s, "base64").toString("utf8");
}

async function verifyHybridWindowOpen(hash: string) {
  const res = await fetch(`${REST}/cosmos/tx/v1beta1/txs/${hash}`);
  if (!res.ok) throw new Error(`REST lookup failed: HTTP ${res.status}`);
  const body = await res.json();
  const txResponse = body.tx_response ?? {};
  const code = txResponse.code;
  const events: any[] = txResponse.events ?? [];

  // pqc_hybrid_verify event: attribute keys/values may be plain strings
  // or base64-encoded depending on the REST endpoint, so accept both.
  const plain = (s: string) => s;
  const maybeB64 = (s: string) => {
    try {
      const d = Buffer.from(s, "base64").toString("utf8");
      return /^[\x20-\x7e]+$/.test(d) ? d : s;
    } catch {
      return s;
    }
  };
  let hybridVerified = false;
  for (const ev of events) {
    if (ev.type !== "pqc_hybrid_verify") continue;
    for (const attr of ev.attributes ?? []) {
      const k = plain(attr.key) === "status" ? "status" : maybeB64(attr.key);
      const v = plain(attr.value) === "verified" ? "verified" : maybeB64(attr.value);
      if (k === "status" && v === "verified") {
        hybridVerified = true;
      }
    }
  }

  // Signatures: the classical secp256k1 signature is 64 bytes (in
  // tx.signatures); the ML-DSA-87 signature lives in the
  // PQCHybridSignature extension option (pqc_signature, base64).
  const signatures: string[] = (body.tx?.signatures ?? []).map(String);
  const sigBytes = signatures.map(b64bytes);
  const exts: any[] = body.tx?.body?.extension_options ?? [];
  const pqcSig = exts.find((e) => e?.["@type"]?.includes("PQCHybridSignature"))?.pqc_signature;
  const mldsaBytes = pqcSig ? b64bytes(String(pqcSig)) : sigBytes.length ? Math.max(...sigBytes) : 0;

  const raw = JSON.stringify(body);
  const hasExtension = raw.includes("PQCHybridSignature");

  return {
    hash,
    code,
    hybridVerified,
    hasPqcHybridSignatureExtension: hasExtension,
    signatureBytes: sigBytes,
    mldsa87SignatureBytes: mldsaBytes,
    explorer: `${EXPLORER} (switch to Testnet, search the hash)`,
    rest: `${REST}/cosmos/tx/v1beta1/txs/${hash}`,
  };
}

async function main() {
  const privateKey = (process.env.PRIVATE_KEY ?? "").trim() as `0x${string}`;
  if (!privateKey || privateKey === "0x" + "0".repeat(64)) {
    throw new Error("PRIVATE_KEY is not set in .env (run node make-key.mjs first)");
  }
  const account = privateKeyToAccount(privateKey);

  // Contract address from the Ignition deployment.
  const deployed = JSON.parse(
    readFileSync("ignition/deployments/chain-9800/deployed_addresses.json", "utf8"),
  );
  const contract = deployed["CounterModule#Counter"] as `0x${string}`;
  if (!contract) throw new Error("Counter not deployed yet (run pnpm deploy:testnet first)");

  const publicClient = createPublicClient({ chain: diana, transport: http() });
  const walletClient = createWalletClient({ account, chain: diana, transport: http() });

  const countBefore = await publicClient.readContract({
    address: contract,
    abi: counterAbi,
    functionName: "count",
  });

  console.log(`account:  ${account.address}`);
  console.log(`contract: ${contract}`);
  console.log(`count before heartbeat: ${countBefore}`);

  const hash = await walletClient.writeContract({
    address: contract,
    abi: counterAbi,
    functionName: "increment",
  });
  console.log(`heartbeat tx sent: ${hash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`heartbeat tx mined in block ${receipt.blockNumber} (status ${receipt.status})`);

  const countAfter = await publicClient.readContract({
    address: contract,
    abi: counterAbi,
    functionName: "count",
  });
  console.log(`count after heartbeat: ${countAfter}`);

  // Verify the hybrid-signed window-open transaction, if its hash is known.
  const windowOpenTx = (process.env.WINDOW_OPEN_TX ?? "").trim();
  let windowProof = null;
  if (windowOpenTx) {
    windowProof = await verifyHybridWindowOpen(windowOpenTx);
    console.log(
      `window-open tx: code=${windowProof.code} hybridVerified=${windowProof.hybridVerified} ` +
        `ml-dsa-87 signature=${windowProof.mldsa87SignatureBytes} bytes ` +
        `extension=${windowProof.hasPqcHybridSignatureExtension}`,
    );
  } else {
    console.log("WINDOW_OPEN_TX not set in .env — skipping hybrid verification.");
  }

  const proof = {
    app: "pq-heartbeat",
    network: "qorechain-diana",
    chainId: CHAIN_ID,
    account: { evm: account.address },
    contract,
    heartbeat: {
      txHash: hash,
      blockNumber: receipt.blockNumber.toString(),
      status: receipt.status,
      countBefore: countBefore.toString(),
      countAfter: countAfter.toString(),
      explorer: `${EXPLORER} (switch to Testnet, search the hash)`,
    },
    windowOpenTx: windowProof,
    generatedAt: new Date().toISOString(),
  };
  writeFileSync("proof.json", JSON.stringify(proof, null, 2));
  console.log("proof written to proof.json");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
