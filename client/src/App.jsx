
import { useState, useEffect } from 'react'

import {
  Home, ChartNoAxesCombined, Wallet, ArrowLeftRight,
  Search, Bell, Settings, Plus, ArrowUpRight,
  ArrowDownRight, Eye, EyeOff, Menu
} from 'lucide-react'

import {
  AreaChart, Area, XAxis, Tooltip, ResponsiveContainer
} from 'recharts'

import Auth from './Auth'
import { supabase } from './supabase'

import './App.css'

// ========================================
// CRYPTOCURRENCY DISPLAY INFORMATION
// ========================================

const coinStyles = {
  BTC: { color: '#F7931A', icon: '₿' },
  ETH: { color: '#627EEA', icon: '◆' },
  SOL: { color: '#9945FF', icon: '◎' },
  BNB: { color: '#F3BA2F', icon: '◆' },
  XRP: { color: '#23292F', icon: 'X' }
}

const chartData = [
  { day: 'Mon', value: 3200 },
  { day: 'Tue', value: 3500 },
  { day: 'Wed', value: 3300 },
  { day: 'Thu', value: 3900 },
  { day: 'Fri', value: 3700 },
  { day: 'Sat', value: 4300 },
  { day: 'Sun', value: 4650 },
]

const API_URL = 'https://coinbase-clone-backend-sog0.onrender.com/api';

// ========================================
// MAIN APP
// ========================================

function App() {

  // ========================================
  // AUTHENTICATION STATE
  // ========================================

  const [session, setSession] = useState(undefined)

  // ========================================
  // DASHBOARD STATE
  // ========================================

  const [activeTab, setActiveTab] = useState('Overview')
  const [showBalance, setShowBalance] = useState(true)

  const [coins, setCoins] = useState([])
  const [wallet, setWallet] = useState(null)
  const [holdings, setHoldings] = useState([])
  const [transactions, setTransactions] = useState([])

  const [loading, setLoading] = useState(true)
  const [portfolioLoading, setPortfolioLoading] = useState(true)
  const [trading, setTrading] = useState(false)

  const [apiError, setApiError] = useState('')
  const [message, setMessage] = useState('')

  const [trade, setTrade] = useState(null)
  const [amount, setAmount] = useState('')

  // ========================================
  // CHECK SUPABASE LOGIN SESSION
  // ========================================

  useEffect(() => {

    let mounted = true

    async function checkSession() {

      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        console.error('Session error:', error.message)
        setSession(null)
        return
      }

      setSession(data.session)
    }

    checkSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }

  }, [])

  // ========================================
  // LOAD CRYPTOCURRENCIES
  // ========================================

  async function fetchCryptocurrencies() {

    try {

      setLoading(true)
      setApiError('')

      const response = await fetch(
        `${API_URL}/cryptocurrencies`
      )

      if (!response.ok) {
        throw new Error('Unable to connect to cryptocurrency API.')
      }

      const result = await response.json()

      if (
        result.status !== 'success' ||
        !Array.isArray(result.cryptocurrencies)
      ) {
        throw new Error(result.message || 'Invalid API response.')
      }

      const formattedCoins = result.cryptocurrencies.map(coin => {

        const changeValue = Number(coin.change_24h)

        const style = coinStyles[coin.symbol] || {
          color: '#1652f0',
          icon: coin.symbol?.charAt(0) || '?'
        }

        return {
          ...coin,
          price: Number(coin.price),
          change: `${changeValue >= 0 ? '+' : ''}${changeValue.toFixed(2)}%`,
          positive: changeValue >= 0,
          color: style.color,
          icon: style.icon
        }

      })

      setCoins(formattedCoins)

    } catch (error) {

      console.error('Cryptocurrency API error:', error)
      setApiError(error.message)

    } finally {

      setLoading(false)

    }
  }

  // ========================================
  // LOAD WALLET, HOLDINGS AND TRANSACTIONS
  // ========================================

  async function loadPortfolio() {

    try {

      setPortfolioLoading(true)

      const [
        walletResponse,
        holdingsResponse,
        transactionsResponse
      ] = await Promise.all([

        fetch(`${API_URL}/wallet`),
        fetch(`${API_URL}/holdings`),
        fetch(`${API_URL}/transactions`)

      ])

      if (
        !walletResponse.ok ||
        !holdingsResponse.ok ||
        !transactionsResponse.ok
      ) {
        throw new Error('Unable to load portfolio data.')
      }

      const walletData = await walletResponse.json()
      const holdingsData = await holdingsResponse.json()
      const transactionsData = await transactionsResponse.json()

      setWallet(walletData.wallet)
      setHoldings(holdingsData.holdings || [])
      setTransactions(transactionsData.transactions || [])

    } catch (error) {

      console.error('Portfolio loading error:', error)
      setMessage(error.message)

    } finally {

      setPortfolioLoading(false)

    }
  }

  // ========================================
  // LOAD DATA AFTER LOGIN
  // ========================================

  useEffect(() => {

    if (!session) return

    fetchCryptocurrencies()
    loadPortfolio()

  }, [session])

  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {

    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
      return
    }

    setActiveTab('Overview')
    setTrade(null)
    setAmount('')
    setMessage('')

  }

  // ========================================
  // NAVIGATION
  // ========================================

  const navItems = [
    { name: 'Overview', icon: Home },
    { name: 'Markets', icon: ChartNoAxesCombined },
    { name: 'My Assets', icon: Wallet },
    { name: 'Transactions', icon: ArrowLeftRight },
  ]

  // ========================================
  // OPEN BUY / SELL MODAL
  // ========================================

  function openTrade(coin, type) {

    if (!coin) return

    setTrade({ coin, type })
    setAmount('')
    setMessage('')

  }

  // ========================================
  // COMPLETE BUY / SELL TRADE
  // ========================================

  async function completeTrade() {

    const usdAmount = Number(amount)

    if (!usdAmount || usdAmount <= 0) {
      setMessage('Please enter a valid amount.')
      return
    }

    if (!trade || !trade.coin || !trade.coin.price) {
      setMessage('Please select a valid cryptocurrency.')
      return
    }

    const quantity = usdAmount / trade.coin.price

    try {

      setTrading(true)
      setMessage('')

      const response = await fetch(`${API_URL}/trade`, {

        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          symbol: trade.coin.symbol,
          type: trade.type.toLowerCase(),
          quantity: quantity
        })

      })

      const result = await response.json()

      if (!response.ok || result.status !== 'success') {
        throw new Error(
          result.message || 'Unable to complete trade.'
        )
      }

      await loadPortfolio()

      const completedTotal = Number(
        result.trade?.total ?? usdAmount
      )

      setMessage(
        `${trade.type} successful! ${quantity.toFixed(8)} ${trade.coin.symbol} for $${completedTotal.toFixed(2)}.`
      )

      setTrade(null)
      setAmount('')

    } catch (error) {

      console.error('Trade error:', error)
      setMessage(error.message)

    } finally {

      setTrading(false)

    }
  }

  // ========================================
  // FORMAT CURRENCY
  // ========================================

  function formatMoney(value) {

    return Number(value || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  }

  // ========================================
  // CALCULATE HOLDINGS VALUE
  // ========================================

  const holdingsValue = holdings.reduce((total, item) => {

    const coin = coins.find(c => c.symbol === item.symbol)

    const currentPrice = coin?.price || 0
    const quantity = Number(item.quantity || 0)

    return total + (currentPrice * quantity)

  }, 0)

  // ========================================
  // AUTHENTICATION SCREEN
  // ========================================

  if (session === undefined) {

    return (
      <div className="panel">
        Checking login...
      </div>
    )

  }

  if (!session) {
    return <Auth />
  }

  // ========================================
  // MAIN DASHBOARD UI
  // ========================================

  return (

    <div className="app-shell">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-icon">C</div>

          <span>coinbase</span>

        </div>

        <div className="profile">

          <div className="avatar">U</div>

          <div>
            <strong>{session.user.email}</strong>
            <small>Logged-in account</small>
          </div>

        </div>

        <p className="nav-heading">MENU</p>

        <nav>

          {navItems.map(item => {

            const Icon = item.icon

            return (

              <button
                key={item.name}
                className={`nav-item ${
                  activeTab === item.name ? 'active' : ''
                }`}
                onClick={() => {
                  setActiveTab(item.name)
                  setMessage('')
                }}
              >

                <Icon size={19} />

                {item.name}

              </button>

            )

          })}

        </nav>

        <div className="sidebar-bottom">

          <button className="nav-item">
            <Settings size={19} />
            Settings
          </button>

          <button
            className="nav-item"
            onClick={handleLogout}
          >
            <ArrowLeftRight size={19} />
            Logout
          </button>

          <div className="demo-label">
            DEMO PROJECT · VIRTUAL TRADING
          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOP BAR */}

        <header className="topbar">

          <button className="mobile-menu" aria-label="Menu">
            <Menu />
          </button>

          <div className="breadcrumb">
            Home <span>/</span> {activeTab}
          </div>

          <div className="top-actions">

            <button className="icon-button" aria-label="Search">
              <Search />
            </button>

            <button className="icon-button" aria-label="Notifications">
              <Bell />
            </button>

            <div className="top-avatar">U</div>

            <button
              className="text-button"
              onClick={handleLogout}
            >
              Logout
            </button>

          </div>

        </header>

        {/* PAGE CONTENT */}

        <section className="page-content">

          {/* WELCOME */}

          <div className="welcome-row">

            <div>

              <p className="eyebrow">
                YOUR CRYPTO JOURNEY STARTS HERE
              </p>

              <h1>
                {activeTab === 'Overview' ? 'Overview' : activeTab}
              </h1>

              <p className="subtitle">
                Welcome back! Here's your portfolio summary.
              </p>

            </div>

            <button
              className="primary-button"
              disabled={coins.length === 0}
              onClick={() => openTrade(coins[0], 'Buy')}
            >
              <Plus size={18} />
              Buy crypto
            </button>

          </div>

          {/* SUCCESS / ERROR MESSAGE */}

          {message && (

            <div className="success-message">
              {message}
            </div>

          )}

          {/* LOADING */}

          {(loading || portfolioLoading) && (

            <div className="panel">
              Loading your cryptocurrency and portfolio data...
            </div>

          )}

          {/* API ERROR */}

          {apiError && (

            <div className="panel red-text">

              {apiError}

              <button
                className="text-button"
                onClick={fetchCryptocurrencies}
              >
                Retry
              </button>

            </div>

          )}

          {/* EMPTY CRYPTOCURRENCY DATABASE */}

          {!loading && !apiError && coins.length === 0 && (

            <div className="panel">
              No cryptocurrency records found in the database.
            </div>

          )}

          {/* ================================== */}
          {/* OVERVIEW */}
          {/* ================================== */}

          {!loading && !apiError && activeTab === 'Overview' && (

            <>

              {/* SUMMARY CARDS */}

              <div className="summary-grid">

                {/* WALLET BALANCE */}

                <div className="balance-card">

                  <div className="card-top">

                    <span>Available wallet balance</span>

                    <button
                      className="visibility-button"
                      onClick={() => setShowBalance(!showBalance)}
                    >
                      {showBalance
                        ? <Eye size={18} />
                        : <EyeOff size={18} />
                      }
                    </button>

                  </div>

                  <h2>
                    {showBalance
                      ? `$${formatMoney(wallet?.balance)}`
                      : '••••••••'
                    }
                  </h2>

                  <div className="growth">
                    Virtual demo funds
                  </div>

                  <div className="balance-actions">

                    <button
                      onClick={() => openTrade(coins[0], 'Buy')}
                      disabled={coins.length === 0}
                    >
                      Buy
                    </button>

                    <button
                      onClick={() => openTrade(coins[0], 'Sell')}
                      disabled={coins.length === 0}
                    >
                      Sell
                    </button>

                  </div>

                </div>

                {/* HOLDINGS VALUE */}

                <div className="stat-card">

                  <span>Current asset value</span>

                  <h2 className="green-text">
                    ${formatMoney(holdingsValue)}
                  </h2>

                  <p className="muted">
                    Based on current market prices
                  </p>

                </div>

                {/* ASSETS OWNED */}

                <div className="stat-card">

                  <span>Assets owned</span>

                  <h2>{holdings.length}</h2>

                  <p className="muted">
                    Different cryptocurrencies
                  </p>

                </div>

              </div>

              {/* CHART AND QUICK ACTIONS */}

              <div className="content-grid">

                {/* PORTFOLIO CHART */}

                <section className="panel portfolio-panel">

                  <div className="panel-heading">

                    <div>

                      <h3>Portfolio performance</h3>

                      <p className="muted">
                        Illustrative weekly chart
                      </p>

                    </div>

                    <select
                      aria-label="Chart period"
                      className="period-select"
                    >
                      <option>1W</option>
                      <option>1M</option>
                      <option>1Y</option>
                    </select>

                  </div>

                  <h2 className="chart-value">
                    ${formatMoney(
                      Number(wallet?.balance || 0) + holdingsValue
                    )}
                  </h2>

                  <p className="muted small-change">
                    Wallet cash + current asset value
                  </p>

                  <div className="chart-wrap">

                    <ResponsiveContainer width="100%" height="100%">

                      <AreaChart data={chartData}>

                        <defs>

                          <linearGradient
                            id="chartFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >

                            <stop
                              offset="0%"
                              stopColor="#1652f0"
                              stopOpacity={0.2}
                            />

                            <stop
                              offset="100%"
                              stopColor="#1652f0"
                              stopOpacity={0}
                            />

                          </linearGradient>

                        </defs>

                        <XAxis
                          dataKey="day"
                          axisLine={false}
                          tickLine={false}
                        />

                        <Tooltip
                          formatter={value => [
                            `$${value}`,
                            'Illustrative value'
                          ]}
                        />

                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="#1652f0"
                          strokeWidth={3}
                          fill="url(#chartFill)"
                        />

                      </AreaChart>

                    </ResponsiveContainer>

                  </div>

                </section>

                {/* QUICK ACTIONS */}

                <section className="panel quick-panel">

                  <h3>Quick actions</h3>

                  <p className="muted">
                    Manage your virtual crypto
                  </p>

                  <button
                    className="quick-action"
                    onClick={() => openTrade(coins[0], 'Buy')}
                    disabled={coins.length === 0}
                  >

                    <span className="quick-icon buy-icon">
                      <Plus />
                    </span>

                    <span>
                      <strong>Buy crypto</strong>
                      <small>Purchase virtual crypto</small>
                    </span>

                    <ArrowUpRight className="action-arrow" />

                  </button>

                  <button
                    className="quick-action"
                    onClick={() => openTrade(coins[0], 'Sell')}
                    disabled={coins.length === 0}
                  >

                    <span className="quick-icon sell-icon">
                      <ArrowDownRight />
                    </span>

                    <span>
                      <strong>Sell crypto</strong>
                      <small>Sell virtual crypto</small>
                    </span>

                    <ArrowUpRight className="action-arrow" />

                  </button>

                  <button
                    className="quick-action"
                    onClick={() => setActiveTab('My Assets')}
                  >

                    <span className="quick-icon wallet-icon">
                      <Wallet />
                    </span>

                    <span>
                      <strong>My assets</strong>
                      <small>View your holdings</small>
                    </span>

                    <ArrowUpRight className="action-arrow" />

                  </button>

                </section>

              </div>

            </>

          )}

          {/* ================================== */}
          {/* CRYPTO MARKET */}
          {/* ================================== */}

          {!loading &&
            !apiError &&
            (activeTab === 'Markets' || activeTab === 'Overview') && (

              <section className="panel market-panel">

                <div className="panel-heading">

                  <div>

                    <h3>Crypto market</h3>

                    <p className="muted">
                      Explore popular cryptocurrencies
                    </p>

                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActiveTab('Markets')}
                  >
                    View all <ArrowUpRight size={16} />
                  </button>

                </div>

                <div className="table-scroll">

                  <table>

                    <thead>

                      <tr>
                        <th>Asset</th>
                        <th>Price</th>
                        <th>24h change</th>
                        <th className="trade-heading">Action</th>
                      </tr>

                    </thead>

                    <tbody>

                      {coins.map(coin => (

                        <tr key={coin.symbol}>

                          <td>

                            <div className="coin-cell">

                              <span
                                className="coin-icon"
                                style={{ background: coin.color }}
                              >
                                {coin.icon}
                              </span>

                              <span>
                                <strong>{coin.name}</strong>
                                <small>{coin.symbol}</small>
                              </span>

                            </div>

                          </td>

                          <td>
                            ${coin.price.toLocaleString('en-US', {
                              maximumFractionDigits: 2
                            })}
                          </td>

                          <td className={
                            coin.positive ? 'green-text' : 'red-text'
                          }>

                            {coin.positive
                              ? <ArrowUpRight size={15} />
                              : <ArrowDownRight size={15} />
                            }

                            {coin.change}

                          </td>

                          <td className="trade-buttons">

                            <button
                              onClick={() => openTrade(coin, 'Buy')}
                            >
                              Buy
                            </button>

                            <button
                              onClick={() => openTrade(coin, 'Sell')}
                            >
                              Sell
                            </button>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

                <p className="disclaimer">
                  Demonstration prices from your Supabase database.
                  This project does not execute real cryptocurrency trades.
                </p>

              </section>

            )}

          {/* ================================== */}
          {/* MY ASSETS */}
          {/* ================================== */}

          {!loading && !apiError && activeTab === 'My Assets' && (

            <section className="panel">

              <div className="panel-heading">

                <div>

                  <h3>My Assets</h3>

                  <p className="muted">
                    Your purchased cryptocurrencies
                  </p>

                </div>

                <strong>
                  {portfolioLoading
                    ? 'Loading...'
                    : `${holdings.length} assets`
                  }
                </strong>

              </div>

              {holdings.length === 0 ? (

                <p className="muted">
                  You don't own any cryptocurrency yet.
                  Go to Markets and buy your first crypto!
                </p>

              ) : (

                <div className="table-scroll">

                  <table>

                    <thead>

                      <tr>
                        <th>Asset</th>
                        <th>Quantity</th>
                        <th>Average buy price</th>
                        <th>Current price</th>
                        <th>Current value</th>
                        <th>Action</th>
                      </tr>

                    </thead>

                    <tbody>

                      {holdings.map(item => {

                        const coin = coins.find(
                          c => c.symbol === item.symbol
                        )

                        const currentPrice = coin?.price || 0
                        const quantity = Number(item.quantity)

                        return (

                          <tr key={item.symbol}>

                            <td>
                              <strong>{item.name}</strong>
                              <small>{item.symbol}</small>
                            </td>

                            <td>
                              {quantity.toFixed(8)}
                            </td>

                            <td>
                              ${Number(
                                item.average_buy_price
                              ).toFixed(2)}
                            </td>

                            <td>
                              ${currentPrice.toLocaleString('en-US')}
                            </td>

                            <td>
                              ${formatMoney(quantity * currentPrice)}
                            </td>

                            <td>

                              <button
                                onClick={() => {
                                  if (coin) {
                                    openTrade(coin, 'Sell')
                                  }
                                }}
                                disabled={!coin}
                              >
                                Sell
                              </button>

                            </td>

                          </tr>

                        )

                      })}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

          )}

          {/* ================================== */}
          {/* TRANSACTION HISTORY */}
          {/* ================================== */}

          {!loading && !apiError && activeTab === 'Transactions' && (

            <section className="panel">

              <div className="panel-heading">

                <div>

                  <h3>Transaction History</h3>

                  <p className="muted">
                    Your completed virtual trades
                  </p>

                </div>

                <strong>
                  {transactions.length} transactions
                </strong>

              </div>

              {transactions.length === 0 ? (

                <p className="muted">
                  No transactions yet.
                  Your Buy and Sell orders will appear here.
                </p>

              ) : (

                <div className="table-scroll">

                  <table>

                    <thead>

                      <tr>
                        <th>Asset</th>
                        <th>Type</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Total</th>
                        <th>Date</th>
                      </tr>

                    </thead>

                    <tbody>

                      {transactions.map(item => (

                        <tr key={item.id}>

                          <td>
                            <strong>{item.name}</strong>
                            <small>{item.symbol}</small>
                          </td>

                          <td className={
                            item.type === 'buy'
                              ? 'green-text'
                              : 'red-text'
                          }>
                            {item.type.toUpperCase()}
                          </td>

                          <td>
                            {Number(item.quantity).toFixed(8)}
                          </td>

                          <td>
                            ${Number(item.price).toLocaleString('en-US')}
                          </td>

                          <td>
                            ${formatMoney(item.total)}
                          </td>

                          <td>
                            {new Date(
                              item.created_at
                            ).toLocaleString()}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

          )}

        </section>

        {/* FOOTER */}

        <footer>
          Coinbase Clone · Educational project · Virtual trading only
        </footer>

      </main>

      {/* ================================== */}
      {/* BUY / SELL MODAL */}
      {/* ================================== */}

      {trade && (

        <div
          className="modal-backdrop"
          onClick={() => {
            if (!trading) setTrade(null)
          }}
        >

          <div
            className="trade-modal"
            onClick={event => event.stopPropagation()}
          >

            <button
              className="modal-close"
              onClick={() => {
                if (!trading) setTrade(null)
              }}
            >
              ×
            </button>

            <p className="eyebrow">
              VIRTUAL TRADING
            </p>

            <h2>
              {trade.type} {trade.coin.name}
            </h2>

            <p className="muted">
              Enter an amount in USD for this demonstration.
            </p>

            <label htmlFor="trade-amount">
              Amount (USD)
            </label>

            <input
              id="trade-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={event => setAmount(event.target.value)}
              disabled={trading}
            />

            <p className="muted">
              Price: ${trade.coin.price.toLocaleString('en-US')}
            </p>

            {amount && Number(amount) > 0 && (

              <p className="muted">
                Estimated quantity: {
                  (Number(amount) / trade.coin.price).toFixed(8)
                } {trade.coin.symbol}
              </p>

            )}

            {message && (

              <p className="red-text">
                {message}
              </p>

            )}

            <button
              className="primary-button modal-submit"
              onClick={completeTrade}
              disabled={trading}
            >
              {trading
                ? 'Processing...'
                : `Confirm ${trade.type}`
              }
            </button>

            <p className="disclaimer">
              This is virtual trading only. No real money is used.
            </p>

          </div>

        </div>

      )}

    </div>

  )

}

export default App
