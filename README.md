# Batch Payroll Sender

A CLI utility that reads a CSV file of recipient Stellar addresses and XLM amounts, validates every row, chunks operations into batches of up to 100 operations per transaction, handles unfunded destination accounts, and saves a JSON receipt.

## Features
- Strictly validates every Stellar Ed25519 address and positive numeric amount before submitting any transaction
- Chunks large payrolls into Stellar-compliant transactions of at most 100 operations each
- Checks Horizon account existence and automatically uses `createAccount` for unfunded destinations (HTTP `404`)
- Supports safe `--dry-run` mode to validate CSVs and preview totals without signing
- Writes batch transaction hashes and timestamps to `payroll_receipt.json`

## Project Structure
- `payroll.js` — CSV parser, validator, chunker, and Stellar transaction submitter
- `sample_payroll.csv` — Example payroll input file
- `package.json` — Project dependencies

## Setup & Run
```bash
npm install
node payroll.js --dry-run
```

To submit on Stellar Testnet:
```powershell
$env:SOURCE_SECRET="S..."
node payroll.js sample_payroll.csv
```

## Network
- **Horizon:** `https://horizon-testnet.stellar.org`
