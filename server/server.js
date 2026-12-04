
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const supabase = require('./supabase');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

// HOME API
app.get('/', (req, res) => {
    res.json({
        message: 'Coinbase Clone Backend is running successfully!'
    });
});

// HEALTH API
app.get('/api/health', (req, res) => {
    res.json({
        status: 'success',
        message: 'Backend API is working!',
        project: 'Coinbase Clone'
    });
});

// GET CRYPTOCURRENCIES
app.get('/api/cryptocurrencies', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('cryptocurrencies')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        res.json({
            status: 'success',
            count: data.length,
            cryptocurrencies: data
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// GET DEMO WALLET
app.get('/api/wallet', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('demo_wallet')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) throw error;

        res.json({
            status: 'success',
            wallet: data
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// GET CRYPTO HOLDINGS
app.get('/api/holdings', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('demo_holdings')
            .select('*')
            .order('updated_at', { ascending: false });

        if (error) throw error;

        res.json({
            status: 'success',
            holdings: data
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// GET TRANSACTION HISTORY
app.get('/api/transactions', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('demo_transactions')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);

        if (error) throw error;

        res.json({
            status: 'success',
            transactions: data
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// BUY / SELL CRYPTO
app.post('/api/trade', async (req, res) => {
    try {
        const { symbol, type, quantity } = req.body;

        if (
            typeof symbol !== 'string' ||
            !['buy', 'sell'].includes(type) ||
            quantity === undefined ||
            quantity === null ||
            !Number.isFinite(Number(quantity)) ||
            Number(quantity) <= 0 ||
            Number(quantity) > 1000000000
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide a valid symbol, trade type and quantity.'
            });
        }

        const { data, error } = await supabase.rpc(
            'execute_demo_trade',
            {
                p_symbol: symbol.trim().toUpperCase(),
                p_type: type,
                p_quantity: Number(quantity)
            }
        );

        if (error) {
            return res.status(400).json({
                status: 'error',
                message: error.message
            });
        }

        res.json({
            status: 'success',
            message: `${type.toUpperCase()} order completed successfully!`,
            trade: data
        });

    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log('===================================');
    console.log(' COINBASE CLONE BACKEND STARTED');
    console.log('===================================');
    console.log(` Server: http://localhost:${PORT}`);
    console.log(` Health: http://localhost:${PORT}/api/health`);
    console.log(` Crypto: http://localhost:${PORT}/api/cryptocurrencies`);
    console.log(` Wallet: http://localhost:${PORT}/api/wallet`);
    console.log(` Holdings: http://localhost:${PORT}/api/holdings`);
    console.log(` Transactions: http://localhost:${PORT}/api/transactions`);
    console.log('===================================');
});
