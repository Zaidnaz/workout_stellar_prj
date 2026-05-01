import {
  Contract,
  Networks,
  rpc,
  TransactionBuilder,
  nativeToScVal,
  xdr,
} from '@stellar/stellar-sdk';
import { signTransaction } from '@stellar/freighter-api';

export function getNetworkPassphrase(): string {
  const passphrase = import.meta.env.VITE_NETWORK_PASSPHRASE as string | undefined;
  return passphrase ?? Networks.TESTNET;
}

export function getRpcUrl(): string {
  const rpc = import.meta.env.VITE_SOROBAN_RPC_URL as string | undefined;
  if (!rpc) throw new Error('Missing VITE_SOROBAN_RPC_URL');
  return rpc;
}

export function getContractId(): string {
  const cid = import.meta.env.VITE_CONTRACT_ID as string | undefined;
  if (!cid) throw new Error('Missing VITE_CONTRACT_ID');
  return cid;
}

export async function invokeWithFreighter(
  publicKey: string,
  method: string,
  args: xdr.ScVal[]
): Promise<rpc.Api.SendTransactionResponse> {
  const server = new rpc.Server(getRpcUrl());
  const account = await server.getAccount(publicKey);
  const contract = new Contract(getContractId());

  const op = contract.call(method, ...args);
  let tx = new TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: getNetworkPassphrase(),
  })
    .addOperation(op)
    .setTimeout(60)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error('Simulation error');
  }
  tx = rpc.assembleTransaction(tx, sim).build();

  const xdrTx = tx.toXDR();
  const signedXdr = await signTransaction(xdrTx, {
    networkPassphrase: getNetworkPassphrase(),
    accountToSign: publicKey,
  });

  const signedTx = TransactionBuilder.fromXDR(signedXdr, getNetworkPassphrase());
  return server.sendTransaction(signedTx);
}

export const sc = {
  address: (addr: string) => nativeToScVal(addr, { type: 'address' }),
  u32: (n: number) => nativeToScVal(n, { type: 'u32' }),
  i128: (n: bigint) => nativeToScVal(n.toString(), { type: 'i128' }),
};
