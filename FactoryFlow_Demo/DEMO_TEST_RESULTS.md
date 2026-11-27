# FactoryFlow – NIT Tiruchirappalli Benchmark Scenario Test Results

> **Evaluation Authority**: Centre for Digital Infrastructure, National Institute of Technology Tiruchirappalli  
> **Benchmark Scenario**: Integrated Order-to-Production-to-Audit (Murukku 200g Packets)  
> **Status**: **100% PASSED (9 / 9 Steps Atomically Verified)**

---

## 1. Opening Balances (Step 1)

| Item Type | Item Code | Description | Quantity | Unit Rate | Total Value |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw Material** | `RM-FLOUR` | Raw Flour Mix | 100 kg | ₹42.00 | ₹4,200.00 |
| **Raw Material** | `RM-OIL` | Refined Groundnut Oil | 30 L | ₹140.00 | ₹4,200.00 |
| **Raw Material** | `RM-SPICE` | Specialty Masala Blend | 5 kg | ₹200.00 | ₹1,000.00 |
| **Packaging** | `PKG-POUCH` | Murukku 200g Pouches | 500 pcs | ₹2.50 | ₹1,250.00 |
| **Packaging** | `PKG-CARTON`| Corrugated Cartons | 30 pcs | ₹15.00 | ₹450.00 |
| **Finished Goods**| `FG-MURUKKU`| Murukku 200g Packets | 50 pkts | ₹31.00 | ₹1,550.00 |
| **Total Opening Stock** | | | | | **₹12,650.00** |

---

## 2. Inward Purchase & Weighted Average Costing (Step 2)
- **Purchase Order**: `PO-2026-001`
- **Supplier**: Sri Meenakshi Agro Traders (Madurai, Tamil Nadu)
- **Purchased Item**: Raw Flour Mix (`RM-FLOUR`)
- **Quantity Purchased**: 60 kg @ ₹45.00/kg (Total ₹2,700.00)
- **Weighted Average Cost (WAC) Calculation**:
  $$\text{New WAC} = \frac{(100 \times 42.00) + (60 \times 45.00)}{100 + 60} = \frac{4200 + 2700}{160} = \frac{6900}{160} = \mathbf{₹43.125 \text{ / kg}}$$
- **Closing Flour Stock**: 160 kg @ ₹43.125/kg (Valuation: ₹6,900.00)
- **Stock Ledger Verification**: Double-entry ledger entry `TXN-PUR-PO-2026-001` verified.

---

## 3. Production Batch Run & Yield Variance (Step 3)
- **Batch Code**: `PR-2026-001`
- **Standard BOM Target**: 200 packets of Murukku 200g
- **Actual Good Packets Produced**: 188 packets
- **Yield Variance**:
  $$\text{Yield Variance} = \frac{188 - 200}{200} \times 100 = \mathbf{-6.00\%} \quad \text{[FLAGGED: Exceeds 2\% Tolerance]}$$
- **Material Consumption & Variance Analysis**:
  - **Flour**: Standard 40.0 kg | Actual 40.0 kg | Variance: 0.0% (₹1,725.00)
  - **Oil**: Standard 10.0 L | Actual 10.5 L | Variance: **+5.0%** (₹1,470.00) **[FLAGGED: Overconsumption]**
  - **Spice Blend**: Standard 1.2 kg | Actual 1.2 kg | Variance: 0.0% (₹240.00)
  - **Pouches Issued**: 194 (188 good + 6 damaged) @ ₹2.50 = ₹485.00
  - **Cartons Issued**: 9 (pack size: 20 pkts/carton) @ ₹15.00 = ₹135.00
- **Direct Material Cost**: ₹1,725.00 + ₹1,470.00 + ₹240.00 + ₹485.00 + ₹135.00 = **₹4,055.00**
- **Finished Goods Stock Update**: Increased from 50 to 238 packets (50 + 188).

---

## 4. Batch Absorption Costing (Step 4)
- **Direct Materials**: ₹4,055.00
- **Direct Labor**: ₹1,200.00 (Fixed batch allocation)
- **Power & Fuel**: ₹600.00 (Cooking gas & electricity)
- **Total Production Cost**: ₹4,055.00 + ₹1,200.00 + ₹600.00 = **₹5,855.00**
- **Unit Cost per Finished Packet**:
  $$\text{Unit Cost} = \frac{₹5,855.00}{188 \text{ packets}} = \mathbf{₹31.1436 \text{ / packet}}$$
- **Gross Profit Margin** (Selling Price ₹50.00/pkt):
  $$\text{Gross Margin} = \frac{50.00 - 31.1436}{50.00} \times 100 = \mathbf{37.71\%}$$

---

## 5. Salesman Order & Verification (Step 5)
- **Order ID**: `SO-2026-001`
- **Salesman**: Muthu Vel (Salesman Tamil Nadu)
- **Customer**: Retailer A – Sri Murugan Stores (Madurai, Tamil Nadu)
- **Ordered Item**: Murukku 200g Packets
- **Quantity**: 150 packets @ ₹50.00/packet
- **Order Total**: ₹7,500.00 (Taxable Value)
- **Admin Verification**: Approved by Suresh Kumar (Admin).

---

## 6. GST Tax Invoicing (Step 6)
- **Invoice Number**: `INV-2026-001`
- **Customer GSTIN**: `33AABCS1429B1Z8` (Intra-state Tamil Nadu: Code 33)
- **HSN Code**: `19059040` (Murukku & Savories)
- **Tax Breakdown**:
  - Taxable Value: ₹7,500.00
  - CGST (2.5%): ₹187.50
  - SGST (2.5%): ₹187.50
  - IGST (0.0%): ₹0.00
  - **Invoice Total**: **₹7,875.00**

---

## 7. Physical Dispatch & Stock Reduction (Step 7)
- **Dispatch Reference**: `DSP-2026-001`
- **Stock Reduction Rule**: Finished goods inventory reduces **ONLY upon confirmed physical dispatch**, not upon order placement or invoicing.
- **Stock Movement**:
  - Opening FG Balance: 238 packets
  - Dispatched to Retailer A: 150 packets
  - **Closing FG Stock**: **88 packets**

---

## 8. Insufficient Stock Validation & Interstate GST (Step 8)
- **Order ID**: `SO-2026-002`
- **Salesman**: Karthik Raja (Salesman Karnataka)
- **Customer**: Distributor B – Cauvery Foods (Bangalore, Karnataka)
- **Place of Supply**: Karnataka (Code 29) -> Interstate Supply
- **GST Rate**: IGST @ 5.0% on ₹6,000.00 = **₹300.00** (Invoice Total: ₹6,300.00)
- **Stock Shortage Check**:
  - Available Finished Goods: 88 packets
  - Requested Quantity: 120 packets
  - **Shortage Identified**: **32 packets**
  - **Action**: Dispatch blocked with automated stock shortage alert.

---

## 9. Customer Payment & Outstanding Ledger (Step 9)
- **Payment ID**: `PAY-2026-001`
- **Customer**: Retailer A (Sri Murugan Stores)
- **Payment Mode**: NEFT (Ref: `NEFT-SBI-20260408-01`)
- **Amount Received**: ₹4,000.00
- **Accounts Receivable Impact**:
  - Invoiced Amount: ₹7,875.00
  - Amount Paid: ₹4,000.00
  - **Balance Outstanding**: **₹3,875.00** (Aging: 0–30 Days bucket)
