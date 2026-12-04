
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Check environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    console.error("Missing Supabase environment variables. Check server/.env");
    process.exit(1);
}

// Supabase connection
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
        console.error("Cryptocurrency error:", error.message);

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
        console.error("Wallet error:", error.message);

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
        console.error("Holdings error:", error.message);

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
        console.error("Transactions error:", error.message);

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

        // Validate required fields
        if (
            typeof type !== "string" ||
            typeof symbol !== "string" ||
            amount === undefined ||
            amount === null
        ) {
            return res.status(400).json({
                status: "error",
                message: "Type, symbol and amount are required."
            });
        }

        // Validate trade type
        const tradeType = type.trim().toLowerCase();

        if (!["buy", "sell"].includes(tradeType)) {
            return res.status(400).json({
                status: "error",
                message: "Trade type must be buy or sell."
            });
        }

        // Validate USD amount
        const usdAmount = Number(amount);

        if (!Number.isFinite(usdAmount) || usdAmount <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Amount must be a valid positive number."
            });
        }

        // Validate symbol
        const cleanSymbol = symbol.trim().toUpperCase();

        if (!cleanSymbol) {
            return res.status(400).json({
                status: "error",
                message: "Cryptocurrency symbol is required."
            });
        }

        // Get cryptocurrency price from Supabase
        const { data: coin, error: coinError } = await supabase
            .from("cryptocurrencies")
            .select("name, symbol, price")
            .ilike("symbol", cleanSymbol)
            .single();

        if (coinError) throw coinError;

        if (!coin || !Number.isFinite(Number(coin.price)) || Number(coin.price) <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Cryptocurrency not found or invalid price."
            });
        }

        // Convert USD amount into cryptocurrency quantity
        const quantity = usdAmount / Number(coin.price);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Unable to calculate cryptocurrency quantity."
            });
        }

        console.log("Executing trade:", {
            symbol: coin.symbol,
            type: tradeType,
            quantity
        });

        // IMPORTANT:
        // These parameter names must match the Supabase SQL function.
        // Do not change p_quantity to p_quantity.
        const { data, error } = await supabase.rpc(
            "execute_demo_trade",
            {
                p_symbol: coin.symbol,
                p_type: tradeType,
                p_quantity: quantity
            }
        );

        if (error) {
            console.error("Supabase RPC error:", error);

            return res.status(400).json({
                status: "error",
                message: error.message,
                details: error.details,
                hint: error.hint
            });
        }

        console.log("Trade successful:", data);

        return res.json({
            status: "success",
            message: "Trade completed successfully!",
            data
        });

    } catch (error) {
        console.error("Trade error:", error);

        return res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Coinbase Clone backend running on port ${PORT}`);
});
