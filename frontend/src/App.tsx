import { useMemo, useState } from 'react';
import { getPublicKey } from '@stellar/freighter-api';
import { invokeWithFreighter, sc } from './soroban';

function todayYYYYMMDD(): number {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return Number(`${yyyy}${mm}${dd}`);
}

export default function App() {
  const [pubKey, setPubKey] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [day, setDay] = useState<number>(todayYYYYMMDD());
  const [depositAmount, setDepositAmount] = useState<string>('100');

  const disabled = useMemo(() => !pubKey, [pubKey]);

  async function connect() {
    const pk = await getPublicKey();
    setPubKey(pk);
    setStatus(`Connected: ${pk}`);
  }

  async function deposit() {
    if (!pubKey) return;
    setStatus('Depositing...');
    const resp = await invokeWithFreighter(pubKey, 'deposit', [
      sc.address(pubKey),
      sc.i128(BigInt(depositAmount)),
    ]);
    setStatus(`Deposit submitted: ${resp.status}`);
  }

  async function withdraw() {
    if (!pubKey) return;
    setStatus('Withdrawing...');
    const resp = await invokeWithFreighter(pubKey, 'withdraw', [sc.address(pubKey), sc.u32(day)]);
    setStatus(`Withdraw submitted: ${resp.status}`);
  }

  return (
    <div style={{ maxWidth: 720, margin: '40px auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Steps-Locked Crypto (Satellite → Soroban)</h1>
      <p>Oracle writes your daily steps on-chain. Withdrawals only succeed when steps ≥ target.</p>

      <button onClick={connect}>Connect Freighter</button>

      <hr />

      <label>
        Day (YYYYMMDD):{' '}
        <input
          value={day}
          onChange={(e) => setDay(Number(e.target.value))}
          style={{ width: 140 }}
        />
      </label>

      <div style={{ display: 'flex', gap: 12, marginTop: 16, alignItems: 'center' }}>
        <input
          disabled={disabled}
          value={depositAmount}
          onChange={(e) => setDepositAmount(e.target.value)}
          style={{ width: 120 }}
        />
        <button disabled={disabled} onClick={deposit}>
          Deposit
        </button>
        <button disabled={disabled} onClick={withdraw}>
          Withdraw (if unlocked)
        </button>
      </div>

      <p style={{ marginTop: 16, whiteSpace: 'pre-wrap' }}>{status}</p>
    </div>
  );
}
