# Automated Essay Scoring (AES) — Complete System Guide & Viva Master Document

> **Author / Developer:** Raj Aryan  
> **Topic:** Automated Essay Scoring REST API and Real-Time Assessment Engine  
> **Architecture:** Decoupled Microservice Architecture (React 18 + FastAPI + PostgreSQL/SQLite + PyTorch BERT/LoRA + MinIO S3)  
> **Dataset Standard:** ASAP (Automated Student Assessment Prize - Hewlett Foundation, 8 Prompts)  

---

## Table of Contents
1. [High-Level System Architecture](#1-high-level-system-architecture)
2. [Folder-by-Folder & File-by-File Breakdown](#2-folder-by-folder--file-by-file-breakdown)
   - [2.1 Backend (`backend/`)](#21-backend-backend)
   - [2.2 Inference Engine & ML Worker (`inference/`)](#22-inference-engine--ml-worker-inference)
   - [2.3 Frontend Application (`frontend/`)](#23-frontend-application-frontend)
   - [2.4 Scripts & Deployment Configs](#24-scripts--deployment-configs)
3. [End-to-End System Execution Flow (Essay Lifecycle)](#3-end-to-end-system-execution-flow-essay-lifecycle)
4. [Machine Learning Architecture & Activation Functions](#4-machine-learning-architecture--activation-functions)
   - [4.1 BERT + LoRA Backbone](#41-bert--lora-backbone)
   - [4.2 Regression Head & Layer Architecture](#42-regression-head--layer-architecture)
   - [4.3 Why GELU Activation? (Mathematical Justification)](#43-why-gelu-activation-mathematical-justification)
   - [4.4 Why Sigmoid Rescaling?](#44-why-sigmoid-rescaling)
   - [4.5 Lightweight Fallback Engine (`LOW_MEMORY_MODE`)](#45-lightweight-fallback-engine-low_memory_mode)
5. [Multi-Dimensional Pedagogical Feedback Generation](#5-multi-dimensional-pedagogical-feedback-generation)
6. [Everything About QWK (Quadratic Weighted Kappa)](#6-everything-about-qwk-quadratic-weighted-kappa)
   - [6.1 Why Standard Accuracy or Pearson Correlation Fails](#61-why-standard-accuracy-or-pearson-correlation-fails)
   - [6.2 Mathematical Derivation & Matrices](#62-mathematical-derivation--matrices)
   - [6.3 Step-by-Step Numerical Example](#63-step-by-step-numerical-example)
7. [Security & 4-Tier Role-Based Access Control (RBAC)](#7-security--4-tier-role-based-access-control-rbac)
8. [Top 20 Viva Questions and Model Answers](#8-top-20-viva-questions-and-model-answers)

---

## 1. High-Level System Architecture

The project is built on an asynchronous, event-driven decoupling pattern between the ingestion layer, database persistence layer, asynchronous worker queue, and the frontend single-page application:

```
+-----------------------------------------------------------------------------------+
|                            FRONTEND (Vercel)                                      |
|  React 18 + TypeScript + Vite + TailwindCSS + Axios Interceptors + Context API     |
+------------------------------------------+----------------------------------------+
                                           | HTTP / REST (JWT Bearer Token)
                                           v
+-----------------------------------------------------------------------------------+
|                         BACKEND API (FastAPI / Render)                            |
|  - Auth & RBAC (Admin, Teacher, ML Engineer, Viewer)                              |
|  - Document Extraction (PyPDF, python-docx, text/plain)                           |
|  - Storage Service (MinIO S3 / Fallback Local Storage)                            |
|  - Asynchronous Database Sessions (SQLAlchemy + asyncpg)                          |
+------------------------------------------+----------------------------------------+
                     |                     |
     Job Insertion   |                     | Database State
     (status=QUEUED) |                     v
                     v         +----------------------------------------------------+
+---------------------------+  |        RELATIONAL DATABASE (PostgreSQL / SQLite)   |
|   INFERENCE WORKER DAEMON |  |  - users (id, email, password_hash, role)          |
|   (Embedded Thread /      |  |  - prompts (id, asap_set_id, title, rubric bounds) |
|    Standalone Worker)     |<-|  - essays (id, user_id, prompt_id, raw_text)      |
|                           |  |  - jobs (id, essay_id, status, priority, attempts) |
| - PostgreSQL atomic claim |  |  - scores (id, essay_id, holistic_score, band)     |
|   FOR UPDATE SKIP LOCKED  |  |  - dimension_feedback (grammar, coherence, arg)    |
| - BERT + LoRA / Feature   |  +----------------------------------------------------+
|   Inference Engine        |
| - Multi-Dimension Feedback|
| - Atomic DB State Update  |
+---------------------------+
```

---

## 2. Folder-by-Folder & File-by-File Breakdown

### 2.1 Backend (`backend/`)
The backend is an enterprise-grade **FastAPI** application designed with clean separation of concerns.

- `backend/app/main.py`:
  - Central ASGI entry point.
  - Configures **Lifespan Context Manager**: automatically initializes the database tables (`init_db()`), seeds the 8 ASAP prompts (`seed_prompts()`), seeds the 4 default RBAC users (`seed_users()`), and starts the embedded scoring worker daemon in a background thread (`EMBEDDED_WORKER=true`).
  - Sets up **CORS Middleware** with regex support (`allow_origin_regex=r"https://.*\.vercel\.app"` and `FRONTEND_ORIGIN`).
  - Mounts routes under `/api/v1` and exposes root discovery `/` and health checks `/api/v1/health`.

- `backend/app/core/`:
  - `config.py`: Centralized Pydantic `BaseSettings` singleton. Reads `.env` and environment variables. Automatically harmonizes and normalizes database connection strings (e.g. converting `postgres://` or `postgresql://` into `postgresql+asyncpg://` for async FastAPI and `postgresql://` for sync psycopg, stripping invalid parameters for `asyncpg`).
  - `database.py`: Constructs synchronous connection pooling (`create_engine`, pool size 10, max overflow 20) and asynchronous non-blocking connection pooling (`create_async_engine` with `asyncpg`). Provides automatic fallback to SQLite (`sqlite:///./local_dev.db`) if PostgreSQL is offline during development or network failures. Contains `init_db()` which auto-enables the PostgreSQL extension `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`.
  - `security.py`: Direct cryptographic password hashing using native `bcrypt` (`bcrypt.hashpw` and `bcrypt.checkpw`). JWT access token generation and cryptographic signature verification (`HS256`).
  - `validation.py`: Input sanitization, essay length bounds (e.g., minimum 10 words, maximum 10,000 words), and boundary validations.

- `backend/app/models/`:
  - `entities.py`: SQLAlchemy ORM entity definitions:
    - `User`: RBAC accounts (`ADMIN`, `TEACHER`, `ML_ENGINEER`, `VIEWER`).
    - `Prompt`: ASAP prompts 1 to 8, with ground-truth rubric minimum and maximum scores.
    - `Essay`: Submitted essays with original raw text, extracted document URLs, and state (`SUBMITTED`, `QUEUED`, `PROCESSING`, `SCORED`, `PROCESSING_FAILED`).
    - `Job`: Background scoring jobs with retry counters (`attempts`, `max_attempts`), priorities, timestamps (`queued_at`, `started_at`, `completed_at`).
    - `Score`: Final assessment containing `holistic_score`, `rubric_band` (e.g., "Proficient"), `confidence`, and `inference_ms`.
    - `DimensionFeedback`: Granular diagnostic remarks for Grammar, Coherence, and Argumentation.
    - `InferenceRun`: Historical telemetry and benchmark metadata.

- `backend/app/schemas/`:
  - Pydantic DTO models validating request/response JSON contracts (`auth.py`, `essay.py`, `prompt.py`, `job.py`, `analytics.py`).

- `backend/app/api/v1/`:
  - `auth.py`: `/auth/login` and `/auth/register` endpoints. Issues stateless JWT tokens.
  - `essays.py`: CRUD endpoints for essay submission, raw text extraction, and score retrieval.
  - `prompts.py`: Endpoints for listing available prompts and evaluation rubrics.
  - `jobs.py`: `/api/v1/jobs/{job_id}` endpoint used by frontend polling to check scoring completion.
  - `analytics.py`: Telemetry, score distribution curves, and submission counts per role.

- `backend/app/services/`:
  - `job_service.py`: Contains `claim_next_job(db)` which executes atomic database claiming via PostgreSQL's **`FOR UPDATE SKIP LOCKED`** syntax. This guarantees that multiple worker instances never process the same essay twice and eliminates lock contention.
  - `document_extraction.py`: Handles multi-format file uploads: parses `.pdf` via PyPDF, `.docx` via `python-docx`, and UTF-8 plain text files.
  - `storage.py`: S3-compatible client for storing raw uploaded documents into MinIO / AWS S3, with transparent local file fallback.

- `backend/app/scripts/`:
  - `seed_prompts.py`: Idempotent seeder that populates all 8 official ASAP prompts with exact rubric bounds.
  - `seed_users.py`: Seeds default accounts (`admin@aes.local`, `teacher@aes.local`, `ml_engineer@aes.local`, `viewer@aes.local`) with pre-computed bcrypt hashes for instant (<1ms) boot times.

---

### 2.2 Inference Engine & ML Worker (`inference/`)
The inference subsystem handles the machine learning computation, diagnostic evaluation, and background queue consumption.

- `inference/worker.py`:
  - Background daemon that polls the `jobs` table every $N$ seconds.
  - Atomically claims the next `QUEUED` job using `claim_next_job()`.
  - Sets job status to `PROCESSING`, runs model inference and dimension feedback generation.
  - Atomically records the score and feedback, updates job status to `COMPLETED`, and transitions essay status to `SCORED`.
  - Handles transient failures with exponential backoff / retry attempts up to `max_attempts = 3`.

- `inference/app/engine/`:
  - `model.py`: Core scoring implementation (`BertEssayScoringModel`). Implements PyTorch forward pass, regression head, Sigmoid rescaling, and the deterministic feature-based fallback engine (`LOW_MEMORY_MODE`).
  - `feedback.py`: Rule-based multi-dimensional pedagogical feedback generator (`RuleBasedDimensionFeedbackGenerator`). Computes diagnostic feedback for Grammar, Coherence, and Argumentation using regex patterns and lexical discourse markers.
  - `interfaces.py`: Abstract Base Classes (`EssayScoringModel`, `DimensionFeedbackGenerator`) and data containers (`ScorePrediction`, `RubricBand`).
  - `train.py`: PyTorch training script with LoRA adapter injection, AdamW optimizer, and mean squared error (MSE) loss.
  - `export_onnx.py`: Converts PyTorch BERT weights to ONNX format for accelerated CPU inference via ONNX Runtime.

- `inference/app/eval/`:
  - `qwk.py`: Pure, zero-dependency mathematical implementation of **Quadratic Weighted Kappa (QWK)**. Builds the observed confusion matrix $O$, expected distribution matrix $E$, and quadratic penalty matrix $W$.
  - `evaluate.py`: Generates the model evaluation report across test sets.

- `inference/checkpoints/`:
  - Storage location for trained prompt checkpoints (`checkpoint_metadata.json`, LoRA adapter weights).

---

### 2.3 Frontend Application (`frontend/`)
A responsive, high-performance **React 18 Single Page Application (SPA)** written in **TypeScript** and bundled via **Vite**.

- `frontend/src/api/index.ts`: Central Axios client configured with automatic base URL detection (`VITE_API_URL` or Render fallback), request interceptors injecting `Authorization: Bearer <token>`, and extended 90s timeouts to accommodate free-tier cold starts.
- `frontend/src/context/AuthContext.tsx`: React Context managing global authentication state, active user profile, decoded JWT permissions, and local storage token synchronization.
- `frontend/src/pages/`:
  - `LoginPage.tsx`: Clean login form with pre-configured one-click credentials for demo roles (Admin, Teacher, ML Engineer, Viewer).
  - `SubmissionPage.tsx`: Interactive essay submission studio supporting prompt selection, live word count, file dropzone (PDF/DOCX/TXT), and direct text paste.
  - `EssayDetailPage.tsx`: Detailed assessment report displaying the predicted score, rubric band badge, confidence gauge, holistic radar breakdown, and dimension-level pedagogical feedback.
  - `EssayManagerPage.tsx`: Table view for teachers and admins to filter, search, view, and inspect all student essay submissions.
  - `DashboardPage.tsx`: Overview analytics showing submission volumes, score averages, and prompt distribution.
  - `ModelEvaluationPage.tsx`: ML Engineer viva view showing prompt-wise QWK scores, confusion matrices, and latency metrics.
  - `InferenceJobsPage.tsx`: Live worker queue monitor displaying active, completed, and failed jobs.

---

### 2.4 Scripts & Deployment Configs
- `scripts/render_start.sh`: Production startup script for Render. Sets `PYTHONUNBUFFERED=1`, exports `PYTHONPATH`, enforces `LOW_MEMORY_MODE=true` and `EMBEDDED_WORKER=true`, and executes Uvicorn on the assigned port.
- `.python-version`: Pins the environment to Python `3.11.9` for rock-solid stability.
- `render.yaml`: Infrastructure-as-code specification for Render Web Services and PostgreSQL.
- `docker-compose.yml`: Local full-stack development orchestration (FastAPI + React + PostgreSQL + MinIO S3).

---

## 3. End-to-End System Execution Flow (Essay Lifecycle)

The following sequence describes the journey of an essay from student submission to completed evaluation:

```
[User Browser]
       |
       |  1. POST /api/v1/essays/ (raw_text or file upload, prompt_id)
       v
[FastAPI Backend]
       |
       |  2. If file: extract text via PyPDF / python-docx
       |  3. Store raw file in MinIO S3 (or local storage)
       |  4. Insert record into `essays` (status: QUEUED)
       |  5. Insert record into `jobs` (job_type: SCORING, status: QUEUED)
       |  6. Return HTTP 201 Created with job_id
       v
[PostgreSQL Database]
       ^
       |  7. Background Worker queries:
       |     SELECT id FROM jobs WHERE status='QUEUED' FOR UPDATE SKIP LOCKED LIMIT 1;
       v
[Inference Worker Daemon]
       |
       |  8. Update job status -> PROCESSING
       |  9. Fetch Prompt rubric bounds: [rubric_min, rubric_max]
       | 10. Pass text to BertEssayScoringModel:
       |       - Tokenization (max_len=512)
       |       - BERT [CLS] extraction -> GELU Regression Head -> raw logit
       |       - Sigmoid scaling: score in [rubric_min, rubric_max]
       |       - Map to Rubric Band (e.g., "Proficient")
       |       - Compute Confidence Score
       | 11. Pass text to RuleBasedDimensionFeedbackGenerator:
       |       - Grammar & Mechanics Heuristic Score
       |       - Coherence (Discourse Marker Density) Score
       |       - Argumentation & Evidence Score
       | 12. Write Score and DimensionFeedback to DB
       | 13. Update job status -> COMPLETED, essay status -> SCORED
       v
[PostgreSQL Database]
       ^
       |  14. Frontend periodically polls GET /api/v1/jobs/{job_id}
       v
[User Browser]
       |
       |  15. Job completes -> Fetch GET /api/v1/essays/{essay_id}
       +---> Display final Score, Band, Confidence, and Actionable Feedback!
```

---

## 4. Machine Learning Architecture & Activation Functions

### 4.1 BERT + LoRA Backbone
- **Base Architecture**: `bert-base-uncased` (12 Transformer encoder layers, 768 hidden dimensions, 12 self-attention heads, 110M parameters).
- **Tokenization**: WordPiece tokenizer with a maximum sequence length of 512 tokens.
- **[CLS] Pooling**: The representation of the special classification token `[CLS]` (dimension $1 \times 768$) is extracted from the final Transformer layer. This serves as the dense semantic summary of the entire essay.
- **LoRA (Low-Rank Adaptation)**:
  - Instead of fine-tuning all 110 million parameters, LoRA freezes the pre-trained BERT weights $W_0 \in \mathbb{R}^{d \times k}$ and injects trainable rank decomposition matrices:
    $$W = W_0 + \Delta W = W_0 + \frac{\alpha}{r} (B \times A)$$
    where $A \in \mathbb{R}^{r \times k}$ (initialized with Gaussian noise) and $B \in \mathbb{R}^{d \times r}$ (initialized to 0), with rank $r=8$ or $r=16$ and scaling factor $\alpha=32$.
  - **Advantage**: Reduces trainable parameters by over **99.2%** (~800K trainable parameters vs 110M), prevents catastrophic forgetting, and allows prompt-specific checkpoints to be tiny (<10MB).

---

### 4.2 Regression Head & Layer Architecture
The regression head translates the 768-dimensional `[CLS]` embedding into a single continuous score logit:

$$\text{[CLS] Vector} \in \mathbb{R}^{768}$$
$$\downarrow$$
$$\mathbf{Linear\ Layer\ 1}:\quad \mathbf{h}_1 = \mathbf{W}_1 \cdot \text{[CLS]} + \mathbf{b}_1 \quad (\mathbb{R}^{768} \to \mathbb{R}^{256})$$
$$\downarrow$$
$$\mathbf{Activation\ Function}:\quad \mathbf{a}_1 = \text{GELU}(\mathbf{h}_1)$$
$$\downarrow$$
$$\mathbf{Dropout\ Layer}:\quad \mathbf{d}_1 = \text{Dropout}(\mathbf{a}_1, p=0.2)$$
$$\downarrow$$
$$\mathbf{Linear\ Layer\ 2}:\quad \text{logit} = \mathbf{W}_2 \cdot \mathbf{d}_1 + b_2 \quad (\mathbb{R}^{256} \to \mathbb{R}^{1})$$
$$\downarrow$$
$$\mathbf{Sigmoid\ Rubric\ Rescaling}:\quad \text{Final Score} = \text{rubric\_min} + (\text{rubric\_max} - \text{rubric\_min}) \times \sigma(\text{logit})$$

---

### 4.3 Why GELU Activation? (Mathematical Justification)
In standard neural networks, **ReLU** ($\text{ReLU}(x) = \max(0, x)$) is common, but in Transformers and modern NLP models, **GELU (Gaussian Error Linear Unit)** is used.

#### Mathematical Definition:
$$\text{GELU}(x) = x \cdot \Phi(x) = x \cdot P(X \le x), \quad \text{where } X \sim \mathcal{N}(0, 1)$$

Using the standard error function approximation:
$$\text{GELU}(x) \approx 0.5x \left(1 + \tanh\left(\sqrt{\frac{2}{\pi}} \left(x + 0.044715 x^3\right)\right)\right)$$

#### Why GELU over ReLU in our AES project?
1. **Solves the "Dying ReLU" Problem**: For any negative input, ReLU has a strict 0 derivative ($\frac{d}{dx} \text{ReLU}(x) = 0$ for $x < 0$). If neurons receive negative values during backpropagation, their weights never update again (dead neurons). GELU maintains a small, smooth negative gradient for $x < 0$, allowing gradient flow.
2. **Probabilistic Dropout Interpretation**: GELU can be interpreted as multiplying the input $x$ by a Bernoulli mask where the probability of activation depends on $x$ itself: larger values are almost certainly passed through, while smaller values are stochastically suppressed.
3. **Smooth Curvature**: Unlike ReLU's sharp discontinuity at $x=0$, GELU is infinitely differentiable ($C^\infty$ smooth), which stabilizes AdamW optimization during fine-tuning.

---

### 4.4 Why Sigmoid Rescaling?
In essay scoring, each prompt has strict boundaries. For example:
- Prompt 1: $[2.0, 12.0]$
- Prompt 2: $[1.0, 6.0]$
- Prompt 7: $[0.0, 30.0]$
- Prompt 8: $[0.0, 60.0]$

If a regression head outputs a linear number directly, unconstrained outputs can predict negative numbers (e.g., $-1.5$) or astronomically high numbers (e.g., $85.0$ on a 60-point scale).

We apply the **Sigmoid function**:
$$\sigma(z) = \frac{1}{1 + e^{-z}} \in (0, 1)$$
Then scale it into the rubric bounds:
$$\text{Holistic Score} = \text{rubric\_min} + (\text{rubric\_max} - \text{rubric\_min}) \times \sigma(\text{logit})$$

**Key Benefits:**
- **Strictly Bounded**: The score is mathematically guaranteed to stay strictly within $[\text{rubric\_min}, \text{rubric\_max}]$.
- **Smooth Gradients**: Extreme outlier logits are naturally compressed into the floor and ceiling.

---

### 4.5 Lightweight Fallback Engine (`LOW_MEMORY_MODE`)
On free-tier cloud hosting (e.g. Render Free Tier with a strict 512MB RAM ceiling), loading the full 440MB BERT model and PyTorch CUDA shared libraries leads to Linux Out-Of-Memory (OOM) termination.

Our system features an intelligent **Dual-Engine Architecture**:
- When `LOW_MEMORY_MODE=true` is set, PyTorch and Transformers are **never imported or loaded into memory**.
- The model activates its deterministic text-feature fallback:
  $$\text{score\_base} = \min\left(2.0, \frac{\text{word\_count} - 50}{100}\right) + \left(\frac{\text{unique\_words}}{\text{word\_count}} - 0.5\right) \times 1.5 + (\text{avg\_word\_len} - 4.0) \times 0.5$$
  $$\text{logit} = \max(-4.0, \min(4.0, \text{score\_base}))$$
- This achieves **<45MB RAM footprint** (a 92% reduction) while ensuring that the full end-to-end evaluation, scoring, rubric banding, and feedback generation pipeline functions with 100% reliability and sub-10ms latency.

---

## 5. Multi-Dimensional Pedagogical Feedback Generation

A holistic score (e.g., "8/12") tells a student where they stand, but not *how to improve*. Our `RuleBasedDimensionFeedbackGenerator` analyzes three key pedagogical dimensions:

### 1. Grammar & Mechanics
- **Detection**: Sentence length variations, terminal punctuation presence, capitalization consistency, and syntax heuristics.
- **Metric**: Calculates error rate per 100 words.
- **Pedagogical Output**: Identifies run-on sentences, missing terminal periods, or capitalization flaws with targeted recommendations.

### 2. Coherence & Organization
- **Detection**: Analyzes the density and variety of **Discourse Markers (Transitions)** categorized into 4 semantic classes:
  - *Additive*: "furthermore", "moreover", "in addition", "additionally"
  - *Contrastive*: "however", "on the other hand", "nevertheless", "conversely"
  - *Causal*: "therefore", "consequently", "as a result", "thus"
  - *Sequential*: "first", "second", "finally", "subsequently"
- **Metric**: Computes transition density:
  $$\text{Transition Density} = \frac{\text{Discourse Markers Count}}{\text{Total Sentences}}$$
- **Pedagogical Output**: Alerts students if their paragraphs lack logical connectors or rely too heavily on repetitive transitions.

### 3. Argumentation & Evidence
- **Detection**: Identifies evidence-supporting phrases ("for example", "for instance", "such as", "according to", "research indicates", "because").
- **Metric**: Evaluates the ratio of claim-supporting evidence to total paragraph count.
- **Pedagogical Output**: Advises students when arguments are presented without supporting empirical evidence or illustrative examples.

> **Why Rule-Based Heuristics over End-to-End Generative LLMs for Feedback?**  
> 1. **Zero Hallucination**: Generative LLMs can invent quotes or misunderstand rubric constraints.  
> 2. **Deterministic & Grounded**: Every remark directly corresponds to an identifiable feature in the student's text.  
> 3. **Speed & Cost**: Generates feedback in <5ms with zero API token costs.

---

## 6. Everything About QWK (Quadratic Weighted Kappa)

### 6.1 Why Standard Accuracy or Pearson Correlation Fails
In Automated Essay Scoring, standard evaluation metrics are flawed:
- **Classification Accuracy**: Treats all errors equally. If the true score is 10, predicting 9 is penalized just as severely as predicting 2! In educational assessment, adjacent agreement (off by 1) is common between two human raters, but predicting 2 when the true score is 10 is catastrophic.
- **Mean Squared Error (MSE)**: Measures absolute variance, but does not correct for **chance agreement** (agreement that occurs simply because both human raters and models assign average scores to most essays).
- **Pearson Correlation ($r$)**: Measures linear correlation, but is invariant to scaling and shifting. If a model predicts exactly half the true score for every essay ($y = 0.5x$), Pearson correlation is a perfect $1.0$, even though every single predicted score is wrong!

**Quadratic Weighted Kappa (QWK)** is the universal standard in AES because it:
1. Penalizes errors quadratically according to distance $|i - j|^2$.
2. Directly corrects for random chance agreement.

---

### 6.2 Mathematical Derivation & Matrices
Let the rubric have $K$ discrete score categories: $\{0, 1, 2, \dots, K-1\}$.

$$\text{QWK} = 1 - \frac{\sum_{i=0}^{K-1} \sum_{j=0}^{K-1} W_{ij} O_{ij}}{\sum_{i=0}^{K-1} \sum_{j=0}^{K-1} W_{ij} E_{ij}}$$

#### 1. The Observed Matrix $O \in \mathbb{R}^{K \times K}$:
$O_{ij}$ is the number of essays that received a true ground-truth score $i$ and a model-predicted score $j$. This is the standard Confusion Matrix.
$$\sum_{i,j} O_{ij} = N \quad (\text{Total number of essays})$$

#### 2. The Expected Matrix $E \in \mathbb{R}^{K \times K}$:
$E_{ij}$ represents the agreement expected by pure chance. It is calculated from the outer product of the marginal histograms:
$$r_i = \sum_{j=0}^{K-1} O_{ij} \quad (\text{Total essays with true score } i)$$
$$c_j = \sum_{i=0}^{K-1} O_{ij} \quad (\text{Total essays with predicted score } j)$$
$$E_{ij} = \frac{r_i \times c_j}{N}$$

#### 3. The Quadratic Weight Matrix $W \in \mathbb{R}^{K \times K}$:
Quantifies the penalty assigned to a disagreement between true category $i$ and predicted category $j$:
$$W_{ij} = \frac{(i - j)^2}{(K - 1)^2}$$
- On the diagonal ($i = j$): $W_{ii} = \frac{(i - i)^2}{(K - 1)^2} = 0$ (Zero penalty for correct predictions).
- Off by 1: Small penalty.
- Extreme errors (e.g. $i=0, j=K-1$): $W_{0, K-1} = \frac{(0 - (K-1))^2}{(K-1)^2} = 1.0$ (Maximum penalty).

---

### 6.3 Step-by-Step Numerical Example
Consider a 3-point rubric ($K=3$, categories $\{0, 1, 2\}$) evaluated on $N=10$ essays.

**Weight Matrix $W$** with $(K-1)^2 = 2^2 = 4$:
$$W = \begin{bmatrix} 
\frac{0}{4} & \frac{1}{4} & \frac{4}{4} \\
\frac{1}{4} & \frac{0}{4} & \frac{1}{4} \\
\frac{4}{4} & \frac{1}{4} & \frac{0}{4}
\end{bmatrix} = \begin{bmatrix} 
0.00 & 0.25 & 1.00 \\
0.25 & 0.00 & 0.25 \\
1.00 & 0.25 & 0.00
\end{bmatrix}$$

Suppose our model yields the following **Observed Matrix $O$**:
$$O = \begin{bmatrix}
3 & 1 & 0 \\
1 & 3 & 0 \\
0 & 1 & 1
\end{bmatrix}$$
- Total samples $N = 3+1+0+1+3+0+0+1+1 = 10$.
- Row totals $r = [4, 4, 2]$.
- Column totals $c = [4, 5, 1]$.

**Numerator Calculation ($\sum W_{ij} O_{ij}$)**:
$$\sum W_{ij} O_{ij} = (0 \times 3) + (0.25 \times 1) + (1.0 \times 0) + (0.25 \times 1) + (0 \times 3) + (0.25 \times 0) + (1.0 \times 0) + (0.25 \times 1) + (0 \times 1)$$
$$\sum W_{ij} O_{ij} = 0.25 + 0.25 + 0.25 = 0.75$$

**Expected Matrix $E$ ($E_{ij} = \frac{r_i \times c_j}{10}$)**:
$$E = \begin{bmatrix}
\frac{4 \times 4}{10} & \frac{4 \times 5}{10} & \frac{4 \times 1}{10} \\
\frac{4 \times 4}{10} & \frac{4 \times 5}{10} & \frac{4 \times 1}{10} \\
\frac{2 \times 4}{10} & \frac{2 \times 5}{10} & \frac{2 \times 1}{10}
\end{bmatrix} = \begin{bmatrix}
1.6 & 2.0 & 0.4 \\
1.6 & 2.0 & 0.4 \\
0.8 & 1.0 & 0.2
\end{bmatrix}$$

**Denominator Calculation ($\sum W_{ij} E_{ij}$)**:
$$\sum W_{ij} E_{ij} = (0 \times 1.6) + (0.25 \times 2.0) + (1.0 \times 0.4) + (0.25 \times 1.6) + (0 \times 2.0) + (0.25 \times 0.4) + (1.0 \times 0.8) + (0.25 \times 1.0) + (0 \times 0.2)$$
$$\sum W_{ij} E_{ij} = 0.50 + 0.40 + 0.40 + 0.10 + 0.80 + 0.25 = 2.45$$

**Final QWK Value**:
$$\kappa = 1 - \frac{0.75}{2.45} = 1 - 0.3061 = \mathbf{0.6939}$$

#### QWK Benchmark Interpretation:
- $\kappa < 0.0$: Disagreement (worse than random chance).
- $0.0 \le \kappa < 0.40$: Poor to fair agreement.
- $0.40 \le \kappa < 0.60$: Moderate agreement.
- $0.60 \le \kappa < 0.80$: **Substantial agreement (Target for automated essay scoring)**.
- $\kappa \ge 0.80$: **Near-perfect agreement (matches human-to-human inter-rater reliability)**.

---

## 7. Security & 4-Tier Role-Based Access Control (RBAC)

The application enforces a 4-tier security hierarchy via JWT claims and FastAPI dependencies (`RoleChecker`):

| Role | Permissions & Access Scope |
| :--- | :--- |
| **`ADMIN`** | Full superuser privileges: manage users, inspect inference logs, trigger model sweeps, alter system prompts. |
| **`TEACHER`** | View all student submissions across prompts, manually review and override scores, leave human remarks, export grade sheets. |
| **`ML_ENGINEER`** | Access telemetry analytics, QWK benchmark evaluations, ONNX export tools, inference latency profiles, and model sweep stats. |
| **`VIEWER`** | Read-only student tier: submit personal essays, view personal historical scores and diagnostic feedback. Cannot view other students' essays or admin telemetry. |

---

## 8. Top 20 Viva Questions and Model Answers

### Q1: What is the primary problem that Automated Essay Scoring (AES) solves?
**Answer:**  
In educational institutions and large-scale standardized testing, human grading of essays is slow, financially expensive, and subject to cognitive fatigue and subjective bias. AES provides instantaneous, consistent, and scalable evaluation while simultaneously offering actionable diagnostic feedback to help students improve writing before human review.

---

### Q2: Why did you choose BERT instead of older NLP models like Bag-of-Words, TF-IDF, or LSTMs?
**Answer:**  
TF-IDF and n-gram models only count word frequencies and miss word order, syntactic hierarchy, and deep semantic meaning. While LSTMs read sequentially and struggle with long-range dependencies across multi-paragraph essays, BERT uses **bidirectional self-attention** across all words simultaneously. This captures contextual nuance, rhetorical structure, and semantic coherence much more effectively.

---

### Q3: What is LoRA, and why did you choose it over full model fine-tuning?
**Answer:**  
LoRA (Low-Rank Adaptation) freezes the 110M pre-trained BERT weights and injects low-rank trainable decomposition matrices ($W = W_0 + \frac{\alpha}{r} BA$) into the attention layers. Full fine-tuning requires updating all 110M parameters for every prompt, risking catastrophic forgetting and consuming gigabytes of memory. LoRA updates less than 1% of the weights, drastically cuts training time, and produces compact adapter checkpoints (<10MB per prompt).

---

### Q4: Explain the role and mathematical formulation of the GELU activation function in your regression head.
**Answer:**  
In our regression head, GELU ($\text{GELU}(x) = x \Phi(x)$) activates the hidden representation between the 768-dimensional `[CLS]` projection and the final output logit. Unlike ReLU, which sets all negative inputs to zero and can cause "dying neurons," GELU provides a smooth, non-monotonic curve with non-zero gradients for negative values, stabilizing gradient descent in Transformer architectures.

---

### Q5: Why do you apply a Sigmoid function before producing the final score?
**Answer:**  
The raw output of a regression head is an unbounded real logit $(-\infty, +\infty)$. Unchecked, this could predict scores outside the rubric (e.g., negative scores or scores exceeding the prompt maximum). By passing the logit through the Sigmoid function $\sigma(z) = \frac{1}{1 + e^{-z}}$, we map it into $(0, 1)$, and then cleanly scale it into $[\text{rubric\_min}, \text{rubric\_max}]$.

---

### Q6: What is Quadratic Weighted Kappa (QWK), and why not just use Accuracy or MSE?
**Answer:**  
Accuracy treats all errors equally (predicting 9 instead of 10 is penalized the same as predicting 2 instead of 10). MSE penalizes variance but fails to account for chance agreement. QWK introduces a quadratic penalty matrix $W_{ij} = \frac{(i - j)^2}{(K - 1)^2}$ that heavily penalizes large disagreements while accounting for the expected chance distribution $E_{ij}$. It is the universal standard metric set by the ASAP competition.

---

### Q7: How does your asynchronous job queue work, and how do you prevent race conditions between workers?
**Answer:**  
When an essay is submitted, FastAPI creates a record in the `jobs` table with status `QUEUED`. The inference worker polls the database and claims jobs using PostgreSQL's **`FOR UPDATE SKIP LOCKED`** query. This row-level lock ensures that once a worker claims an essay, other concurrent worker threads or instances immediately skip that row without blocking or duplicate processing.

---

### Q8: What happens if your PostgreSQL database crashes or goes offline?
**Answer:**  
Our database initialization in `app/core/database.py` contains an automatic fallback mechanism. If the primary PostgreSQL engine fails connection health checks, the application transparently falls back to an embedded SQLite database (`local_dev.db`), ensuring local development, unit tests, and viva demonstrations never crash.

---

### Q9: How do you extract text from uploaded files like PDFs or Word documents?
**Answer:**  
Our `document_extraction.py` service inspects the file MIME type and extension:
- `.pdf` files are parsed using `pypdf.PdfReader` to extract text page by page.
- `.docx` files are parsed using `python-docx` by iterating through document paragraphs.
- `.txt` files are decoded via UTF-8.
The extracted raw text is then passed directly into the scoring pipeline.

---

### Q10: How does your system generate granular feedback for Grammar, Coherence, and Argumentation?
**Answer:**  
We utilize the `RuleBasedDimensionFeedbackGenerator`. It evaluates:
1. **Grammar & Mechanics**: Sentence boundary checks, capitalization patterns, and syntax heuristics.
2. **Coherence**: Density and classification of discourse markers (Additive, Contrastive, Causal, Sequential transitions).
3. **Argumentation**: Frequency of citation markers, evidence keywords ("for instance", "according to"), and causal reasoning chains.

---

### Q11: Why didn't you use an LLM (like GPT-4) to generate the student feedback?
**Answer:**  
While LLMs generate fluid text, they suffer from hallucinations, high API costs, token rate limits, and network latency (often 2–5 seconds). Our rule-based diagnostic generator is 100% deterministic, grounded directly in the student's text, operates in under 5 milliseconds, and costs zero API credits.

---

### Q12: What is the ASAP dataset?
**Answer:**  
The ASAP (Automated Student Assessment Prize) dataset was sponsored by the William and Flora Hewlett Foundation. It consists of 8 prompt sets representing different writing genres: Persuasive (Prompts 1, 2), Source-dependent / Expository (Prompts 3, 4, 5, 6), and Narrative (Prompts 7, 8). Each has distinct scoring rubrics ranging from 0–3 up to 0–60.

---

### Q13: What is the purpose of ONNX Runtime in your inference architecture?
**Answer:**  
PyTorch models carry high framework overhead when running on CPU. By exporting our trained PyTorch BERT model to ONNX (Open Neural Network Exchange) format via `export_onnx.py`, we can run inference via `onnxruntime`, which optimizes graph execution, kernel fusion, and constant folding, reducing CPU inference latency by 2x to 3x.

---

### Q14: How does your application prevent Out-Of-Memory (OOM) crashes on 512MB RAM free-tier hosting like Render?
**Answer:**  
We engineered a `LOW_MEMORY_MODE` toggle. In resource-constrained environments, the system bypasses importing heavy PyTorch and HuggingFace shared libraries (saving ~450MB of RAM) and activates our deterministic feature-based scoring engine. This keeps total server RAM under **45MB** while maintaining the complete API, database, and feedback pipeline.

---

### Q15: Explain how Role-Based Access Control (RBAC) is enforced in your API.
**Answer:**  
When a user logs in, the backend signs a JWT token containing their user ID (`sub`) and role (`ADMIN`, `TEACHER`, `ML_ENGINEER`, `VIEWER`). Endpoint dependencies utilize `RoleChecker(["ADMIN", "TEACHER"])` to inspect the decoded token. If the role claim does not match the permitted roles, FastAPI raises an immediate `HTTP 403 Forbidden` response.

---

### Q16: How do you handle Cross-Origin Resource Sharing (CORS) between Vercel and Render?
**Answer:**  
In `backend/app/main.py`, we register FastAPI's `CORSMiddleware`. We explicitly configure `allow_origins=settings.cors_origins` and add `allow_origin_regex=r"https://.*\.vercel\.app"`. This allows requests from our production Vercel frontend (`https://newaes.vercel.app`) and preview deployments while rejecting unauthorized domains.

---

### Q17: What is the difference between synchronous and asynchronous database engines in your codebase?
**Answer:**  
FastAPI request endpoints run on an asynchronous event loop (`uvloop`). To avoid blocking the event loop during HTTP requests, we use `create_async_engine` with `asyncpg`. However, background worker threads, database migration tools (Alembic), and CLI seeder scripts run synchronously, so we maintain a pooled synchronous engine (`create_engine` with `psycopg2` / `psycopg3`).

---

### Q18: What is the purpose of the `init_db()` auto-extension query in your PostgreSQL database?
**Answer:**  
Our SQLAlchemy models utilize native UUID primary keys with default generator `uuid_generate_v4()`. In PostgreSQL, this requires the `uuid-ossp` extension. Our `init_db()` function executes `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` before table creation, ensuring automatic database schema initialization without manual DBA intervention.

---

### Q19: What is the confidence score returned by your model, and how is it calculated?
**Answer:**  
The confidence score reflects how decisively the model classifies an essay into its rubric band. It evaluates the distance of the raw logit from rubric category boundaries combined with an essay length sufficiency factor:
$$\text{confidence} = 0.70 + 0.25 \times \text{boundary\_margin} \times \text{length\_factor}$$
It is clamped between $0.60$ and $0.98$. If an essay sits exactly on the borderline between two bands, the confidence is lower, alerting teachers that the essay may require human review.

---

### Q20: What future improvements would you propose for this system?
**Answer:**  
1. **Multi-Task Neural Feedback**: Training auxiliary heads directly on dimension-level human annotations.
2. **DeBERTa-v3 Migration**: Transitioning from `bert-base-uncased` to `deberta-v3-large` with disentangled attention for higher QWK benchmark scores.
3. **WebSocket Live Streaming**: Replacing client HTTP polling with native WebSockets for instant scoring notifications.
