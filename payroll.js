const fs = require('fs');
const StellarSdk = require('@stellar/stellar-sdk');

const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const networkPassphrase = StellarSdk.Networks.TESTNET;

function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  const rows = raw.slice(1).filter(Boolean).map(line => {
    const [address, amount, memo] = line.split(',').map(s => s.trim());
    return { address, amount, memo };
  });
  return rows;
}

async function runPayroll(secretKey, csvPath) {
  const rows = parseCsv(csvPath);
  console.log(`Loaded ${rows.length} payroll entries.`);

  // TODO(1): Validate every destination address and numeric amount > 0 before building any transaction
  // TODO(2): Chunk rows into batches of <= 100 operations (Stellar max ops per transaction is 100)
  // TODO(3): Check if destination accounts exist; if 404, use createAccount instead of payment

  if (!secretKey) {
    console.log('Dry-run only. Pass SOURCE_SECRET env var to submit on testnet.');
    console.log(rows);
    return;
  }

  const pair = StellarSdk.Keypair.fromSecret(secretKey);
  const acc = await server.loadAccount(pair.publicKey());
  const txBuilder = new StellarSdk.TransactionBuilder(acc, { fee: StellarSdk.BASE_FEE, networkPassphrase });

  // Incomplete: only adds the first row as an example
  const first = rows[0];
  txBuilder.addOperation(StellarSdk.Operation.payment({
    destination: first.address,
    asset: StellarSdk.Asset.native(),
    amount: first.amount
  }));

  // TODO(4): Loop through all rows in the chunk and handle per-tx retry/sequence errors
  const tx = txBuilder.setTimeout(180).build();
  tx.sign(pair);
  const res = await server.submitTransaction(tx);
  console.log('Submitted batch tx:', res.hash);
}

runPayroll(process.env.SOURCE_SECRET, './sample_payroll.csv').catch(console.error);
