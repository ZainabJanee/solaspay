import React, { useState } from 'react';
// Trigger GitHub Actions build for Pages
import { 
  LayoutDashboard, 
  UserPlus, 
  CreditCard, 
  RotateCcw, 
  ArrowRightLeft, 
  Users, 
  Coins, 
  Percent, 
  AlertCircle, 
  CheckCircle,
  Activity,
  Terminal as TerminalIcon
} from 'lucide-react';

// Define TS Interfaces
interface Merchant {
  id: string;
  address: string;
}

interface Payment {
  payment_id: string;
  merchant_id: string;
  amount: number; // in USDC
  token: string;
  refunded_amount: number;
  status: 'Confirmed' | 'Refunded';
}

interface Refund {
  id: string;
  payment_id: string;
  amount: number;
  reason: string;
  requester: string;
  status: 'Pending' | 'Completed' | 'Rejected' | 'Cancelled';
}

interface LogEntry {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'event';
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'register' | 'checkout' | 'refunds'>('dashboard');

  // Core Data States
  const [merchants, setMerchants] = useState<Merchant[]>([
    { id: 'merchant_1', address: 'GDURHG7EDZDX67CFAEDZDX67CFAEDZDX67CFAEDZDX67CFAEDZDX67CF' },
    { id: 'merchant_2', address: 'GBH44OIJ67I654P36QXN7SRZWDN275RE754W6M3M4W3S2M2W6S2W6S2W' }
  ]);

  const [payments, setPayments] = useState<Payment[]>([
    {
      payment_id: 'pay_001',
      merchant_id: 'merchant_1',
      amount: 1500.00,
      token: 'CCW677VKUH6DTY6KEYJGTT4C4JXMHI22FEJH6OCBEVK22FEJH6OCBEVK',
      refunded_amount: 0.00,
      status: 'Confirmed'
    },
    {
      payment_id: 'pay_002',
      merchant_id: 'merchant_2',
      amount: 3200.00,
      token: 'CCW677VKUH6DTY6KEYJGTT4C4JXMHI22FEJH6OCBEVK22FEJH6OCBEVK',
      refunded_amount: 3200.00,
      status: 'Refunded'
    }
  ]);

  const [refunds, setRefunds] = useState<Refund[]>([
    {
      id: 'ref_001',
      payment_id: 'pay_002',
      amount: 3200.00,
      reason: 'Defective item returned by customer',
      requester: 'GBH44OIJ67I654P36QXN7SRZWDN275RE754W6M3M4W3S2M2W6S2W6S2W',
      status: 'Completed'
    }
  ]);

  // Terminal & Feedback logs
  const [logs, setLogs] = useState<LogEntry[]>([
    { timestamp: '09:12:04', message: 'SolasPay Gateway Portal active.', type: 'info' },
    { timestamp: '09:12:05', message: 'Contract initialized at address: CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4', type: 'success' }
  ]);

  // Form input states
  const [newMerchantId, setNewMerchantId] = useState('');
  const [newMerchantAddr, setNewMerchantAddr] = useState('');
  
  const [checkoutMerchant, setCheckoutMerchant] = useState('merchant_1');
  const [checkoutAmount, setCheckoutAmount] = useState('250.00');
  const [checkoutPayId, setCheckoutPayId] = useState('pay_003');

  const [refundPayId, setRefundPayId] = useState('pay_001');
  const [refundAmount, setRefundAmount] = useState('300.00');
  const [refundReason, setRefundReason] = useState('Size did not fit');
  const [refundReqAddr, setRefundReqAddr] = useState('GDURHG7EDZDX67CFAEDZDX67CFAEDZDX67CFAEDZDX67CF');

  // Simulation Status States
  const [isSimulating, setIsSimulating] = useState(false);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Helper to add logs
  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'event' = 'info') => {
    const time = new Date().toTimeString().split(' ')[0];
    setLogs(prev => [{ timestamp: time, message, type }, ...prev]);
  };

  const showNotification = (text: string, type: 'success' | 'error') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Actions
  const handleRegisterMerchant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMerchantId || !newMerchantAddr) return;

    if (merchants.some(m => m.id === newMerchantId)) {
      showNotification('Merchant ID already exists.', 'error');
      addLog(`Error: Merchant ${newMerchantId} registration failed: Already exists.`, 'error');
      return;
    }

    const newMerchant: Merchant = {
      id: newMerchantId,
      address: newMerchantAddr
    };

    setMerchants(prev => [...prev, newMerchant]);
    addLog(`Invoked: register_merchant(${newMerchantId}, ${newMerchantAddr.substring(0, 8)}...)`, 'info');
    addLog(`Tx Success: Merchant registered. Event emitted: MERCHANT_REGISTERED`, 'success');
    showNotification('Merchant registered successfully!', 'success');

    setNewMerchantId('');
    setNewMerchantAddr('');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPayId || !checkoutAmount || isSimulating) return;

    if (payments.some(p => p.payment_id === checkoutPayId)) {
      showNotification('Payment ID already exists.', 'error');
      addLog(`Error: create_payment failed: Payment ID ${checkoutPayId} already exists.`, 'error');
      return;
    }

    setIsSimulating(true);
    addLog(`Initiating checkout for ${checkoutAmount} USDC...`, 'info');

    // Simulate blockchain steps
    setTimeout(() => {
      addLog('Step 1: Connecting to SolasPay contract address...', 'info');
    }, 500);

    setTimeout(() => {
      addLog('Step 2: Checking customer token authorization balance...', 'info');
    }, 1200);

    setTimeout(() => {
      addLog('Step 3: Invoking contract method: create_payment(...)', 'info');
    }, 2000);

    setTimeout(() => {
      const amountNum = parseFloat(checkoutAmount);
      const newPayment: Payment = {
        payment_id: checkoutPayId,
        merchant_id: checkoutMerchant,
        amount: amountNum,
        token: 'CCW677VKUH6DTY6KEYJGTT4C4JXMHI22FEJH6OCBEVK22FEJH6OCBEVK',
        refunded_amount: 0.00,
        status: 'Confirmed'
      };

      setPayments(prev => [...prev, newPayment]);
      addLog(`Tx Success: Payment ${checkoutPayId} registered. Event emitted: PAYMENT/CREATED`, 'success');
      showNotification('Payment successfully completed (Escrowed)!', 'success');
      setIsSimulating(false);
      setCheckoutPayId('pay_' + Math.floor(Math.random() * 1000));
    }, 3000);
  };

  const handleCreateRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundPayId || !refundAmount) return;

    const payment = payments.find(p => p.payment_id === refundPayId);
    if (!payment) {
      showNotification('Payment not found.', 'error');
      return;
    }

    const refundVal = parseFloat(refundAmount);
    if (refundVal <= 0) {
      showNotification('Amount must be positive.', 'error');
      return;
    }

    // Verify limit constraint (Contract invariant: RefundExceedsPayment)
    const existingRefundsSum = refunds
      .filter(r => r.payment_id === refundPayId && r.status !== 'Rejected' && r.status !== 'Cancelled')
      .reduce((sum, r) => sum + r.amount, 0);

    if (existingRefundsSum + refundVal > payment.amount) {
      // Replicate the exact contract revert error
      addLog(`Revert: create_refund failed: RefundExceedsPayment (Error #16)`, 'error');
      showNotification('Error #16: RefundExceedsPayment - Limit Exceeded.', 'error');
      return;
    }

    const newRefund: Refund = {
      id: 'ref_' + Math.floor(Math.random() * 1000),
      payment_id: refundPayId,
      amount: refundVal,
      reason: refundReason,
      requester: refundReqAddr,
      status: 'Pending'
    };

    setRefunds(prev => [...prev, newRefund]);
    addLog(`Refund request ${newRefund.id} created as Pending. Event emitted: REFUND/CREATED`, 'event');
    showNotification('Refund request created successfully.', 'success');
  };

  const handleProcessRefund = (refundId: string) => {
    const refund = refunds.find(r => r.id === refundId);
    if (!refund || refund.status !== 'Pending') return;

    const payment = payments.find(p => p.payment_id === refund.payment_id);
    if (!payment) return;

    // Execute split logic: 99% payout, 1% operator fee
    const fee = parseFloat((refund.amount * 0.01).toFixed(4));
    const payout = parseFloat((refund.amount * 0.99).toFixed(4));

    // Update statuses
    setRefunds(prev => prev.map(r => r.id === refundId ? { ...r, status: 'Completed' } : r));
    setPayments(prev => prev.map(p => {
      if (p.payment_id === refund.payment_id) {
        const newRefundedSum = p.refunded_amount + refund.amount;
        return {
          ...p,
          refunded_amount: newRefundedSum,
          status: newRefundedSum >= p.amount ? 'Refunded' : 'Confirmed'
        };
      }
      return p;
    }));

    addLog(`Invoked: process_refund(${refundId})`, 'info');
    addLog(`Split Log: Payout ${payout} USDC to merchant, collected ${fee} USDC Operator Fee (1%)`, 'success');
    addLog(`Tx Success: Refund ${refundId} marked Completed. Event emitted: REFUND/COMPLETED`, 'event');
    showNotification('Refund processed successfully!', 'success');
  };

  const handleRejectRefund = (refundId: string) => {
    setRefunds(prev => prev.map(r => r.id === refundId ? { ...r, status: 'Rejected' } : r));
    addLog(`Invoked: reject_refund(${refundId})`, 'info');
    addLog(`Tx Success: Refund ${refundId} marked Rejected. Event emitted: REFUND/REJECTED`, 'event');
    showNotification('Refund request rejected by Operator.', 'success');
  };

  // Dashboard Stats Calculations
  const totalVolume = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalRefunded = payments.reduce((sum, p) => sum + p.refunded_amount, 0);
  const collectedFees = refunds
    .filter(r => r.status === 'Completed')
    .reduce((sum, r) => sum + (r.amount * 0.01), 0);

  return (
    <div className="app-container">
      {/* Top Banner Notifications */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 100,
          background: notification.type === 'success' ? 'var(--success)' : 'var(--error)',
          padding: '1rem 1.5rem',
          borderRadius: '8px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: 'white',
          fontWeight: '600',
          transition: 'all 0.3s ease'
        }}>
          {notification.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {notification.text}
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="logo-container">
          <div className="logo-icon">S</div>
          <span className="logo-text">SolasPay</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }}></span>
            <span>Soroban-Testnet Connected</span>
          </div>
        </div>
      </header>

      {/* Grid Layout */}
      <main className="main-content">
        {/* Sidebar */}
        <aside className="sidebar">
          <div 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'register' ? 'active' : ''}`}
            onClick={() => setActiveTab('register')}
          >
            <UserPlus size={18} />
            <span>Merchant Onboard</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'checkout' ? 'active' : ''}`}
            onClick={() => setActiveTab('checkout')}
          >
            <CreditCard size={18} />
            <span>Checkout Simulator</span>
          </div>
          <div 
            className={`nav-item ${activeTab === 'refunds' ? 'active' : ''}`}
            onClick={() => setActiveTab('refunds')}
          >
            <RotateCcw size={18} />
            <span>Refunds Center</span>
          </div>

          <div style={{ marginTop: 'auto', padding: '1rem 0' }}>
            <div className="glass-panel" style={{ padding: '1rem', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontWeight: '600' }}>
                <Activity size={14} className="pulse-glow" style={{ color: 'var(--accent-cyan)' }} />
                <span>On-chain Escrow Node</span>
              </div>
              <p style={{ color: 'var(--text-muted)' }}>USDC: CAS3J...XYZ</p>
              <p style={{ color: 'var(--text-muted)' }}>SolasPay: CAAAA...SC4</p>
            </div>
          </div>
        </aside>

        {/* Workspace Tab View */}
        <section className="dashboard-grid">
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <>
              {/* Stat Cards */}
              <div className="stats-grid">
                <div className="glass-panel stat-card">
                  <div className="stat-info">
                    <h4>Total Checkout Volume</h4>
                    <p>{totalVolume.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDC</p>
                  </div>
                  <div className="stat-icon" style={{ color: 'var(--accent-cyan)' }}>
                    <Coins size={24} />
                  </div>
                </div>

                <div className="glass-panel stat-card">
                  <div className="stat-info">
                    <h4>Total Refunded Payouts</h4>
                    <p>{totalRefunded.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDC</p>
                  </div>
                  <div className="stat-icon" style={{ color: 'var(--accent-purple)' }}>
                    <ArrowRightLeft size={24} />
                  </div>
                </div>

                <div className="glass-panel stat-card">
                  <div className="stat-info">
                    <h4>Operator Fees Earned</h4>
                    <p>{collectedFees.toLocaleString('en-US', { minimumFractionDigits: 2 })} USDC</p>
                  </div>
                  <div className="stat-icon" style={{ color: 'var(--success)' }}>
                    <Percent size={24} />
                  </div>
                </div>

                <div className="glass-panel stat-card">
                  <div className="stat-info">
                    <h4>Active Merchants</h4>
                    <p>{merchants.length}</p>
                  </div>
                  <div className="stat-icon" style={{ color: 'var(--accent-blue)' }}>
                    <Users size={24} />
                  </div>
                </div>
              </div>

              {/* Payments Ledger */}
              <div className="glass-panel">
                <h3 className="section-title">
                  <Activity size={18} style={{ color: 'var(--accent-cyan)' }} />
                  Escrow Payment Registry
                </h3>
                <div className="data-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Payment ID</th>
                        <th>Merchant ID</th>
                        <th>USDC Amount</th>
                        <th>Refunded Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map(p => (
                        <tr key={p.payment_id}>
                          <td style={{ fontWeight: '600', color: 'white' }}>{p.payment_id}</td>
                          <td>{p.merchant_id}</td>
                          <td>{p.amount.toFixed(2)} USDC</td>
                          <td>{p.refunded_amount.toFixed(2)} USDC</td>
                          <td>
                            <span className={`badge ${p.status === 'Confirmed' ? 'badge-success' : 'badge-pending'}`}>
                              {p.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: REGISTER MERCHANT */}
          {activeTab === 'register' && (
            <div className="simulator-layout">
              <div className="glass-panel">
                <h3 className="section-title">
                  <UserPlus size={18} style={{ color: 'var(--accent-cyan)' }} />
                  Register New Merchant
                </h3>
                <form onSubmit={handleRegisterMerchant}>
                  <div className="form-group">
                    <label>Merchant Custom ID</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. merchant_shop_abc" 
                      value={newMerchantId}
                      onChange={e => setNewMerchantId(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Stellar Public Address (payout target)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="GD..." 
                      value={newMerchantAddr}
                      onChange={e => setNewMerchantAddr(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Register on Soroban
                  </button>
                </form>
              </div>

              <div className="glass-panel">
                <h3 className="section-title">Registered Merchants List</h3>
                <div className="data-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Merchant ID</th>
                        <th>Public Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {merchants.map(m => (
                        <tr key={m.id}>
                          <td style={{ fontWeight: '600' }}>{m.id}</td>
                          <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                            {m.address.substring(0, 16)}...{m.address.substring(40)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CHECKOUT SIMULATOR */}
          {activeTab === 'checkout' && (
            <div className="simulator-layout">
              <div className="glass-panel">
                <h3 className="section-title">
                  <CreditCard size={18} style={{ color: 'var(--accent-cyan)' }} />
                  Customer Checkout Sandbox
                </h3>
                <form onSubmit={handleCheckout}>
                  <div className="form-group">
                    <label>Select Target Merchant</label>
                    <select 
                      className="form-input" 
                      value={checkoutMerchant}
                      onChange={e => setCheckoutMerchant(e.target.value)}
                    >
                      {merchants.map(m => (
                        <option key={m.id} value={m.id}>{m.id} ({m.address.substring(0, 8)}...)</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Payment Amount (USDC)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      className="form-input" 
                      value={checkoutAmount}
                      onChange={e => setCheckoutAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Custom Payment Reference ID</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={checkoutPayId}
                      onChange={e => setCheckoutPayId(e.target.value)}
                      required
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={isSimulating}
                  >
                    {isSimulating ? 'Processing on-chain...' : 'Simulate USDC Payment'}
                  </button>
                </form>
              </div>

              {/* LIVE SIMULATOR TERMINAL */}
              <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '320px' }}>
                <h3 className="section-title">
                  <TerminalIcon size={18} style={{ color: 'var(--accent-cyan)' }} />
                  Soroban Node Logs
                </h3>
                <div style={{
                  background: '#02040a',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                  padding: '1rem',
                  fontFamily: 'monospace',
                  fontSize: '0.8rem',
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column-reverse',
                  gap: '0.5rem'
                }}>
                  {logs.map((log, idx) => (
                    <div key={idx} style={{ 
                      color: log.type === 'error' ? 'var(--error)' : 
                             log.type === 'success' ? 'var(--success)' : 
                             log.type === 'event' ? 'var(--accent-purple)' : '#e2e8f0',
                      display: 'flex',
                      gap: '0.5rem'
                    }}>
                      <span style={{ color: 'var(--text-muted)' }}>[{log.timestamp}]</span>
                      <span>{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REFUNDS CENTER */}
          {activeTab === 'refunds' && (
            <div className="dashboard-grid">
              
              {/* Creator Form */}
              <div className="simulator-layout">
                <div className="glass-panel">
                  <h3 className="section-title">
                    <RotateCcw size={18} style={{ color: 'var(--accent-cyan)' }} />
                    Request Merchant Refund
                  </h3>
                  <form onSubmit={handleCreateRefund}>
                    <div className="form-group">
                      <label>Target Payment ID</label>
                      <select 
                        className="form-input" 
                        value={refundPayId}
                        onChange={e => setRefundPayId(e.target.value)}
                      >
                        {payments.filter(p => p.status === 'Confirmed').map(p => (
                          <option key={p.payment_id} value={p.payment_id}>{p.payment_id} ({p.amount} USDC)</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Refund Amount (USDC)</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        className="form-input" 
                        value={refundAmount}
                        onChange={e => setRefundAmount(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Reason for Return</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={refundReason}
                        onChange={e => setRefundReason(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Requester Address (payout target)</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={refundReqAddr}
                        onChange={e => setRefundReqAddr(e.target.value)}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary">
                      Submit Refund Request
                    </button>
                  </form>
                </div>

                <div className="glass-panel">
                  <h3 className="section-title">
                    <Percent size={18} style={{ color: 'var(--accent-cyan)' }} />
                    Operator Payout Rules
                  </h3>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6' }}>
                    <p style={{ marginBottom: '0.75rem' }}>SolasPay applies standard on-chain guardrails to ensure payment safety:</p>
                    <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <li>
                        <strong style={{ color: 'white' }}>1% Operator Payout Fee:</strong> Splits the requested refund amount on execution: 99% returns to the merchant, and 1% is routed directly to the operator.
                      </li>
                      <li>
                        <strong style={{ color: 'white' }}>Refund limits:</strong> Rejects immediately (reverting with <code style={{ color: 'var(--error)', background: 'rgba(0,0,0,0.3)', padding: '2px 4px', borderRadius: '4px' }}>Error #16 RefundExceedsPayment</code>) if the sum of all refunds exceeds the initial transaction amount.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Operator Process board */}
              <div className="glass-panel">
                <h3 className="section-title">
                  <Activity size={18} style={{ color: 'var(--accent-cyan)' }} />
                  Pending Operator Approvals
                </h3>
                <div className="data-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Refund ID</th>
                        <th>Payment ID</th>
                        <th>Amount</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {refunds.map(r => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: '600' }}>{r.id}</td>
                          <td>{r.payment_id}</td>
                          <td>{r.amount.toFixed(2)} USDC</td>
                          <td>{r.reason}</td>
                          <td>
                            <span className={`badge ${
                              r.status === 'Completed' ? 'badge-success' : 
                              r.status === 'Pending' ? 'badge-pending' : 'badge-error'
                            }`}>
                              {r.status}
                            </span>
                          </td>
                          <td>
                            {r.status === 'Pending' ? (
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button 
                                  onClick={() => handleProcessRefund(r.id)} 
                                  className="btn btn-primary"
                                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                                >
                                  Process (Split 99/1)
                                </button>
                                <button 
                                  onClick={() => handleRejectRefund(r.id)} 
                                  className="btn btn-secondary"
                                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderColor: 'var(--error)', color: 'var(--error)' }}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>No Actions</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </section>
      </main>
    </div>
  );
}
