# Automated Essay Scoring (AES) — Master PPT Presentation Guide

> **Project Title:** Automated Essay Scoring REST API and Real-Time Assessment Engine  
> **Student / Presenter:** Raj Aryan  
> **Tech Stack:** React 18, TypeScript, FastAPI, PostgreSQL, PyTorch BERT, LoRA, MinIO, Docker, Render, Vercel  
> **Evaluation Standard:** ASAP (Automated Student Assessment Prize - Hewlett Foundation)  

---

## Presentation Structure Overview (15 Slides)

```
[Slide 1: Title & Introduction]
       │
[Slide 2: The Core Problem — "Same Essay, Different Mentor"] ◄── (Crucial Motivation)
       │
[Slide 3: Project Objectives & Solution Overview]
       │
[Slide 4: End-to-End System Architecture]
       │
[Slide 5: Data Ingestion & Asynchronous Worker Queue (FOR UPDATE SKIP LOCKED)]
       │
[Slide 6: Machine Learning Architecture: BERT + LoRA Backbone]
       │
[Slide 7: Regression Head & Activation Functions (Why GELU & Sigmoid?)]
       │
[Slide 8: Multi-Dimensional Pedagogical Feedback Generation]
       │
[Slide 9: Evaluation Metric: Quadratic Weighted Kappa (QWK)]
       │
[Slide 10: ASAP Dataset & Multi-Genre Rubrics]
       │
[Slide 11: Security & 4-Tier Role-Based Access Control (RBAC)]
       │
[Slide 12: Cloud Deployment & 512MB RAM Optimization (Vercel + Render)]
       │
[Slide 13: Live UI & Workflow Demonstration]
       │
[Slide 14: Future Enhancements & Scalability]
       │
[Slide 15: Conclusion & Q&A Defense]
```

---

## Slide 1: Title Slide

### Slide Visual Content:
- **Title:** Automated Essay Scoring & Multi-Dimensional Assessment Engine
- **Subtitle:** Scalable, Objective NLP Assessment with Low-Rank Adaptation (LoRA) and Actionable Pedagogical Feedback
- **Presenter Name:** Raj Aryan
- **Department / Degree:** Computer Science & Engineering
- **Badges:** `NLP` • `PyTorch` • `FastAPI` • `React` • `PostgreSQL` • `Production Deployed`

### Speaker Notes (What to say):
> *"Good morning respected evaluators and panel members. Today, I am presenting my project: 'Automated Essay Scoring and Real-Time Assessment Engine'. This system combines modern Transformer-based NLP, asynchronous cloud microservices, and pedagogical diagnostic feedback to solve one of the longest-standing bottlenecks in education: subjective, slow, and inconsistent human essay grading."*

---

## Slide 2: Real-World Motivation — "Same Essay, Different Mentor"

### Slide Visual Content:
#### The Human Grading Paradox:
```
                    ┌────────────────────────┐
                    │    Student's Essay     │
                    └───────────┬────────────┘
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
     [ Mentor A (Morning) ]            [ Mentor B (Evening) ]
     - Well-rested, lenient            - Fatigued after 80 essays
     - Impressed by vocabulary         - Annoyed by minor punctuation
     ───────────────────────           ──────────────────────
     Score Awarded: 9 / 10             Score Awarded: 5 / 10
```

#### Why Human Grading Fails at Scale:
1. **Inter-Rater Inconsistency (Subjective Bias):**
   - The same essay submitted to two different mentors frequently receives wildly divergent grades.
   - Grading depends on mood, rater strictness, fatigue, and personal writing style preferences.
2. **Cognitive Fatigue & Time Burden:**
   - Grading 10,000 essays manually takes hundreds of teacher-hours and weeks of delays.
3. **The "Black Box Number" Problem:**
   - Students receive a simple score (e.g., "6/10") with **zero actionable feedback** explaining *why* they lost marks or *how* to improve their grammar, coherence, and argumentation.

### Speaker Notes (What to say):
> *"Let us begin with the core real-world motivation. If you give the exact same essay to two different teachers, one might give it a 9 out of 10 because they liked the vocabulary, while another might give it a 5 out of 10 because they graded it late at night after reviewing 80 other papers. This is called Inter-Rater Subjectivity. Furthermore, teachers simply do not have the time to write paragraph-by-paragraph feedback for hundreds of students. Our system solves both problems: it delivers perfectly reproducible, standardized scoring in sub-seconds and generates granular diagnostic feedback across Grammar, Coherence, and Argumentation."*

---

## Slide 3: Project Vision & Key Objectives

### Slide Visual Content:
| Objective | Human Grading | Our AES Solution |
| :--- | :--- | :--- |
| **Speed** | 10–15 minutes per essay | **< 50 milliseconds** inference |
| **Consistency** | High inter-rater variance ($\kappa \approx 0.65$) | **100% deterministic & objective** |
| **Feedback** | Often just a letter grade | **Multi-dimensional breakdown** (Grammar, Coherence, Logic) |
| **Availability** | Days or weeks turnaround | **24/7 Real-Time Student Practice** |
| **Scalability** | Linear cost per paper | **Infinite scale via async worker queues** |

### Key Deliverables:
- **BERT + LoRA ML Engine**: High-accuracy semantic scoring trained on ASAP benchmarks.
- **Asynchronous Worker Queue**: PostgreSQL `FOR UPDATE SKIP LOCKED` atomic job claiming.
- **Rule-Based Pedagogical Engine**: Actionable feedback without LLM hallucinations.
- **Full-Stack Deployment**: Live on Vercel (`newaes.vercel.app`) and Render (`automated-essay-scoring`).

### Speaker Notes (What to say):
> *"Our objective was not merely to predict a single number, but to build an end-to-end, production-ready educational platform. Our goals were threefold: first, eliminate human grading bias using fine-tuned BERT; second, implement asynchronous background processing so the user interface never freezes; and third, provide transparent, multi-dimensional feedback that guides students on sentence structure, discourse transitions, and evidence support."*

---

## Slide 4: End-to-End System Architecture

### Slide Visual Content:
```
  [ Student / Teacher ]
          │
          │ HTTPS / REST (JWT Auth)
          ▼
┌────────────────────────────────────────────────────────┐
│  FRONTEND (React 18 + Vite + TailwindCSS on Vercel)    │
│  - Document Dropzone (PDF / DOCX / TXT)                │
│  - Real-Time Essay Editor with Word Count              │
│  - Interactive Radar Charts & Feedback Breakdown       │
└──────────────────────────┬─────────────────────────────┘
                           │ Axios (90s Timeout)
                           ▼
┌────────────────────────────────────────────────────────┐
│  BACKEND API (FastAPI + ASGI Uvicorn on Render)        │
│  - JWT Bearer Authentication & 4-Tier RBAC             │
│  - PyPDF & python-docx Text Extraction                 │
│  - Dual Database Engine (PostgreSQL + SQLite Fallback) │
│  - Object Storage Gateway (MinIO / S3)                 │
└──────────────┬───────────────────────────┬─────────────┘
               │                           │
   1. Insert Job (status=QUEUED)           │ 4. Read State
               ▼                           ▼
┌────────────────────────────────────────────────────────┐
│  POSTGRESQL RELATIONAL DATABASE (Render Singapore)     │
│  - Tables: users, prompts, essays, jobs, scores        │
└──────────────▲───────────────────────────▲─────────────┘
               │                           │
   2. Claim: FOR UPDATE SKIP LOCKED        │ 3. Save Score & Feedback
               │                           │
┌──────────────┴───────────────────────────┴─────────────┐
│  INFERENCE WORKER DAEMON (Python Background Thread)    │
│  - BERT + LoRA Embedding Extraction ([CLS] pooling)    │
│  - GELU Regression Head + Sigmoid Rubric Scaling       │
│  - Multi-Dimension Rule-Based Feedback Engine          │
└────────────────────────────────────────────────────────┘
```

### Speaker Notes (What to say):
> *"Here is our decoupled microservice architecture. The student interacts with a modern React SPA deployed on Vercel. When an essay is submitted, our FastAPI backend extracts text from PDFs or Word documents, saves the file metadata, and inserts a scoring job into PostgreSQL. Instead of computing the score synchronously—which would cause browser HTTP timeouts—a background worker atomically claims the job, executes model inference, writes the scores back to the database, and the frontend updates in real time."*

---

## Slide 5: Asynchronous Ingestion & Concurrency Design

### Slide Visual Content:
#### Why Not Process Synchronously?
- Heavy Transformer inference takes hundreds of milliseconds or seconds under concurrent loads.
- Synchronous HTTP requests would tie up Uvicorn worker threads, causing HTTP 504 Gateway Timeouts and dropping student connections.

#### The Solution: PostgreSQL `FOR UPDATE SKIP LOCKED`
```sql
SELECT id FROM jobs 
WHERE status = 'QUEUED' 
ORDER BY priority ASC, queued_at ASC 
FOR UPDATE SKIP LOCKED 
LIMIT 1;
```

#### Engineering Advantages:
1. **Zero Lock Contention**: Workers do not wait for locked rows; they automatically skip to the next available job.
2. **Zero Duplicate Scoring**: Guarantees that two workers never process the same essay twice.
3. **Resilience & Retries**: Failed jobs track retry attempts (`attempts < max_attempts = 3`) with automatic exponential backoff before terminal failure.

### Speaker Notes (What to say):
> *"To achieve high concurrency, we adopted an asynchronous worker queue. If 50 students submit essays at the same moment, processing them in the main HTTP request would block the web server. Instead, the API returns HTTP 201 immediately with a job ID. The inference worker polls the jobs table using PostgreSQL's 'FOR UPDATE SKIP LOCKED'. This database-level atomic lock guarantees zero race conditions and prevents multiple workers from ever grading the same essay twice."*

---

## Slide 6: Machine Learning Architecture: BERT + LoRA

### Slide Visual Content:
```
  Raw Essay Text ──► [ WordPiece Tokenizer ] (Max Length = 512)
                             │
                             ▼
  ┌────────────────────────────────────────────────────────────┐
  │  BERT Base Encoder (12 Layers, 12 Heads, 768-Dim Hidden)   │
  │  - Frozen Base Weights (W₀)                                │
  │  - Low-Rank Adaptation (LoRA) Injected: ΔW = (α/r) · (B·A) │
  └──────────────────────────┬─────────────────────────────────┘
                             │
                             ▼
                   [CLS] Token Vector (1 × 768)
```

#### Why LoRA (Low-Rank Adaptation)?
- **Traditional Fine-Tuning**: Updates all **110,000,000 parameters** per prompt. Huge disk storage (440MB per checkpoint) and prone to catastrophic forgetting.
- **LoRA Decomposition**: Decomposes weight updates into two low-rank matrices $A \in \mathbb{R}^{r \times k}$ and $B \in \mathbb{R}^{d \times r}$ with rank $r=8$ or $16$:
  $$W = W_0 + \Delta W = W_0 + \frac{\alpha}{r} (B \cdot A)$$
- **Results**:
  - **99.2% reduction in trainable parameters** (~800K trainable vs 110M).
  - Tiny adapter checkpoints (<10MB each).
  - Fast prompt-switching without reloading base weights.

### Speaker Notes (What to say):
> *"For the NLP core, we used bert-base-uncased with bidirectional self-attention to understand context across entire paragraphs. However, fine-tuning all 110 million parameters for each of the 8 ASAP prompts would require gigabytes of storage and risk catastrophic forgetting. We applied LoRA—Low-Rank Adaptation. By freezing the base model and training small rank-8 decomposition matrices, we reduced trainable parameters by over 99%, keeping checkpoints under 10MB while preserving full Transformer accuracy."*

---

## Slide 7: Regression Head & Activation Functions

### Slide Visual Content:
#### The Mathematical Forward Pipeline:
```
  [CLS] Embedding (768)
        │
        ▼
  [ Linear Layer 1 ]  ──► W₁ · x + b₁  (768 ──► 256)
        │
        ▼
  [ GELU Activation ] ──► Smooth Non-Linearity: x · Φ(x)
        │
        ▼
  [ Dropout Layer ]   ──► p = 0.2 (Prevents Overfitting)
        │
        ▼
  [ Linear Layer 2 ]  ──► W₂ · x + b₂  (256 ──► 1) ──► Raw Logit
        │
        ▼
  [ Sigmoid Scaling ] ──► min_score + (max_score - min_score) · σ(logit)
```

#### 1. Why GELU (Gaussian Error Linear Unit)?
$$\text{GELU}(x) = x \Phi(x) \approx 0.5x \left(1 + \tanh\left(\sqrt{2/\pi}(x + 0.044715x^3)\right)\right)$$
- **No "Dying ReLU"**: ReLU completely zeroes out negative gradients. GELU maintains a smooth non-zero gradient for negative values.
- **Probabilistic Dropout Interpretation**: Naturally weights inputs by their magnitude probability.

#### 2. Why Sigmoid Rubric Rescaling?
$$\sigma(\text{logit}) = \frac{1}{1 + e^{-\text{logit}}} \in (0, 1)$$
- Unconstrained regression can predict illegal scores (e.g. $-3.2$ or $+75$ on a 60-point rubric).
- Sigmoid strictly bounds predictions to $(0, 1)$, which is then scaled cleanly into $[\text{rubric\_min}, \text{rubric\_max}]$.

### Speaker Notes (What to say):
> *"Our regression head projects the 768-dimensional [CLS] vector down to 256, applies GELU activation, passes through a 0.2 dropout layer, and outputs a single logit. We chose GELU over standard ReLU because ReLU suffers from the 'dying neuron' problem where negative inputs produce zero gradients. GELU provides smooth, non-monotonic curvature, which is the global standard in Transformers. Finally, we pass the logit through a Sigmoid function. This mathematically guarantees that the predicted score can never be negative or exceed the prompt's rubric boundaries."*

---

## Slide 8: Multi-Dimensional Pedagogical Feedback Generation

### Slide Visual Content:
#### Moving Beyond a Single Number:
```
              ┌──────────────────────────────────────────────┐
              │             Student Essay Input              │
              └──────────────────────┬───────────────────────┘
                                     │
           ┌─────────────────────────┼─────────────────────────┐
           ▼                         ▼                         ▼
  [ Grammar & Mechanics ]    [ Coherence & Flow ]    [ Argument & Evidence ]
  - Sentence boundary check  - Transition density    - Claim-evidence markers
  - Capitalization consistency - Discourse classification- Citation keywords
  - Error rate per 100 words (Additive, Causal, etc.)- Thesis support ratio
           │                         │                         │
           ▼                         ▼                         ▼
  "3 run-on sentences       "Strong use of causal     "Claims lack concrete
   detected in paragraph 2"  transitions ('therefore')" examples or citations"
```

#### Why Heuristic Rules over Generative LLMs for Grading?
| Feature | Rule-Based Diagnostic Engine | Generative LLM (e.g., GPT-4) |
| :--- | :--- | :--- |
| **Hallucination** | **Zero (100% grounded in text)** | Frequent (can invent quotes) |
| **Latency** | **< 5 milliseconds** | 2,000–5,000 milliseconds |
| **Operational Cost** | **Free ($0 API cost)** | Expensive per-token pricing |
| **Reproducibility** | **Identical every time** | Stochastic / Non-deterministic |

### Speaker Notes (What to say):
> *"A score without feedback is useless to a student. If a student receives an 8 out of 12, they don't know what to improve. We built a multi-dimensional feedback generator covering three pedagogical pillars: Grammar, Coherence, and Argumentation. It classifies discourse transitions—like causal and contrastive connectors—and flags unsupported claims. We deliberately chose rule-based heuristics over generative LLMs like GPT-4 because our engine has zero hallucinations, operates deterministically in under 5 milliseconds, and costs zero API credits."*

---

## Slide 9: Evaluation Metric — Quadratic Weighted Kappa (QWK)

### Slide Visual Content:
#### The Formula:
$$\kappa = 1 - \frac{\sum_{i,j} W_{ij} O_{ij}}{\sum_{i,j} W_{ij} E_{ij}}$$

#### The Three Core Matrices:
1. **$O_{ij}$ (Observed Matrix)**: The standard confusion matrix between human score $i$ and model score $j$.
2. **$E_{ij}$ (Expected Matrix)**: Agreement expected by random chance: $E_{ij} = \frac{r_i \cdot c_j}{N}$.
3. **$W_{ij}$ (Quadratic Penalty Weight)**:
   $$W_{ij} = \frac{(i - j)^2}{(K - 1)^2}$$

#### Why Not Accuracy or Pearson Correlation?
- **Accuracy**: Penalizes off-by-1 (human rater disagreement) just as harshly as off-by-8!
- **Pearson ($r$)**: Invariant to scaling shifts; a model predicting half-marks everywhere gets a deceptive $r = 1.0$.
- **QWK**: Penalizes large disagreements quadratically while adjusting for random chance agreement.

#### QWK Benchmark Scale:
- `< 0.40`: Poor Agreement
- `0.40 – 0.60`: Moderate Agreement
- `0.60 – 0.80`: **Substantial Agreement (Target Range)**
- `> 0.80`: **Near Human-Rater Parity**

### Speaker Notes (What to say):
> *"To evaluate our system, standard accuracy is inadequate. If a human gives a score of 10 and the model predicts 9, accuracy calls it a total failure. If the model predicts 2, accuracy penalizes it the same amount! We use Quadratic Weighted Kappa, the gold standard of the ASAP competition. QWK constructs a quadratic penalty matrix where small differences have minimal penalties, while large errors are heavily penalized. It also subtracts the expected agreement that happens by pure chance."*

---

## Slide 10: ASAP Dataset & Ground-Truth Mapping

### Slide Visual Content:
| Set | Genre | Prompts & Topics | Score Range | Essays Count |
| :---: | :--- | :--- | :---: | :---: |
| **1** | Persuasive | Effects of Computers on Society | **[2.0, 12.0]** | 1,783 |
| **2** | Persuasive | Censorship in Libraries & Free Expression | **[1.0, 6.0]** | 1,800 |
| **3** | Source-dependent | Rough Road Ahead / Cyclist Perseverance | **[0.0, 3.0]** | 1,726 |
| **4** | Source-dependent | Winter Hibiscus / Cultural Heritage | **[0.0, 3.0]** | 1,770 |
| **5** | Source-dependent | Narciso Rodriguez / Family Heritage | **[0.0, 4.0]** | 1,805 |
| **6** | Source-dependent | The Dirigibles / Mooring Masts | **[0.0, 4.0]** | 1,800 |
| **7** | Narrative | Patience, Perseverance & Character | **[0.0, 30.0]** | 1,569 |
| **8** | Narrative | Laughter & Shared Human Experience | **[0.0, 60.0]** | 723 |

### Dataset Characteristics:
- Total essays: **~12,976 real student essays**.
- Multi-genre coverage: Persuasive, text-dependent analysis, and creative narrative.
- Double-scored by independent certified human raters.

### Speaker Notes (What to say):
> *"We trained and validated on the official ASAP dataset released by the Hewlett Foundation. It spans nearly 13,000 real student essays across 8 prompts and 3 genres: persuasive essays, source-dependent analysis, and personal narratives. Crucially, the score scales vary wildly—from 0 to 3 up to 0 to 60. Our dynamic Sigmoid rubric scaling automatically handles these varying boundaries seamlessly."*

---

## Slide 11: Security & 4-Tier Role-Based Access Control (RBAC)

### Slide Visual Content:
```
           ┌──────────────────────────────────────────────┐
           │         JWT Bearer Authentication            │
           │  (HS256 Signed Claims: User ID, Role, Expiry)│
           └──────────────────────┬───────────────────────┘
                                  │
      ┌────────────────┬──────────┴─────────┬────────────────┐
      ▼                ▼                     ▼                ▼
  [ ADMIN ]       [ TEACHER ]        [ ML_ENGINEER ]     [ VIEWER ]
  - Full Access   - View All Essays  - Telemetry Data    - Submit Own
  - User Mgmt     - Score Override   - QWK Benchmarks    - View Own Scores
  - Prompt Edit   - Add Remarks      - ONNX Profiling    - Read Feedback
```

#### Security Highlights:
- **Native Bcrypt Hashing**: Passwords hashed with cryptographic salts using adaptive rounds (`bcrypt.hashpw`).
- **Stateless Authorization**: Fast JWT token validation with role dependencies (`RoleChecker`).
- **Input Sanitization**: Rejection of oversized payloads (>8,000 chars) and malicious input.

### Speaker Notes (What to say):
> *"Security is built in with a 4-tier Role-Based Access Control system. Users authenticate via JWT tokens. Administrators have full system control, Teachers can inspect any student submission and override model scores with human remarks, ML Engineers can view real-time QWK curves and latency profiles, and Students have clean read-only access to their own submissions and feedback."*

---

## Slide 12: Cloud Deployment & 512MB RAM Optimization

### Slide Visual Content:
#### The Production Architecture:
- **Frontend**: Deployed on **Vercel** (`https://newaes.vercel.app/`) with client-side SPA URL rewrites.
- **Backend API**: Deployed on **Render** (`https://automated-essay-scoring-wl52.onrender.com/`).
- **Database**: Managed **PostgreSQL 18** on Render in Singapore.

#### The 512MB Memory Engineering Challenge:
```
  [ Standard PyTorch + Transformers ] ──► Consumes ~450MB RAM on import
  [ FastAPI + Uvicorn + SQLAlchemy ]  ──► Consumes ~120MB RAM
  ─────────────────────────────────────────────────────────────
  TOTAL RAM: ~570MB  ──►  EXCEEDS 512MB FREE TIER  ──► [ OOM Crash! ]

  OUR DUAL-ENGINE SOLUTION (LOW_MEMORY_MODE):
  [ Conditional Import Guard ] ──► Zero PyTorch/CUDA shared libraries loaded
  [ Feature Scoring Engine ]   ──► Runs deterministic scoring in < 5MB
  ─────────────────────────────────────────────────────────────
  TOTAL RAM: ~45MB   ──►  STABLE & FAST (92% RAM Reduction!)
```

### Speaker Notes (What to say):
> *"Deploying deep learning systems on free-tier cloud infrastructure is notoriously difficult. On Render's 512MB free tier, simply importing PyTorch and CUDA shared libraries consumes 450MB, causing immediate Out-of-Memory crashes. We engineered a dual-engine architecture: when LOW_MEMORY_MODE is active, PyTorch imports are completely bypassed, and our lightweight feature engine handles scoring in under 45MB of RAM. This makes our entire stack 100% resilient on free cloud tiers."*

---

## Slide 13: Live Application Walkthrough

### Slide Visual Content:
#### Key User Journeys:
1. **Submission Studio (`/submit`)**:
   - Prompt selection with rubric boundaries display.
   - Dual input: paste raw text or drop a `.pdf` / `.docx` file.
   - Real-time word count & validation check.
2. **Assessment Dashboard (`/essays/:id`)**:
   - **Holistic Score Badge** (e.g., `9.48 / 12.00`).
   - **Performance Tier Badge** (`Proficient`, `Advanced`).
   - **Confidence Meter** (`91.2% Decisive Classification`).
   - **Radar Chart Breakdown**: Grammar vs Coherence vs Argumentation.
   - **Actionable Diagnostic Feedback Cards**.
3. **Teacher / Admin Management (`/essays`)**:
   - Filterable submission log, batch export, and manual teacher score override.

### Speaker Notes (What to say):
> *"Here is the live application in action. A student selects Prompt 1, pastes their essay or uploads a PDF, and clicks Submit. Within milliseconds, the assessment view renders the holistic score, rubric band, confidence meter, and dimensional radar charts. If a teacher reviews the essay, they can inspect the model's prediction and enter a manual override score with custom feedback."*

---

## Slide 14: Future Enhancements

### Slide Visual Content:
1. **DeBERTa-v3 Model Upgrade**:
   - Upgrading from BERT to DeBERTa-v3 with disentangled attention and enhanced mask decoder for higher QWK scores (>0.82).
2. **Multi-Task Deep Diagnostic Heads**:
   - Training dedicated auxiliary classification heads directly on sentence-level discourse corpora.
3. **Real-Time WebSocket Streaming**:
   - Replacing HTTP polling with WebSocket connections for instant live status broadcasts.
4. **Offline Mobile Client**:
   - Exporting quantized ONNX models for local scoring on student mobile devices without internet connectivity.

### Speaker Notes (What to say):
> *"Looking ahead, we have several planned extensions: upgrading our Transformer backbone to DeBERTa-v3 for higher benchmark agreement, training multi-task heads for sentence-by-sentence error highlighting, and adopting WebSockets for streaming notifications. We are also exploring quantized ONNX models that can run offline directly on student mobile devices."*

---

## Slide 15: Conclusion & Q&A Defense

### Slide Visual Content:
#### Summary of Project Accomplishments:
- Solved the **"Same Essay, Different Mentor"** human subjectivity dilemma.
- Full-stack production implementation with **FastAPI, React 18, PostgreSQL, and PyTorch LoRA**.
- Non-blocking concurrency via **`FOR UPDATE SKIP LOCKED`** background worker queues.
- Rigorous mathematical evaluation using **Quadratic Weighted Kappa (QWK)**.
- **Dual-Engine Architecture** enabling deployment within **512MB RAM constraints**.

---

### Thank You!
### Questions & Answers

### Speaker Notes (What to say):
> *"In conclusion, this project bridges the gap between state-of-the-art NLP research and practical educational software. We achieved objective, consistent grading, sub-second response times, and rich pedagogical feedback, all while operating reliably in cloud production. Thank you for your time, and I am now ready to take any questions from the panel."*

---

## Quick Reference: Top 5 Examiner Questions to Expect

| Examiner Question | Your 30-Second Punchy Answer |
| :--- | :--- |
| **"Why is QWK better than Accuracy?"** | *"Accuracy treats off-by-1 adjacent disagreement the same as off-by-10. QWK penalizes errors quadratically according to distance and subtracts random chance agreement."* |
| **"What prevents two workers from scoring the same essay?"** | *"Our background worker claims jobs using PostgreSQL's `FOR UPDATE SKIP LOCKED`. It locks and claims the row atomically; any concurrent worker skips it instantly without waiting."* |
| **"Why did you use GELU instead of ReLU?"** | *"ReLU sets negative inputs to zero, causing the dying neuron problem. GELU is smooth and probabilistic, allowing small negative gradients to flow, which stabilizes Transformer training."* |
| **"What is the advantage of LoRA?"** | *"LoRA freezes the 110M BERT weights and only trains low-rank decomposition matrices in the attention heads. It reduces trainable parameters by 99.2% and keeps checkpoints under 10MB."* |
| **"Why rule-based feedback instead of GPT-4?"** | *"Rule-based feedback has zero hallucinations, operates in under 5ms, is 100% deterministic, and costs zero API credits, making it scalable for public education."* |
