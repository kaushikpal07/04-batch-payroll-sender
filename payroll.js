const fs = require('fs');
const StellarSdk = require('@stellar/stellar-sdk');

const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const networkPassphrase = StellarSdk.Networks.TESTNET;
const MAX_OPS_PER_TX = 100;

function parseAndValidateCsv(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const rows = [];
  const errors = [];

  lines.slice(1).forEach((line, idx) => {
    const [address, amount, memo] = line.split(',').map(s => (s || '').trim());
    const lineNo = idx + 2;
    if (!StellarSdk.StrKey.isValidEd25519PublicKey(address)) {
      errors.push(`Line ${lineNo}: invalid Stellar address "${address}"`);
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      errors.push(`Line ${lineNo}: invalid amount "${amount}"`);
      return;
    }
    rows.push({ address, amount: amt.toFixed(7), memo: memo || '' });
  });

  if (errors.length) {
    throw new Error('CSV validation failed:\n' + errors.join('\n'));
  }
  return rows;
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function accountExists(pub) {
  try {
    await server.loadAccount(pub);
    return true;
  } catch (err) {
    if (err.response && err.response.status === 404) return false;
    throw err;
  }
}

async function runPayroll(secretKey, csvPath) {
  const dryRun = process.argv.includes('--dry-run') || !secretKey;
  const rows = parseAndValidateCsv(csvPath);
  const totalXlm = rows.reduce((s, r) => s + parseFloat(r.amount), 0);
  const batches = chunk(rows, MAX_OPS_PER_TX);

  console.log(`Validated ${rows.length} rows (${totalXlm.toFixed(7)} XLM total) across ${batches.length} batch(es).`);
  if (dryRun) {
    console.log('Dry-run mode active. Pass SOURCE_SECRET=S... to submit.');
    return;
  }

  const pair = StellarSdk.Keypair.fromSecret(secretKey);
  const receipts = [];

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const acc = await server.loadAccount(pair.publicKey());
    const builder = new StellarSdk.TransactionBuilder(acc, { fee: StellarSdk.BASE_FEE, networkPassphrase });

    for (const row of batch) {
      const exists = await accountExists(row.address);
      if (exists) {
        builder.addOperation(StellarSdk.Operation.payment({
          destination: row.address,
          asset: StellarSdk.Asset.native(),
          amount: row.amount
        }));
      } else {
        builder.addOperation(StellarSdk.Operation.createAccount({
          destination: row.address,
          startingBalance: row.amount
        }));
      }
    }

    const memoText = batch.length === 1 && batch[0].memo ? batch[0].memo : `payroll-b${i + 1}`;
    builder.addMemo(StellarSdk.Memo.text(memoText.slice(0, 28)));

    const tx = builder.setTimeout(180).build();
    tx.sign(pair);
    const res = await server.submitTransaction(tx);
    receipts.push({ batch: i + 1, count: batch.length, txHash: res.hash, timestamp: new Date().toISOString() });
    console.log(`Batch ${i + 1} submitted: ${res.hash}`);
  }

  fs.writeFileSync('payroll_receipt.json', JSON.stringify(receipts, null, 2));
  console.log('Saved payroll_receipt.json');
}

runPayroll(process.env.SOURCE_SECRET, process.argv.find(a => a.endsWith('.csv')) || './sample_payroll.csv')
  .catch(err => { console.error(err.message); process.exit(1); });
