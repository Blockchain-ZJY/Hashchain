import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Activity, 
  Box, 
  Database, 
  ShieldCheck, 
  Upload, 
  Search, 
  RefreshCcw, 
  ChevronRight,
  Clock,
  Hash,
  AlertCircle,
  Layers,
  Cpu,
  Zap,
  Lock,
  ExternalLink,
  Terminal,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const App = () => {
  const [stats, setStats] = useState({ totalBlocks: 0, latestBlockHash: '0', pendingEventsCount: 0, threshold: 32 });
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState('');
  const [inputMode, setInputMode] = useState('json'); // 'json' or 'kv'
  const [kvPairs, setKvPairs] = useState([{ key: '', value: '' }]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlock, setSelectedBlock] = useState(null);

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/v1/status');
      if (res.data) setStats(res.data);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchBlocks = async () => {
    try {
      const res = await axios.get('/api/v1/blocks/recent?limit=10');
      setBlocks(Array.isArray(res.data) ? res.data : []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch blocks', err);
      setBlocks([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchBlocks();
    const interval = setInterval(() => {
      fetchStats();
      fetchBlocks();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const [lastTxHash, setLastTxHash] = useState(null);

  const handleUpload = async (e) => {
    e.preventDefault();
    try {
      let data;
      if (inputMode === 'json') {
        if (!payload) return;
        data = JSON.parse(payload);
      } else {
        // Convert KV pairs to a single object
        const filtered = kvPairs.filter(p => p.key.trim());
        if (filtered.length === 0) return;
        
        // If it's a single KV pair with 'key' and 'value' as keys, the backend handles it specially
        // But usually we want to send a map of all pairs
        data = {};
        filtered.forEach(p => {
          data[p.key] = p.value;
        });
        
        // If there's only one pair and we want to use it as the eventId/payload
        if (filtered.length === 1) {
          data = { key: filtered[0].key, value: filtered[0].value };
        }
      }

      const res = await axios.post('/api/v1/events', data);
      if (res.data && res.data.txHash) {
        setLastTxHash(res.data.txHash);
      }
      setPayload('');
      setKvPairs([{ key: '', value: '' }]);
      fetchStats();
    } catch (err) {
      alert('Invalid format or server error.');
    }
  };

  const addKvPair = () => setKvPairs([...kvPairs, { key: '', value: '' }]);
  const updateKvPair = (index, field, val) => {
    const newPairs = [...kvPairs];
    newPairs[index][field] = val;
    setKvPairs(newPairs);
  };
  const removeKvPair = (index) => {
    if (kvPairs.length > 1) {
      setKvPairs(kvPairs.filter((_, i) => i !== index));
    }
  };



  const handleSearch = async () => {
    setLoading(true);
    try {
      let res;
      if (!searchQuery.trim()) {
        res = await axios.get('/api/v1/blocks/recent?limit=10');
      } else {
        // Try searching by hash first if it looks like a hash (optional, but good UX)
        // For now, let's just use the search endpoint which searches event data
        // Or we can check if it matches a block hash format
        res = await axios.get(`/api/v1/blocks/search?q=${searchQuery}`);
      }
      setBlocks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Search failed', err);
      setBlocks([]);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-slate-200 selection:bg-blue-500/30 font-sans">
      {/* Ambient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-900/10 blur-[140px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] bg-indigo-900/10 blur-[140px] rounded-full" />
        <div className="absolute top-[30%] left-[40%] w-[20%] h-[20%] bg-purple-900/5 blur-[100px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12 py-12">
        {/* Navigation */}
        <nav className="flex flex-col lg:flex-row justify-between items-center mb-20 gap-8">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative w-14 h-14 bg-[#0a0a0a] rounded-2xl flex items-center justify-center border border-white/10">
                <Layers className="text-blue-500" size={32} />
              </div>
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-white">
                HASH<span className="text-blue-500">CHAIN</span>
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Mainnet Node v1.0.4</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 bg-white/[0.02] p-2 rounded-2xl border border-white/5 backdrop-blur-md">
            <button className="btn-gradient px-8 py-2.5 text-sm flex items-center gap-2">
              <Zap size={16} fill="currentColor" />
              Explorer
            </button>
          </div>
        </nav>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          <StatCard icon={<Box />} label="Block Height" value={stats.totalBlocks} color="blue" />
          <StatCard icon={<Cpu />} label="Mempool" value={stats.pendingEventsCount} sub={`${stats.threshold} cap`} color="purple" progress={(stats.pendingEventsCount/stats.threshold)*100} />
          <StatCard icon={<Database />} label="Database" value="CouchDB" sub="3.3.3" color="emerald" />
          <StatCard icon={<Lock />} label="Algorithm" value="SHA-256" sub="Merkle" color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Ledger Feed */}
          <div className="lg:col-span-8 space-y-10">
            <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center gap-6">
              <div className="space-y-1">
                <h2 className="text-3xl font-bold text-white tracking-tight">Ledger Activity</h2>
                <p className="text-slate-500 text-sm">Real-time block propagation and verification</p>
              </div>
              <div className="relative w-full sm:w-80 group">
                <Search 
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-blue-500 transition-colors cursor-pointer hover:text-blue-400" 
                  size={20} 
                  onClick={handleSearch}
                />
                <input 
                  type="text" 
                  placeholder="Search event data..." 
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all text-sm placeholder:text-slate-700"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
            </div>

            <div className="space-y-6">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-32 gap-6">
                    <div className="relative">
                      <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                      <Activity className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-500" size={24} />
                    </div>
                    <p className="text-slate-500 font-bold tracking-widest text-xs uppercase">Syncing with Peer...</p>
                  </div>
                ) : blocks.length > 0 ? (
                  blocks.map((block, idx) => (
                    <BlockCard key={block.hash} block={block} isLatest={idx === 0} onExplore={() => setSelectedBlock(block)} />
                  ))
                ) : (
                  <div className="glass-panel p-24 text-center border-dashed">
                    <Box className="mx-auto text-slate-800 mb-6" size={64} />
                    <h3 className="text-xl font-bold text-slate-400">Empty Ledger</h3>
                    <p className="text-slate-600 mt-2">No blocks have been mined on this chain yet.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Sidebar Controls */}
          <div className="lg:col-span-4 space-y-10">
            {/* Broadcast Card */}
            <div className="glass-panel p-8 relative group overflow-hidden">
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-600/10 blur-[80px] group-hover:bg-blue-600/20 transition-all duration-700 pointer-events-none" />
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-lg">
                    <Upload className="text-blue-400" size={20} />
                  </div>
                  <h3 className="text-xl font-bold text-white">Broadcast Event</h3>
                </div>
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                  <button 
                    type="button"
                    onClick={() => setInputMode('json')}
                    className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${inputMode === 'json' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    JSON
                  </button>
                  <button 
                    type="button"
                    onClick={() => setInputMode('kv')}
                    className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${inputMode === 'kv' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    K-V
                  </button>
                </div>
              </div>

              <form onSubmit={handleUpload} className="space-y-6">
                <AnimatePresence>
                  {lastTxHash && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-4 overflow-hidden"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Transaction Hash</p>
                        <button 
                          onClick={() => setLastTxHash(null)}
                          className="text-slate-500 hover:text-white transition-colors"
                        >
                          <RefreshCcw size={12} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="mono text-[10px] text-slate-300 truncate flex-1">{lastTxHash}</p>
                        <button 
                          type="button"
                          onClick={() => {
                            setSearchQuery(lastTxHash);
                            setLastTxHash(null);
                          }}
                          className="text-[9px] font-black text-blue-500 hover:text-blue-400 uppercase tracking-tighter whitespace-nowrap"
                        >
                          Use in Search
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {inputMode === 'json' ? (
                  <div className="relative">
                    <textarea 
                      className="w-full h-48 bg-[#080808] border border-white/10 rounded-2xl p-5 mono text-[11px] leading-relaxed focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all placeholder:text-slate-800"
                      placeholder='{
  "event": "ASSET_TRANSFER",
  "data": {
    "id": "TX-9921",
    "val": 450.00
  }
}'
                      value={payload}
                      onChange={(e) => setPayload(e.target.value)}
                    />
                    <div className="absolute bottom-4 right-4 flex items-center gap-2 text-[9px] font-black text-slate-600 uppercase tracking-widest">
                      <Terminal size={12} />
                      JSON Input
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto overflow-x-hidden pr-1">
                    {kvPairs.map((pair, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                        <input 
                          type="text"
                          placeholder="Key"
                          className="w-full bg-[#080808] border border-white/10 rounded-xl px-3 py-2 text-[11px] focus:outline-none focus:border-blue-500/50 transition-colors"
                          value={pair.key}
                          onChange={(e) => updateKvPair(idx, 'key', e.target.value)}
                        />
                        <input 
                          type="text"
                          placeholder="Value"
                          className="w-full bg-[#080808] border border-white/10 rounded-xl px-3 py-2 text-[11px] focus:outline-none focus:border-blue-500/50 transition-colors"
                          value={pair.value}
                          onChange={(e) => updateKvPair(idx, 'value', e.target.value)}
                        />
                        <button 
                          type="button"
                          onClick={() => removeKvPair(idx)}
                          className="p-1.5 text-slate-600 hover:text-red-400 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    <button 
                      type="button"
                      onClick={addKvPair}
                      className="w-full py-2 border border-dashed border-white/10 rounded-xl text-[9px] font-black text-slate-500 uppercase tracking-widest hover:border-blue-500/30 hover:text-blue-400 transition-all mt-2"
                    >
                      + Add Pair
                    </button>
                  </div>
                )}
                
                <button type="submit" className="w-full btn-gradient py-4 text-sm tracking-widest font-black uppercase">
                  Submit to Network
                </button>
              </form>
            </div>



            {/* Network Health */}
            <div className="glass-panel p-8">
              <h3 className="text-sm font-black text-slate-500 uppercase tracking-[0.2em] mb-8">Network Health</h3>
              <div className="space-y-6">
                <HealthRow label="Node Latency" value="24ms" status="good" />
                <HealthRow label="Peer Count" value="12 Active" status="good" />
                <HealthRow label="Throughput" value="1.2 TPS" status="neutral" />
                
                <div className="pt-6 border-t border-white/5 space-y-3">
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Latest Block Pointer</p>
                  <div className="flex items-center gap-3 bg-white/[0.02] p-3 rounded-xl border border-white/5">
                    <Hash size={14} className="text-blue-500" />
                    <p className="text-[10px] text-slate-400 mono truncate">{stats.latestBlockHash}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {selectedBlock && (
          <EventModal block={selectedBlock} onClose={() => setSelectedBlock(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};

const StatCard = ({ icon, label, value, sub, color, progress }) => {
  const colors = {
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  };
  
  return (
    <div className="glass-panel p-8 group">
      <div className="flex justify-between items-start mb-6">
        <div className={`p-3 rounded-xl border ${colors[color]}`}>
          {React.cloneElement(icon, { size: 24 })}
        </div>
        {progress !== undefined && (
          <span className="text-[10px] font-black text-slate-500 bg-white/5 px-2 py-1 rounded border border-white/5">
            {Math.round(progress)}%
          </span>
        )}
      </div>
      <div className="space-y-1">
        <p className="text-3xl font-black text-white tracking-tighter">{value}</p>
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
          {sub && <p className="text-[10px] font-bold text-slate-600">{sub}</p>}
        </div>
      </div>
      {progress !== undefined && (
        <div className="mt-4 w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className={`h-full bg-gradient-to-r ${color === 'blue' ? 'from-blue-500 to-cyan-400' : 'from-purple-500 to-pink-500'}`}
          />
        </div>
      )}
    </div>
  );
};

const BlockCard = ({ block, isLatest, onExplore }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="glass-panel p-8 group relative overflow-hidden"
  >
    {isLatest && (
      <div className="absolute top-0 right-0">
        <div className="bg-blue-600 text-[10px] font-black px-6 py-2 rounded-bl-2xl uppercase tracking-[0.2em] shadow-xl shadow-blue-600/20">
          Head Block
        </div>
      </div>
    )}
    
    <div className="flex flex-col md:flex-row gap-10">
      {/* Index Visual */}
      <div className="flex md:flex-col items-center gap-6">
        <div className="relative">
          <div className="absolute -inset-2 bg-blue-500/20 rounded-full blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="relative w-16 h-16 rounded-2xl bg-[#0a0a0a] border border-white/10 flex items-center justify-center group-hover:border-blue-500/50 transition-all duration-500">
            <span className="text-2xl font-black text-white">#{block.index}</span>
          </div>
        </div>
        <div className="hidden md:block w-px h-full bg-gradient-to-b from-white/10 via-white/5 to-transparent" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5 text-[11px] font-bold text-slate-400 bg-white/[0.03] px-4 py-2 rounded-xl border border-white/5">
              <Clock size={14} className="text-blue-500" />
              {new Date(block.timestamp).toLocaleString()}
            </div>
            <div className="flex items-center gap-2.5 text-[11px] font-bold text-emerald-400 bg-emerald-500/5 px-4 py-2 rounded-xl border border-emerald-500/10">
              <Activity size={14} />
              {block.events.length} Events
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-600 mono">
            <ExternalLink size={12} />
            {block.timestamp}
          </div>
        </div>

        {/* Hash Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
          <HashBox label="Current Hash" hash={block.hash} active />
          <HashBox label="Parent Hash" hash={block.prevHash} />
        </div>

        {/* Data Payload */}
        <div className="bg-[#080808] rounded-2xl p-6 border border-white/5 group-hover:border-white/10 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Merkle Root</p>
            </div>
            <span className="mono text-[10px] text-purple-400/60 break-all">{block.merkleRoot}</span>
          </div>
          
          <div className="grid grid-cols-1 gap-3">
            {block.events.slice(0, 3).map((event, i) => (
              <div key={i} className="flex items-center gap-4 text-[11px] bg-white/[0.01] p-3 rounded-xl border border-white/[0.02] hover:bg-white/[0.03] transition-colors group/item">
                <ChevronRight size={14} className="text-slate-700 group-hover/item:text-blue-500 transition-colors" />
                <span className="text-slate-600 mono font-bold">{event.eventId.substring(0, 8)}</span>
                <span className="text-slate-400 truncate font-medium">{JSON.stringify(event.payload)}</span>
              </div>
            ))}
            {block.events.length > 3 && (
              <button 
                onClick={onExplore}
                className="text-[10px] font-black text-blue-500 hover:text-blue-400 transition-colors pt-2 flex items-center gap-2 ml-1"
              >
                EXPLORE ALL {block.events.length} EVENTS <ChevronRight size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  </motion.div>
);

const HashBox = ({ label, hash, active }) => (
  <div className="space-y-2.5 min-w-0">
    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2">
      <Hash size={12} className={active ? 'text-blue-500' : ''} />
      {label}
    </p>
    <div className={`mono text-[11px] p-3 rounded-xl border transition-all break-all ${
      active 
        ? 'text-blue-400 bg-blue-500/[0.03] border-blue-500/20' 
        : 'text-slate-500 bg-white/[0.01] border-white/5'
    }`}>
      {hash}
    </div>
  </div>
);

const HealthRow = ({ label, value, status }) => (
  <div className="flex justify-between items-center">
    <span className="text-xs font-medium text-slate-500">{label}</span>
    <div className="flex items-center gap-2">
      <span className="text-xs font-bold text-slate-300">{value}</span>
      <div className={`w-1.5 h-1.5 rounded-full ${
        status === 'good' ? 'bg-emerald-500' : status === 'neutral' ? 'bg-amber-500' : 'bg-red-500'
      }`} />
    </div>
  </div>
);

const EventModal = ({ block, onClose }) => {
  if (!block) return null;
  
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-8 border-b border-white/5 flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-bold text-white">Block #{block.index} Events</h3>
            <p className="text-slate-500 text-sm mt-1">{block.events.length} total events in this block</p>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 space-y-4">
          {block.events.map((event, i) => (
            <div key={i} className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <span className="text-xs font-black text-blue-400 uppercase tracking-widest">Event ID</span>
                  <span className="mono text-sm text-slate-300">{event.eventId}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-600 mono">{new Date(block.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="bg-black/40 rounded-xl p-4 border border-white/5">
                <pre className="mono text-xs text-slate-400 leading-relaxed overflow-x-auto whitespace-pre-wrap break-all">
                  {JSON.stringify(event.payload, null, 2)}
                </pre>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default App;
