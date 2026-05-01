# Satellite (We Work Out) — Steps-Locked Crypto (Soroban)

Prototype showing how an oracle ("Satellite") can write third‑party fitness data (e.g., steps) on-chain and gate withdrawals until a daily step target is met.

This repo contains:

- `contracts/step_lock`: Soroban smart contract that stores daily step counts and locks/unlocks a user's withdrawals.
- `oracle`: Minimal script that simulates Satellite by submitting `set_steps` updates.
- `frontend`: Simple web UI that connects with Freighter and calls read/write contract methods.

## 1) Smart contract

### Prereqs

- Rust toolchain
- Soroban CLI (recommended)

### Build

```bash
cd contracts/step_lock
cargo test
```

## 2) Oracle (Satellite simulator)

The oracle account is the only one allowed to call `set_steps`.

```bash
cd oracle
npm install
node src/set-steps.js --rpc https://soroban-testnet.stellar.org \
  --network testnet \
  --contract <CONTRACT_ID> \
  --oracle-secret <SOROBAN_ORACLE_SECRET> \
  --user <G...USER> \
  --day 20260501 \
  --steps 12034
```

## 3) Frontend

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env`:

```bash
VITE_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_CONTRACT_ID=
```

## Notes

- This is a hackathon-style reference implementation; you should review authorization rules and token-handling before using in production.
