
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

// Home route
app.get("/", (req, res) => {
    res.json({
        status: "success",
        message: "Coinbase Clone Backend is running!"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Backend API is working!",
        project: "Coinbase Clone"
    });
});

// Get cryptocurrencies
app.get("/api/cryptocurrencies", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("cryptocurrencies")
            .select("*")
            .order("id", { ascending: true });

        if (error) throw error;

        res.json({
            status: "success",
            data
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Get wallet
app.get("/api/wallet", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("demo_wallet")
            .select("*")
            .limit(1)
            .single();

        if (error) throw error;

        res.json({
            status: "success",
            data
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Get holdings
app.get("/api/holdings", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("demo_holdings")
            .select("*");

        if (error) throw error;

        res.json({
            status: "success",
            data
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Get transactions
app.get("/api/transactions", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("demo_transactions")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        res.json({
            status: "success",
            data
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Buy or sell cryptocurrency
app.post("/api/trade", async (req, res) => {
    try {
        const { type, symbol, amount } = req.body;

        if (!type || !symbol || !amount) {
            return res.status(400).json({
                status: "error",
                message: "Type, symbol and amount are required."
            });
        }

        if (!["buy", "sell"].includes(type.toLowerCase())) {
            return res.status(400).json({
                status: "error",
                message: "Trade type must be buy or sell."
            });
        }

        if (Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
            return res.status(400).json({
                status: "error",
                message: "Amount must be a valid positive number."
            });
        }

        const { data, error } = await supabase.rpc(
            "execute_demo_trade",
            {
                p_type: type.toLowerCase(),
                p_symbol: symbol,
                p_amount: Number(amount)
            }
        );

        if (error) throw error;

        res.json({
            status: "success",
            message: "Trade completed successfully!",
            data
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Coinbase Clone backend running on port ${PORT}`);
});
