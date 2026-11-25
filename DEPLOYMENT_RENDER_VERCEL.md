# Deploying Automated Essay Scoring (AES) to Render & Vercel

This guide walks you step-by-step through deploying:
- **Frontend (React 18 + Vite SPA)** $\to$ **Vercel**
- **Backend (FastAPI) + Database (PostgreSQL) + Scoring Worker** $\to$ **Render**

---

## Prerequisites
1. A **GitHub account** with this repository pushed to your remote.
2. A free account on **[Render.com](https://render.com)**.
3. A free account on **[Vercel.com](https://vercel.com)**.

---

## Part 1: Deploy Backend & Database on Render

### Option A: 1-Click Deployment via Render Blueprint (Recommended)

1. Log into your **Render Dashboard**.
2. Click **Blueprints** in the top navigation bar.
3. Click **New Blueprint Instance**.
4. Connect your GitHub repository (`Automated-Essay-Scoring`).
5. Render will automatically read `render.yaml` and prompt you to create:
   - **PostgreSQL Database (`aes-postgres`)**
   - **FastAPI Web Service (`aes-backend`)**
6. Click **Apply**.
7. Once created, click on the `aes-backend` service to monitor the build.
8. When the build completes, copy your service's live URL (e.g., `https://aes-backend.onrender.com`).

---

### Option B: Manual UI Deployment on Render

If you prefer to configure services manually:

#### Step 1: Create PostgreSQL Database
1. In Render, click **New +** $\to$ **PostgreSQL**.
2. Name: `aes-postgres` | Database: `aes_db` | User: `aes_user`.
3. Plan: **Free**.
4. Click **Create Database**.
5. Once created, copy the **Internal Database URL** (e.g. `postgres://aes_user:xxx@dpg-xxx:5432/aes_db`).

#### Step 2: Create Web Service
1. In Render, click **New +** $\to$ **Web Service**.
2. Connect your GitHub repository.
3. Configure settings:
   - **Name:** `aes-backend`
   - **Runtime:** `Python`
   - **Build Command:**
     ```bash
     pip install -r backend/requirements.txt -r inference/requirements.txt
     ```
   - **Start Command:**
     ```bash
     ./scripts/render_start.sh
     ```
   - **Plan:** **Free**.
4. Under **Environment Variables**, add:
   - `ENVIRONMENT` = `production`
   - `DEBUG` = `False`
   - `INFERENCE_DEVICE` = `cpu`
   - `DATABASE_URL` = *(Paste Internal Database URL from Step 1)*
   - `DATABASE_SYNC_URL` = *(Paste Internal Database URL from Step 1)*
   - `SECRET_KEY` = *(Click Generate or enter a 32-character random string)*
   - `JWT_SECRET` = *(Click Generate or enter a 32-character random string)*
   - `ACCESS_TOKEN_EXPIRE_MINUTES` = `1440`
5. Click **Deploy Web Service**.
6. Copy the live URL once deployed (e.g., `https://aes-backend.onrender.com`).

---

## Part 2: Deploy Frontend on Vercel

1. Log into your **Vercel Dashboard**.
2. Click **Add New...** $\to$ **Project**.
3. Import your GitHub repository (`Automated-Essay-Scoring`).
4. In the **Configure Project** screen:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click **Edit** and choose `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm ci`
5. Expand **Environment Variables** and add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://your-render-backend-url.onrender.com/api/v1`  
     *(Replace with your actual Render URL, making sure to append `/api/v1`)*
6. Click **Deploy**.

Vercel will build the frontend and provide your live application domain (e.g., `https://automated-essay-scoring.vercel.app`).

---

## Part 3: Allow Vercel in Backend CORS

Once Vercel gives you your frontend URL:
1. Go back to your **Render Dashboard** $\to$ `aes-backend` $\to$ **Environment**.
2. Add or update:
   - `FRONTEND_ORIGIN` = `https://your-app.vercel.app`
   - `BACKEND_CORS_ORIGINS` = `["https://your-app.vercel.app","http://localhost:3000"]`
3. Click **Save Changes**. Render will automatically trigger a rolling update.

---

## Part 4: Verification & Default Logins

1. **Verify Backend Health:**
   Visit:
   `https://your-backend.onrender.com/api/v1/ready`  
   Should return: `{"status": "ready", "database": "connected"}`.

2. **Access the Web App:**
   Visit:
   `https://your-app.vercel.app`

3. **Log in with seeded accounts:**
   - **Teacher Account:** `teacher@aes.local` / `Teacher123!`
   - **Admin Account:** `admin@aes.local` / `Admin123!`
   - **ML Engineer Account:** `ml_engineer@aes.local` / `Engineer123!`
   - **Viewer Account:** `viewer@aes.local` / `Viewer123!`

4. **Score an Essay:**
   - Navigate to `/submit` $\to$ Select Prompt 1 (Persuasive) $\to$ Paste essay text $\to$ Click **Submit & Score**.
   - The background worker will claim the job, compute the rubric-scaled score and dimension feedback, and transition status to `FEEDBACK_READY` in seconds!
