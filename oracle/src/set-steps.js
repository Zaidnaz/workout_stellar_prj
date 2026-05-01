import yargs from 'yargs/yargs';
import { hideBin } from 'yargs/helpers';
import {
  Contract,
  Keypair,
  Networks,
  rpc,
  TransactionBuilder,
  nativeToScVal,
} from '@stellar/stellar-sdk';

const argv = yargs(hideBin(process.argv))
  .option('rpc', { type: 'string', demandOption: true })
  .option('network', { type: 'string', choices: ['testnet', 'futurenet'], demandOption: true })
  .option('contract', { type: 'string', demandOption: true })
  .option('oracle-secret', { type: 'string', demandOption: true })
  .option('user', { type: 'string', demandOption: true })
  .option('day', { type: 'number', demandOption: true })
  .option('steps', { type: 'number', demandOption: true })
  .strict()
  .parseSync();

const networkPassphrase =
  argv.network === 'testnet' ? Networks.TESTNET : Networks.FUTURENET;

const server = new rpc.Server(argv.rpc);

const oracleKp = Keypair.fromSecret(argv['oracle-secret']);
const oraclePub = oracleKp.publicKey();

const account = await server.getAccount(oraclePub);
const contract = new Contract(argv.contract);

const op = contract.call(
  'set_steps',
  nativeToScVal(argv.user, { type: 'address' }),
  nativeToScVal(argv.day, { type: 'u32' }),
  nativeToScVal(argv.steps, { type: 'u32' })
);

let tx = new TransactionBuilder(account, {
  fee: '100000',
  networkPassphrase,
})
  .addOperation(op)
  .setTimeout(60)
  .build();

tx.sign(oracleKp);

const sim = await server.simulateTransaction(tx);
if (rpc.Api.isSimulationError(sim)) {
  console.error('Simulation failed:', sim);
  process.exit(1);
}

tx = rpc.assembleTransaction(tx, sim).build();
tx.sign(oracleKp);

const send = await server.sendTransaction(tx);
console.log('sendTransaction:', send);
