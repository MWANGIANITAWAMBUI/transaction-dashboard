# 💳 FinTrack — Transaction Filtering Dashboard

A fully-featured personal finance transaction tracker built with **vanilla JavaScript (ES Modules)**, HTML5, and CSS3. Features dynamic filtering, real-time search, modular architecture, SVG analytics charts, and CSV export.

> Built as a portfolio project demonstrating modular JavaScript, REST API consumption (fetch/async-await), array methods, DOM manipulation, and component-based UI design.

---

## 📸 Features

| Feature | Detail |
|---|---|
| **Dynamic filtering** | Filter by category, type, status, and month simultaneously |
| **Real-time search** | Debounced search across merchant name and transaction notes |
| **Sorting** | Sort by date, amount, or merchant — ascending or descending |
| **Pagination** | 10 transactions per page with smart page controls |
| **Transaction detail modal** | Click any row for a full detail view |
| **Analytics view** | Monthly spend bar chart (SVG), category breakdown, top merchants |
| **CSV export** | One-click download of all or filtered transactions |
| **Modular architecture** | Clean separation: api.js → filters.js → render.js → main.js |
| **Responsive design** | Works on desktop and tablet |

---

## 🏗️ Tech Stack

- **Language:** Vanilla JavaScript (ES2022 — import/export modules)
- **Data Layer:** Fetch API with in-memory caching
- **UI:** HTML5, CSS3 (custom properties, grid, flexbox)
- **Charts:** Pure SVG (no chart libraries!)
- **Fonts:** Rajdhani + Inter (Google Fonts)
- **Data:** Mock REST API via local JSON file

---

## 📁 Project Structure

```
transaction-dashboard/
├── index.html             # Main HTML shell — sidebar, views, modal, toast
├── style.css              # Full dark-theme stylesheet (CSS variables)
├── js/
│   ├── api.js             # Data fetching layer with caching
│   ├── filters.js         # Filter, sort, group, export logic
│   ├── render.js          # All DOM rendering functions
│   └── main.js            # App entry — wires everything, manages state
├── data/
│   └── transactions.json  # 55 mock transactions (acts as REST API)
└── README.md
```

---

## 🚀 Running the Project

**Important:** Because the app uses ES Modules (`import/export`) and `fetch()`, it must be served from a local server — **you cannot open index.html directly as a file**.

### Using XAMPP (recommended)
1. Copy the `transaction-dashboard` folder into `E:/xampp/htdocs/`
2. Start XAMPP (Apache — you don't need MySQL for this project)
3. Open your browser and go to: `http://localhost/transaction-dashboard/`

### Alternative: VS Code Live Server
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**

---

## 🧠 JavaScript Concepts Demonstrated

| Concept | Where |
|---|---|
| ES Modules (`import/export`) | All JS files |
| `async/await` + `fetch()` | `api.js` → `getTransactions()` |
| Array `.filter()` | `filters.js` → `applyFilters()` |
| Array `.sort()` | `filters.js` → `sortTransactions()` |
| Array `.reduce()` | `filters.js` → `computeStats()`, `groupByCategory()` |
| Array `.map()` | `render.js` — every render function |
| Debouncing | `main.js` — search input |
| Event delegation | `main.js` — table row clicks |
| DOM manipulation | `render.js` — all rendering |
| Blob + URL.createObjectURL | `filters.js` → `exportToCSV()` |
| SVG generation (pure JS) | `render.js` → `renderMonthlyChart()` |
| State management | `main.js` → `state` object |

---

## 📊 Data Schema

Each transaction in `data/transactions.json` follows this shape:

```json
{
  "id":       "TXN001",
  "date":     "2025-04-28",
  "merchant": "Naivas Supermarket",
  "category": "Shopping",
  "amount":   4850,
  "type":     "expense",
  "note":     "Monthly groceries",
  "status":   "completed"
}
```

**Types:** `income` | `expense`  
**Status:** `completed` | `pending` | `failed`  
**Categories:** Income, Food & Drink, Transport, Shopping, Utilities, Entertainment, Health, Education, Savings

---

## 🎯 CV / LinkedIn Skills This Demonstrates

- ✅ Vanilla JavaScript (ES6+)
- ✅ REST API consumption (Fetch API)
- ✅ Modular JavaScript architecture
- ✅ Array methods: filter, map, reduce, sort
- ✅ Async/await and Promises
- ✅ DOM manipulation & event handling
- ✅ CSS Grid & Flexbox
- ✅ CSS Custom Properties (design tokens)
- ✅ SVG generation with JavaScript
- ✅ Git version control

---

*Built by Anita | Portfolio Project 2 | 2025*
