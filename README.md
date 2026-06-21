# Nexus Sales AI Platwform
### AI-Driven Sales Intelligence & Deal Outcome Prediction Platform

Nexus Sales AI is a complete, production-ready SaaS platform built to help sales teams, founders, and managers log business prospects, forecast deal conversions with a rule-based AI engine, and visualize pipeline metrics through custom interactive dashboards.

---

## 📖 Table of Contents
1. [Key Features](#-key-features)
2. [System Architecture](#-system-architecture)
3. [Database Schema Definition](#-database-schema-definition)
4. [AI Engine Calculation Logic](#-ai-engine-calculation-logic)
5. [API Endpoint Directory](#-api-endpoint-directory)
6. [Folder Structure](#-folder-structure)
7. [Local Setup Guide](#-local-setup-guide)
8. [Production Deployment (Render)](#-production-deployment-render)
9. [UI & CSS Design Tokens](#-ui--css-design-tokens)

---

## 🚀 Key Features

- **Dynamic Session-based Auth**: Password hashing using `pbkdf2` algorithms via `werkzeug.security`. First-user signup automatically triggers `admin` role designation.
- **Visual KPI Analytics**: Dashboard widgets for Active Opportunities, Sales Win Rate, Pipeline Value, and Total Lead Count.
- **Pipeline Leads CRM**: Full CRUD management interface with on-the-fly text searching and dropdown filters (industry, source, sales stage).
- **Automated AI Intelligence**: Seamless background prediction run upon any lead insertion or modification. Generates probability, risk scores, positive drivers, and recommendations.
- **Interactive Sandbox Simulator**: Side-by-side deal condition designer allowing immediate calculations on mock parameters without writing database records.
- **Interactive Data Charts**: Chart.js implementations rendering pipeline funnels, risk category breakdowns, monthly sales velocity lines, and lead source allocations.
- **Admin Privileges Suite**: Platform overview analytics panel, registered member roles promoter/demoter, and cascading database deletions.
- **Persistent Activity Stream**: Dashboard timeline mapping logins, lead actions, deletions, and predictions.

---

## ⚙️ System Architecture

The platform operates as a monolithic, single-port web application to optimize load times and simplify local configuration:

```
                  ┌─────────────────────────────────────────┐
                  │          Web Browser Client             │
                  │   (HTML5, CSS Glassmorphism, JS, APIs)  │
                  └────────────────────┬────────────────────┘
                                       │
                         HTTP REST / Page Routing
                                       │
                                       ▼
                  ┌─────────────────────────────────────────┐
                  │            Flask Backend                │
                  │        (WSGI Application / WSGI)        │
                  └────────────┬───────────────┬────────────┘
                               │               │
                     Imports   │               │   Saves / Loads
                               ▼               ▼
                  ┌─────────────────┐     ┌─────────────────┐
                  │    AI Engine    │     │   SQLite / DB   │
                  │ (Services Layer)│     │  (SQLAlchemy)   │
                  └─────────────────┘     └─────────────────┘
```

---

## 🗄️ Database Schema Definition

### 1. `users` Table
Stores authentication details and user privilege levels.
| Field Name | Data Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key | Auto-incrementing identifier. |
| `username` | String(80) | Unique, Not Null | Account identifier. |
| `email` | String(120) | Unique, Not Null | Communication address. |
| `password_hash` | String(255) | Not Null | Hashed password (`pbkdf2` prefix). |
| `role` | String(20) | Default: `'user'` | Either `'user'` or `'admin'`. |
| `created_at` | DateTime | Default: `UTC_NOW` | Creation timestamp. |

### 2. `leads` Table
Primary registry for sales opportunities.
| Field Name | Data Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key | Lead identifier. |
| `name` | String(100) | Not Null | Full contact name. |
| `company` | String(100) | Not Null | Client company name. |
| `email` | String(120) | Nullable | Email address. |
| `phone` | String(20) | Nullable | Contact phone number. |
| `deal_value` | Float | Default: `0.0` | Monetary value of the deal. |
| `industry` | String(50) | Not Null | E.g. Tech, Healthcare, Finance, Retail, Energy. |
| `status` | String(20) | Default: `'New'` | E.g. New, Contacted, Qualified, Proposal, Won, Lost. |
| `source` | String(50) | Default: `'Website'`| Referral, Cold Email, Website, LinkedIn, Event. |
| `engagement_score` | Integer | Default: `1` | Level of customer response (1 to 10 scale). |
| `notes` | Text | Nullable | CRM logs & text notes. |
| `user_id` | Integer | Foreign Key (users.id) | Linked creator/manager. Cascades on user delete. |
| `created_at` | DateTime | Default: `UTC_NOW` | Lead creation time. |
| `updated_at` | DateTime | Default: `UTC_NOW` | Last modification time. |

### 3. `predictions` Table
Caches results from the AI prediction run for each lead.
| Field Name | Data Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key | Prediction identifier. |
| `lead_id` | Integer | Foreign Key (leads.id), Unique | 1-to-1 link to lead record. Cascades on delete. |
| `prediction_score` | Float | Not Null | Win probability percentage (0.0 to 100.0). |
| `risk_level` | String(20) | Not Null | Risk tier: `'Low'`, `'Medium'`, or `'High'`. |
| `recommendation` | Text | Not Null | Actionable intelligence message. |
| `factors` | Text | Nullable | JSON string storing list of positive/negative drivers. |
| `created_at` | DateTime | Default: `UTC_NOW` | Calculation time. |

### 4. `activities` Table
Platform audit logs displayed on dashboard timelines.
| Field Name | Data Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key | Log identifier. |
| `user_id` | Integer | Foreign Key (users.id) | Triggering user. Cascades on user delete. |
| `lead_id` | Integer | Foreign Key (leads.id), Nullable | Linked lead (set to Null on lead delete). |
| `action` | String(50) | Not Null | Event type (Signup, Login, Create Lead, Update, etc.). |
| `description` | Text | Not Null | Details of action. |
| `created_at` | DateTime | Default: `UTC_NOW` | Log time. |

---

## 🧠 AI Engine Calculation Logic

The prediction algorithm uses a multi-factor weighting formula inside `backend/services/ai_engine.py`.

```
Raw Win Probability = Base Score (35) 
                      + Engagement Score contribution (up to +35)
                      + Lead Source weight (-7 to +15)
                      + Industry vertical weight (-5 to +5)
                      + Deal size modifier (-25 to +10)
                      + Sales stage progression (0 to +20)
                      + Sentiment notes scan (-22 to +26)
```

### Hashing Factor Coefficients

1. **Base Value**: Starting value is **35.0%**.
2. **Engagement Score (1-10 Scale)**: `engagement_score * 3.5` (Max: **+35%**).
3. **Lead Source**:
   - `Referral`: **+15.0%**
   - `Website`: **+8.0%**
   - `Event`: **+5.0%**
   - `LinkedIn`: **-2.0%**
   - `Cold Email`: **-7.0%**
4. **Industry**:
   - `Tech` / `Healthcare`: **+5.0%**
   - `Finance`: **+3.0%**
   - `Energy`: **+2.0%**
   - `Retail`: **-5.0%**
5. **Deal Value & Traction**:
   - *High Value* (>$100,000) & High Engagement (>=8): **+10.0%**
   - *High Value* (>$100,000) & Low Engagement (<5): **-25.0%** (Severe threat flag)
   - *Mid Value* ($20k-$100k) & High Engagement (>=6): **+5.0%**
   - *Mid Value* ($20k-$100k) & Low Engagement (<4): **-10.0%**
6. **Sales Stage**:
   - `Proposal`: **+20.0%**
   - `Qualified`: **+10.0%**
   - `Contacted`: **+5.0%**
   - `New`: **+0.0%**
7. **Intent Text Notes Scan**:
   - *Positive keywords*: `budget approved` (+8%), `decision maker` (+6%), `demo done` (+7%), `urgency` (+5%).
   - *Negative keywords*: `no budget` (-15%), `no response` (-10%), `competitor` (-8%), `postponed` (-7%).

### Outcome Output Mapping
- **Probability limits**: Clamped to a minimum of **5%** and maximum of **98%** (Won deals are set to 100%, Lost deals to 0%).
- **Risk Level designation**:
  - **High**: Win probability < 40%, OR High value with Low engagement, OR notes flag `no budget`/`not interested`.
  - **Low**: Win probability >= 75% AND engagement >= 7.
  - **Medium**: Default classification.

---

## 📡 API Endpoint Directory

### 1. Authentication
* **`POST /api/auth/signup`**
  - **Payload**: `{"username": "user", "email": "user@mail.com", "password": "securepassword"}`
  - **Response (201)**: `{"message": "Signup successful", "user": { ... }}`
* **`POST /api/auth/login`**
  - **Payload**: `{"email_or_username": "user", "password": "securepassword"}`
  - **Response (200)**: `{"message": "Login successful", "user": { ... }}`
* **`POST /api/auth/logout`**
  - **Response (200)**: `{"message": "Logged out successfully"}`
* **`GET /api/auth/me`**
  - **Response (200)**: `{"user": { "username": "...", "role": "..." }}` (or `{"user": null}`)

### 2. CRM Leads
* **`GET /api/leads`**
  - **Params**: `search` (text), `industry` (str), `status` (str), `source` (str).
  - **Response (200)**: Array of lead dictionaries with embedded prediction objects.
* **`POST /api/leads`**
  - **Payload**: `{"name": "Jane", "company": "Corp", "deal_value": 50000, "engagement_score": 8, "industry": "Tech", "source": "Referral", "status": "Qualified", "notes": ""}`
  - **Response (201)**: Lead dictionary.
* **`PUT /api/leads/<id>`**
  - **Payload**: Fields to modify.
  - **Response (200)**: Updated lead dictionary.
* **`DELETE /api/leads/<id>`**
  - **Response (200)**: `{"message": "Lead deleted successfully"}`

### 3. Predictions
* **`POST /api/predict`**
  - **Payload (Save Mode)**: `{"lead_id": 14}`
  - **Payload (Sandbox Simulator Mode)**: Lead attributes matching lead form.
  - **Response (200)**: 
    ```json
    {
      "success_probability": 88.5,
      "risk_level": "Low",
      "recommendation": "Strong buy signals. Inbound details...",
      "factors": {
        "positive": ["Moderate client engagement...", "High-converting channel..."],
        "negative": ["Enterprise scale deal demands..."]
      }
    }
    ```

### 4. Analytics
* **`GET /api/analytics`**
  - **Response (200)**: KPIs, conversions funnel count, industry revenue distribution list, monthly sales key-value pairs, and recent activities.

### 5. Administration
* **`GET /api/admin/stats`**
  - **Response (200)**: Global metrics counts and lead counts mapping per user.
* **`GET /api/admin/users`**
  - **Response (200)**: List of user accounts.
* **`PUT /api/admin/users/<id>/role`**
  - **Payload**: `{"role": "admin"}`
  - **Response (200)**: Privileges update confirmation.
* **`DELETE /api/admin/users/<id>`**
  - **Response (200)**: Account deletion confirmation.

---

## 📂 Folder Structure

```
nexus-sales-ai/
├── backend/
│   ├── __init__.py
│   ├── app.py             # Server bootstrapper, static serving, redirects
│   ├── database.py        # Shared SQLAlchemy database connection
│   ├── models/            # Schema tables
│   │   ├── __init__.py    # package import overrides
│   │   ├── user.py        # user database schema
│   │   ├── lead.py        # leads database schema
│   │   ├── prediction.py  # AI scores database schema
│   │   └── activity.py    # activities database schema
│   ├── routes/            # API Route blueprints
│   │   ├── __init__.py    
│   │   ├── utils.py       # authentication & role decorators
│   │   ├── auth.py        # signup/login endpoints
│   │   ├── leads.py       # leads CRUD endpoints
│   │   ├── predictions.py # AI scores/simulator endpoints
│   │   ├── analytics.py   # dashboard calculations endpoints
│   │   └── admin.py       # administrator functions
│   └── services/          
│       ├── __init__.py
│       └── ai_engine.py   # rule-based prediction calculator
├── frontend/              
│   ├── index.html         # Login / signup portals
│   ├── dashboard.html     # main single page SaaS panels
│   ├── css/
│   │   ├── style.css      # Core Dark styling system
│   │   └── auth.css       # authentication styling sheets
│   └── js/
│       ├── auth.js        # auth form handlers
│       └── dashboard.js   # CRM functions, Chart.js integrations
├── requirements.txt       # python dependencies manifest
├── render.yaml            # Render hosting descriptor
└── README.md              # Documentation manual
```

---

## ⚙️ Local Setup Guide

### 1. Prerequisites
- Install **Python 3.8+**
- Install **pip** (Python package installer)

### 2. Establish Workspace and Environment
Open terminal, navigate to workspace, and create virtual environment:
```bash
# Navigate to project root
cd "/Users/mayank/Desktop/chod bhangda"

# Build virtual environment
python3 -m venv venv

# Activate environment
source venv/bin/activate
```

### 3. Run Dependencies Installation
```bash
pip install -r requirements.txt
```

### 4. Execute Backend Server
```bash
# Execute application running as package
PORT=5001 python3 -m backend.app
```
*Note: Using port 5001 prevents conflicts with macOS systems running AirPlay receivers on port 5000.*

### 5. Access Dashboard
Navigate to [http://127.0.0.1:5001](http://127.0.0.1:5001) in your browser. Register your initial administrator profile to populate details.

---

## ☁️ Production Deployment (Render)

Deploy Nexus Sales AI directly to Render using the included `render.yaml` configuration.

### Deployment Guide:
1. Push project files to a private/public **GitHub** repository.
2. Log into the [Render Console](https://dashboard.render.com).
3. Select **Blueprints** from the top menu, then click **New Blueprint Instance**.
4. Link your repository.
5. Render will automatically parse the `render.yaml` file to provision the resources:
   - **Type**: Web Service (Python runtime).
   - **Build Command**: `pip install -r requirements.txt`.
   - **Start Command**: `gunicorn backend.app:app`.
   - **Database**: SQLite database automatically mounts. *(Optionally connect a Render PostgreSQL instance and swap the `DATABASE_URL` env variable).*

---

## 🎨 UI & CSS Design Tokens

The styling system (`frontend/css/style.css`) is written in vanilla CSS, implementing a clean dark-themed dashboard:

| Design Token | Value | Applied Element |
| :--- | :--- | :--- |
| **Dark Background** | `#070a13` | Global window body background. |
| **Card / Surface** | `rgba(22, 30, 49, 0.75)` | Glassmorphism card container. |
| **Borders** | `rgba(255, 255, 255, 0.08)` | Grid and card divider line. |
| **Text Primary** | `#f3f4f6` | Default text color. |
| **Accent Glow** | `linear-gradient(135deg, #00f2fe, #4facfe)` | Highlighting buttons, progress bar, indicators. |
| **Glass Blur** | `backdrop-filter: blur(12px)` | Sidebar menu and modal background panel. |
| **Success Indicator** | `#00e676` | Won stage badge / low risk notification. |
| **Danger Indicator** | `#ff1744` | Lost stage badge / high risk warning. |
# AI-Sales-Intelligence-Platform
