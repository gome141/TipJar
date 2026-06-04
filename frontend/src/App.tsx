import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract, useBalance } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { parseEther, formatEther } from "viem";
import { shortAddr, formatDistanceToNow } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "tip", type: "function", stateMutability: "payable", inputs: [{ name: "to", type: "address" }, { name: "message", type: "string" }], outputs: [] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "from", type: "address" }, { name: "to", type: "address" }, { name: "amount", type: "uint256" }, { name: "message", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "totalReceived", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "totalTips", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "globalVolume", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#22c55e";
const AMOUNTS = ["0.1", "0.5", "1", "5", "10"];

export default function App() {
  const { isConnected, address } = useAccount();
  const [toAddr, setToAddr] = useState(""); const [amount, setAmount] = useState("1"); const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const { data: usdcBal } = useBalance({ address, query: { enabled: !!address } });

  const { data: feed, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)], query: { refetchInterval: 10000 } });
  const { data: totalTips } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalTips" });
  const { data: volume } = useReadContract({ address: ADDR, abi: ABI, functionName: "globalVolume" });
  const { data: myReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalReceived", args: [address!], query: { enabled: !!address } });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setMessage(""); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const tips = (feed as any[]) ?? [];
  const amtBig = (() => { try { return parseEther(amount); } catch { return 0n; } })();

  return (
    <div className="min-h-screen bg-[#080b14]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💸</span>
          <span className="font-bold text-white text-lg">Tip<span style={{ color: AC }}>Jar</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Robinhood Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">💸</div>
          <h1 className="text-4xl font-black text-white mb-3">Tip Any <span style={{ color: AC }}>Wallet</span></h1>
          <p className="text-slate-400 text-sm">Send USDC tips with a thank-you note. Instant, on-chain, forever.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 max-w-xs mx-auto">
            {[{ label: "Tips sent", value: totalTips?.toString() ?? "0" }, { label: "Volume", value: volume ? parseFloat(formatEther(volume as bigint)).toFixed(1) + " USDC" : "—" }, { label: "You received", value: myReceived ? parseFloat(formatEther(myReceived as bigint)).toFixed(2) + " USDC" : "—" }].map(s => (
              <div key={s.label} className="bg-slate-800/60 rounded-xl p-2 text-center border border-white/8"><p className="text-white font-bold text-sm">{s.value}</p><p className="text-slate-500 text-xs">{s.label}</p></div>
            ))}
          </div>
        </div>

        {!isConnected ? <div className="text-center py-8 text-slate-500">Connect wallet to send a tip</div> : (
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
            <h2 className="font-bold text-white mb-4">Send a Tip 💸</h2>
            <input value={toAddr} onChange={e => setToAddr(e.target.value)} placeholder="Recipient 0x... address" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none font-mono mb-3" />
            <div className="mb-3">
              <p className="text-xs text-slate-400 mb-2">Amount (USDC) · Bal: {usdcBal ? parseFloat(formatEther(usdcBal.value)).toFixed(2) : "—"}</p>
              <div className="flex gap-2 mb-2">{AMOUNTS.map(a => <button key={a} onClick={() => setAmount(a)} className="flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all" style={amount === a ? { background: `${AC}30`, color: AC, borderColor: `${AC}60` } : { borderColor: "rgba(255,255,255,0.1)", color: "#64748b" }}>{a}</button>)}</div>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} step="0.1" min="0.01" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
            </div>
            <input value={message} onChange={e => setMessage(e.target.value)} placeholder="Thank-you note (optional)" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-3" />
            {done ? <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>💸 Tip sent!</div>
              : <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "tip", args: [toAddr as `0x${string}`, message], value: amtBig })} disabled={isLoading || !toAddr || amtBig === 0n || toAddr.length !== 42} className="w-full py-3 rounded-xl font-bold text-sm text-black disabled:opacity-50" style={{ background: AC }}>{isLoading ? (isPending ? "Confirm..." : "Sending...") : `💸 Tip ${amount} USDC`}</button>}
            {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
          </div>
        )}

        <h2 className="text-lg font-bold text-white mb-3">Recent Tips</h2>
        <div className="space-y-2">
          {tips.map((t: any, i: number) => (
            <div key={i} className="bg-slate-900/60 border border-white/8 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{shortAddr(t.from)}</span><span>→</span><span>{shortAddr(t.to)}</span>
                </div>
                <span className="font-bold text-sm" style={{ color: AC }}>{parseFloat(formatEther(t.amount)).toFixed(2)} USDC</span>
              </div>
              {t.message && <p className="text-slate-300 text-sm">{t.message}</p>}
              <p className="text-slate-600 text-xs mt-1">{formatDistanceToNow(Number(t.timestamp))}</p>
            </div>
          ))}
          {tips.length === 0 && <div className="text-center py-8 text-slate-500">No tips yet — send the first one!</div>}
        </div>
        <footer className="mt-10 text-center text-xs text-slate-600"><p>TipJar · <a href={`https://explorer.testnet.chain.robinhood.com/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p></footer>
      </main>
    </div>
  );
}
