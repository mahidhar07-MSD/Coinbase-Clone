# Coinbase Clone – Cryptocurrency Trading Platform

## Project Overview
Coinbase Clone is a full-stack cryptocurrency trading web application inspired by Coinbase. It allows users to explore cryptocurrency markets, manage a demo wallet, and perform simulated cryptocurrency transactions.

## Technologies Used

### Frontend
- React.js
- Vite
- CSS
- Lucide React
- Recharts
- React Router DOM

### Backend
- Node.js
- Express.js
- REST API

### Database and Authentication
- Supabase
- PostgreSQL
- Supabase Authentication

### Deployment and Version Control
- GitHub
- Render
- Vercel

## Main Features

1. User Registration and Login
2. Cryptocurrency Market Dashboard
3. Cryptocurrency Price Display
4. Buy Cryptocurrency
5. Sell Cryptocurrency
6. Demo Wallet Management
7. Portfolio and Holdings
8. Transaction History
9. Supabase Database Integration
10. Responsive User Interface

## Project Structure

```text
Coinbase-Clone/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/mahidhar07-MSD/Coinbase-Clone.git
cd Coinbase-Clone
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the server folder:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=5000
```

Use your own Supabase project credentials. Never upload secret credentials to GitHub.

### 5. Start the Backend

```bash
cd server
npm run dev
```

Backend URL: http://localhost:5000

### 6. Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend URL: http://localhost:5173

## Database

The project uses Supabase PostgreSQL with the following tables:

- cryptocurrencies
- demo_wallet
- demo_holdings
- demo_transactions

A Supabase database function handles simulated cryptocurrency Buy and Sell transactions.

## Deployment

- Frontend: Vercel
- Backend: Render
- Database: Supabase

## GitHub Repository

https://github.com/mahidhar07-MSD/Coinbase-Clone

## Project Purpose

This project was developed as an Open Innovation project to demonstrate full-stack web development, database integration, API development, authentication, and simulated cryptocurrency trading.

## Disclaimer

This is an educational cryptocurrency trading demo. It does not provide real cryptocurrency exchange services or process real-money transactions.