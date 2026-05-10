import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, RefreshCw, Activity, Server, Globe } from 'lucide-react';

const BitcoinTorMonitor = () => {
  const [currentSnapshot, setCurrentSnapshot] = useState(null);
  const [previousSnapshot, setPreviousSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Calculate Tor metrics from snapshot data
  const calculateMetrics = (snapshotData) => {
    if (!snapshotData || !snapshotData.nodes) {
      return null;
    }

    const nodes = snapshotData.nodes;
    const addresses = Object.keys(nodes);
    
    const totalNodes = addresses.length;
    const torNodes = addresses.filter(addr => addr.endsWith('.onion:8333')).length;
    const torPercentage = totalNodes > 0 ? (torNodes / totalNodes) * 100 : 0;

    return {
      totalNodes,
      torNodes,
      torPercentage,
      timestamp: snapshotData.timestamp,
      snapshotId: snapshotData.timestamp
    };
  };

  // Store snapshot in memory state
  const storeSnapshot = (snapshotData) => {
    const metrics = calculateMetrics(snapshotData);
    if (!metrics) return;

    // Load previous snapshots
    const storedCurrent = currentSnapshot;
    
    // If we have a current snapshot and it's different, move it to previous
    if (storedCurrent && storedCurrent.snapshotId !== metrics.snapshotId) {
      setPreviousSnapshot(storedCurrent);
    }
    
    setCurrentSnapshot(metrics);
  };

  // Fetch latest snapshot from Bitnodes API
  const fetchLatestSnapshot = async () => {
    try {
      setError(null);
      const apiUrl = 'https://bitnodes.io/api/v1/snapshots/latest/';
      const response = await fetch(apiUrl);
      
      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.nodes || typeof data.nodes !== 'object') {
        throw new Error('Invalid snapshot data structure');
      }

      storeSnapshot(data);
      setLastUpdate(new Date());
      setLoading(false);
    } catch (err) {
      setError(`Failed to fetch data: ${err.message}`);
      setLoading(false);
    }
  };

  // Calculate trend comparison
  const calculateTrend = () => {
    if (!currentSnapshot || !previousSnapshot) {
      return { delta: 0, direction: 'none', hasComparison: false };
    }

    const delta = currentSnapshot.torPercentage - previousSnapshot.torPercentage;
    let direction = 'none';
    
    if (delta > 0) {
      direction = 'up';
    } else if (delta < 0) {
      direction = 'down';
    }

    return { delta, direction, hasComparison: true };
  };

  // Initial fetch
  useEffect(() => {
    fetchLatestSnapshot();
  }, []);

  // Auto-refresh every 10 minutes
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchLatestSnapshot();
    }, 10 * 60 * 1000); // 10 minutes

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const trend = calculateTrend();

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short'
    });
  };

  const formatPercentage = (value) => {
    return value.toFixed(4);
  };

  const getTrendIcon = () => {
    switch (trend.direction) {
      case 'up':
        return <TrendingUp className="w-8 h-8 text-green-500" />;
      case 'down':
        return <TrendingDown className="w-8 h-8 text-red-500" />;
      default:
        return <Minus className="w-8 h-8 text-gray-400" />;
    }
  };

  const getTrendColor = () => {
    switch (trend.direction) {
      case 'up':
        return 'text-green-500';
      case 'down':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  const getTrendBackground = () => {
    switch (trend.direction) {
      case 'up':
        return 'bg-green-50 border-green-200';
      case 'down':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  if (loading && !currentSnapshot) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-orange-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-300 text-lg">Fetching Bitcoin network data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Activity className="w-10 h-10 text-orange-500 mr-3" />
            <h1 className="text-4xl font-bold text-white">Bitcoin Tor Node Monitor</h1>
          </div>
          <p className="text-gray-400 text-lg">Real-time tracking of Tor (.onion) nodes on the Bitcoin network</p>
          <p className="text-gray-500 text-sm mt-2">Data source: Bitnodes API v1.0 • Updates every 10 minutes</p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-900 border border-red-700 text-red-200 px-6 py-4 rounded-lg mb-6">
            <p className="font-semibold">Error</p>
            <p>{error}</p>
            <p className="text-sm mt-2">Try refreshing manually or check your internet connection.</p>
          </div>
        )}

        {/* Main Metrics Grid */}
        {currentSnapshot && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {/* Total Nodes */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <div className="flex items-center mb-3">
                <Globe className="w-5 h-5 text-blue-400 mr-2" />
                <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wide">Total Bitcoin Nodes</h3>
              </div>
              <p className="text-4xl font-bold text-white">{currentSnapshot.totalNodes.toLocaleString()}</p>
            </div>

            {/* Tor Nodes */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <div className="flex items-center mb-3">
                <Server className="w-5 h-5 text-purple-400 mr-2" />
                <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wide">Tor Nodes (.onion)</h3>
              </div>
              <p className="text-4xl font-bold text-white">{currentSnapshot.torNodes.toLocaleString()}</p>
            </div>

            {/* Tor Percentage */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <div className="flex items-center mb-3">
                <Activity className="w-5 h-5 text-orange-400 mr-2" />
                <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wide">Tor Percentage</h3>
              </div>
              <p className="text-4xl font-bold text-orange-500">{formatPercentage(currentSnapshot.torPercentage)}%</p>
            </div>
          </div>
        )}

        {/* Trend Analysis */}
        {currentSnapshot && (
          <div className={`rounded-lg p-8 border-2 ${getTrendBackground()} mb-6`}>
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Trend Analysis</h2>
                
                {trend.hasComparison ? (
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <span className="text-gray-700 font-medium w-48">Current Tor %:</span>
                      <span className="text-xl font-bold text-gray-900">{formatPercentage(currentSnapshot.torPercentage)}%</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-700 font-medium w-48">Previous Tor %:</span>
                      <span className="text-xl font-bold text-gray-900">{formatPercentage(previousSnapshot.torPercentage)}%</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-gray-700 font-medium w-48">Change (Δ):</span>
                      <span className={`text-2xl font-bold ${getTrendColor()}`}>
                        {trend.delta > 0 ? '+' : ''}{formatPercentage(trend.delta)}%
                      </span>
                    </div>
                    <div className="flex items-center mt-4">
                      <span className="text-gray-700 font-medium w-48">Status:</span>
                      <span className={`text-xl font-bold ${getTrendColor()}`}>
                        {trend.direction === 'up' && 'INCREASING ↑'}
                        {trend.direction === 'down' && 'DECREASING ↓'}
                        {trend.direction === 'none' && 'NO CHANGE →'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-700">
                    <p className="text-lg">No previous snapshot available for comparison.</p>
                    <p className="text-sm mt-2">Trend analysis will be available after the next update.</p>
                  </div>
                )}
              </div>
              
              <div className="ml-8">
                {getTrendIcon()}
              </div>
            </div>
          </div>
        )}

        {/* Timestamps */}
        {currentSnapshot && (
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-6">
            <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wide mb-4">Snapshot Timestamps</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Current Snapshot:</span>
                <span className="text-white font-mono">{formatTimestamp(currentSnapshot.timestamp)}</span>
              </div>
              {previousSnapshot && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Previous Snapshot:</span>
                  <span className="text-white font-mono">{formatTimestamp(previousSnapshot.timestamp)}</span>
                </div>
              )}
              {lastUpdate && (
                <div className="flex justify-between border-t border-slate-700 pt-2 mt-2">
                  <span className="text-gray-400">Last Fetched:</span>
                  <span className="text-white font-mono">{lastUpdate.toLocaleTimeString()}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex justify-center space-x-4">
          <button
            onClick={fetchLatestSnapshot}
            disabled={loading}
            className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium flex items-center transition-colors"
          >
            <RefreshCw className={`w-5 h-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh Now'}
          </button>
          
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`${autoRefresh ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'} text-white px-6 py-3 rounded-lg font-medium transition-colors`}
          >
            Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Technical Details */}
        
      </div>
    </div>
  );
};

export default BitcoinTorMonitor;