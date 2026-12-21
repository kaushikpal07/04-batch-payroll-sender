# 04. Batch Payroll Sender

> **Status:** Incomplete / Starter Project (Intentional TODOs for developers to complete)  
> **Network:** Stellar Testnet (`https://horizon-testnet.stellar.org`)  
> **Faucet:** `https://friendbot.stellar.org?addr=<PUBLIC_KEY>`

## Overview
CLI tool that reads a CSV file of employee wallets and XLM amounts and dispatches them in batched Stellar transactions.

## Project Structure
- `payroll.js`
- `sample_payroll.csv`
- `package.json`

## Setup & Run
```bash
npm install
node payroll.js
```

## Incomplete Parts / Known Issues (Developer Tasks)
Please inspect the codebase and resolve the following items to complete this project:

1. **Validate CSV rows** — `payroll.js`
   - Reject invalid Ed25519 keys, negative/zero amounts, and malformed CSV lines.
2. **Implement 100-op chunking** — `payroll.js`
   - Split large payroll files into transactions of at most 100 operations each.
3. **Handle unfunded destination accounts** — `payroll.js`
   - Check account existence on Horizon and fall back to `createAccount` when needed.
4. **Loop through all rows & write receipt JSON** — `payroll.js`
   - Currently only `rows[0]` is added to the transaction builder.

## Optional Stretch Goals
- Support non-native assets like USDC
- Add `--dry-run` and total XLM cost summary
