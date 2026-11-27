# FactoryFlow – Startup & Demonstration Commands

This document contains the exact startup commands to run the full-stack FactoryFlow Order-to-Audit ERP application for evaluation.

---

## Prerequisites
- **Node.js**: v18.x or v20.x+
- **Package Manager**: npm
- **Database (Optional)**: PostgreSQL (Supabase or local). If `DATABASE_URL` is omitted, the application automatically runs in autonomous **in-memory simulation mode** with full benchmark records pre-loaded.

---

## 1. Quick Launch (Automated)

### Terminal 1: Backend API Server
```bash
# From workspace root
node server/index.mjs
```
- **Port**: `http://127.0.0.1:4001`
- **Health Check**: `http://127.0.0.1:4001/api/health`

### Terminal 2: Frontend Production Preview
```bash
# Build the production bundle
npm run build

# Start the preview server (proxies /api to 4001)
npx vite preview --port 4173
```
- **URL**: `http://localhost:4173`

---

## 2. Default Login Credentials

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin / Factory Manager** | Suresh Kumar | `admin@factoryflow.in` | `Anumanth@2026` |
| **Salesman (Tamil Nadu)** | Muthu Vel | `sales.tn@factoryflow.in` | `Anumanth@2026` |
| **Salesman (Karnataka)** | Karthik Raja | `sales.ka@factoryflow.in` | `Anumanth@2026` |
| **Production Supervisor** | Ramesh Chandran | `production@factoryflow.in` | `Anumanth@2026` |
| **Statutory Auditor** | Gopal Krishnan | `auditor@factoryflow.in` | `Anumanth@2026` |

*(Quick-login role cards are also available on the sign-in screen for one-click testing)*.

---

## 3. Running Automated Benchmark Verification

To run the complete 9-step benchmark scenario via script:
```bash
# Run automated verification suite
node scripts/test_browser.cjs
```

Or inside the web application:
1. Log in as **Suresh Kumar (Admin)**.
2. Click the top navbar button **"Run Benchmark"** or navigate to **"Benchmark Scenario (NIT)"**.
3. All 9 steps execute atomically and display real-time green verification badges.
