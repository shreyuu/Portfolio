// Portfolio data — single source of truth

export const PORTFOLIO = {
  name: "Shreyash Meshram",
  role: "Data analyst and Python engineer",
  location: "Nottingham, UK",
  email: "shreyashmeshram0031@gmail.com",
  github: "https://github.com/shreyuu",
  linkedin: "https://www.linkedin.com/in/shreyuu/",
  resume: "./resources/Shreyash-Meshram-CV.pdf",

  tagline:
    "Models, services and the evidence behind them.",

  intro:
    "I've just finished an MSc in Business Analytics at the University of Nottingham. My dissertation tested whether a model's feature importance can warn of concept drift before its accuracy drops. Before that came a BE in Computer Engineering, two Python back-end internships, and a road-safety app I rebuilt in 2026 with about 1,554 automated tests.",

  about: [
    "I'm a data analyst and Python engineer, and I've just completed an MSc in Business Analytics (Merit) at the University of Nottingham, after a BE in Computer Engineering.",
    "My dissertation asked a practical monitoring question: can a change in how a model uses its features warn of concept drift before accuracy falls? On a 200,000-instance benchmark stream, refitted SHAP importance alarmed seven windows early, tying DDM and ahead of ADWIN. Every signal was checked against bootstrap null bands and permutation negative controls.",
    "On the engineering side, I've built Django back ends in two internships and rebuilt my published BE project as a full system: React Native app, Next.js moderation dashboard and FastAPI analytics, with about 1,554 tests.",
    "I'm looking for a graduate role where models and code both have to hold up.",
  ],

  // Newest first. Only claims with a source: no outcome figures without a log behind them.
  experience: [
    {
      role: "Kitchen Porter (part-time)",
      id: "panda-mami", // anchor: #exp-panda-mami
      company: "Panda Mami, Nottingham",
      period: "Jun 2026 – now",
      duration: "Current",
      blurb:
        "Keep kitchen equipment and work areas service-ready through busy buffet services, alongside the MSc.",
      outcomes: [
        "Follow food hygiene and COSHH procedures",
        "Support the chefs with deliveries, stock rotation and prep",
      ],
      skills: ["Teamwork", "Working under pressure", "Reliability"],
    },
    {
      role: "Micro-Placement Consultant",
      id: "micro-placement", // anchor: #exp-micro-placement
      company: "University of Nottingham · client Iamwomanpreneur Ltd",
      period: "29 Jun – 12 Jul 2026",
      duration: "2 wk",
      blurb:
        "Two-week team placement for a real client: market research, data analysis, strategy recommendations and a client presentation.",
      skills: ["Market research", "Data analysis", "Client presentation"],
    },
    {
      role: "Python Developer Intern",
      id: "arohi", // anchor: #exp-arohi
      company: "Arohi Softwares, Nashik, India",
      period: "Aug 2024 – Feb 2025",
      duration: "7 mo",
      blurb:
        "Proposed moving the team from Flask to Django, then helped plan and run the migration by feature priority. Remote.",
      outcomes: [
        "Migrated high-priority features to Django",
        "Built Django interfaces from UI/UX designs and integrated REST APIs",
        "Owned the PostgreSQL schema design",
      ],
      skills: ["Python", "Django", "REST API", "Postgres", "Flask"],
    },
    {
      role: "Software Developer Intern",
      id: "nerdtech", // anchor: #exp-nerdtech
      company: "NerdTech, Nashik, India",
      period: "Mar 2024 – Apr 2024",
      duration: "2 mo",
      blurb:
        "Built the back end and database for a Django restaurant-management app for a small dine-in café: customers, table orders and reservations.",
      outcomes: [
        "Introduced an end-to-end test harness",
        "Fixed backlog bugs",
      ],
      skills: ["Python", "Django", "SQL", "Testing"],
    },
    {
      role: "Data Science Intern (virtual)",
      id: "codsoft", // anchor: #exp-codsoft
      company: "CodSoft",
      period: "Jan 2024",
      duration: "2 wk",
      blurb:
        "Six classification and regression tasks, from Titanic survival to credit-card fraud and customer churn.",
      skills: ["Python", "pandas", "scikit-learn"],
    },
    {
      role: "Machine Learning with AI (Python) Trainee",
      id: "knowledge-solutions", // anchor: #exp-knowledge-solutions
      company: "Knowledge Solutions India",
      period: "Dec 2021 – Feb 2022",
      duration: "3 mo",
      blurb:
        "Six-week machine-learning internship. Built a heart-disease predictor with scikit-learn and pandas as part of a team.",
      skills: ["Python", "scikit-learn", "Pandas"],
    },
    {
      role: "WordPress & Digital Marketing Intern",
      id: "r3", // anchor: #exp-r3
      company: "R3 Systems India",
      period: "Aug – Sep 2021",
      duration: "1 mo",
      blurb:
        "Built two WordPress sites to client requirements: an e-commerce store and a coffee-shop site.",
      skills: ["WordPress"],
    },
  ],

  education: [
    {
      id: "nottingham", // anchor: #edu-nottingham
      school: "University of Nottingham",
      degree: "MSc, Business Analytics · Merit",
      period: "Sep 2025 – Sep 2026",
      place: "Jubilee Campus, Nottingham, UK",
      notes: [
        "Data at Scale: Management, Processing & Visualisation",
        "Foundational Business Analytics",
        "Supply Chain Planning & Management",
        "Analytics Specializations and Applications",
        "Leading Big Data Business Projects",
        "Machine Learning and Predictive Analytics",
        "Advanced Operations Analysis",
        "Data-Driven Dissertation Project",
      ],
    },
    {
      school: "Sandip Institute of Technology & Research Centre (Savitribai Phule Pune University)",
      degree: "BE, Computer Engineering · First Class, CGPA 7.42/10",
      period: "2022 – 2025",
      place: "Nashik, Maharashtra, India",
      notes: [
        "Data Structures & Algorithms · Design & Analysis of Algorithms",
        "Machine Learning · Deep Learning · High Performance Computing",
        "Database Management Systems · Theory of Computation",
        "Operating Systems · System Programming · Computer Networks & Security",
        "Software Engineering · Software Testing & Quality Assurance",
        "Web Technology · Cloud Computing · Internet of Things",
        "Artificial Intelligence · Data Science & Big Data Analytics",
        "Blockchain · Cyber Security & Digital Forensics · Software Defined Networks",
        "Business Intelligence · Social Media Analytics",
        "Discrete Mathematics · Engineering Mathematics III",
        "Microprocessor · Digital Electronics & Logic Design",
        "OOP · Computer Graphics · Principles of Programming Languages",
      ],
    },
    {
      school: "Sandip Polytechnic (MSBTE)",
      degree: "Diploma, Computer Engineering · 85.37%, First Class with Distinction",
      period: "2019 – 2022",
      place: "Nashik, India",
      notes: [
        "Programming in C · OOP · Java · Advance Java · Python",
        "Data Structures Using C · Software Engineering · Software Testing",
        "Database Management · Operating Systems · Microprocessor",
        "Computer Graphics · Digital Techniques · Basic Electronics",
        "Data Communication & Computer Networks · Advance Computer Networks",
        "Client-Side Scripting · PHP · Mobile Application Development",
        "Applied Mathematics · Basic Science · Emerging Trends · Management",
      ],
    },
  ],

  // Only items with a public source: the third paper on the CV (OAIJSE) waits
  // for a confirmed year and link.
  publications: [
    {
      title: "Black Spot Detection using Android",
      authors: "Patil, P. G., Budhewar, A. S., Joshi, A., Sapkal, K., Meshram, S. and Tejale, T.",
      venue: "IJASRET, 9(3), pp. 104–108",
      year: "2025",
      href: "https://doi.org/10.65521/ijasret.v9i3.2047",
    },
    {
      title: "Sign Language Recognition using Machine Learning",
      authors: "Gaikwad, G., Meshram, S., Jangale, M., Mahajan, D. and Nevkar, K.",
      venue: "IJSDR, 7(5), pp. 485–488",
      year: "2022",
    },
  ],

  certificates: [
    { title: "Cloud Practitioner Essentials assessment, Gold (80%)", issuer: "NASSCOM FutureSkills Prime", year: "2024" },
    { title: "AWS Knowledge: Cloud Essentials training badge", issuer: "AWS Training and Certification", year: "2024" },
    { title: "Machine Learning with AI using Python, internship certificate", issuer: "Knowledge Solutions India", year: "2022" },
    { title: "CCTV Installation and Technician", issuer: "One-month course, examination passed" },
  ],

  languages: [
    { name: "English", level: "Professional working proficiency" },
    { name: "Hindi", level: "First language" },
    { name: "Marathi", level: "Spoken" },
  ],

  // Evidence only: each item is used in a project, a role or the MSc.
  skills: [
    {
      label: "Languages & Tools",
      items: ["Python", "TypeScript", "JavaScript", "SQL", "Git", "GitHub Actions", "Docker", "pytest", "Jest", "Claude Code", "Codex"],
    },
    {
      label: "Backend & Frameworks",
      items: ["FastAPI", "Django", "Django REST Framework", "Flask", "React", "React Native", "Expo", "Next.js", "TailwindCSS", "REST APIs"],
    },
    {
      label: "Data Science & ML",
      items: ["scikit-learn", "pandas", "NumPy", "matplotlib", "SHAP", "River", "TensorFlow", "Keras", "OpenCV", "MediaPipe"],
    },
    {
      label: "NLP & LLMs",
      items: ["VADER", "Gensim", "FinBERT", "NetworkX", "LangChain", "Ollama"],
    },
    {
      label: "Data & Databases",
      items: ["PostgreSQL", "pgvector", "Firebase", "MySQL", "MongoDB", "Spark SQL", "Databricks", "Tableau"],
    },
    {
      label: "Methods",
      items: ["Feature engineering", "Model evaluation", "Out-of-time validation", "Drift detection", "Bootstrap & permutation tests", "Clustering", "KPI design", "Market research", "Client presentation", "Technical writing"],
    },
  ],

  // Equalised cards: no `featured`, no `kind`, no `year`. Just title, blurb, stack, href, optional highlights and status.
  projects: [
    {
      // Numbered 00: current work, ahead of the shipped 01—17 series (whose
      // case studies are a self-contained "NN / 17" set).
      n: "00",
      title: "Identifying feature drift using variable importance and MCR",
      domain: "ML",
      status: "MSc 2026",
      blurb:
        "MSc dissertation, University of Nottingham, supervised by Professor Gavin Smith. Tests whether a change in how a model uses its features can warn of concept drift before its accuracy drops.",
      highlights: [
        "Refitted SHAP importance alarmed 7 windows before accuracy degraded, on a 200,000-instance stream",
        "Tied DDM and came ahead of ADWIN; frozen-model signals stayed silent, as predicted",
        "Bootstrap null bands, a persistence rule and permutation negative controls on every signal",
      ],
      stack: ["Python", "scikit-learn", "SHAP", "River"],
      href: "https://github.com/shreyuu/UoN-Business-Analytics/tree/main/Dissertation",
      caseStudy: "case-studies/feature-drift-mcr.html",
    },
    {
      n: "01",
      title: "ZenSpend",
      domain: "LLM",
      status: "Prototype",
      blurb:
        "Local-first expense logger. Natural-language entry and semantic search run on a local LLM (phi3:mini via Ollama), with LangChain tools and pgvector memory, so financial data stays on the machine.",
      highlights: [
        "Local LLM via Ollama: no third-party API",
        "Semantic search over expenses with pgvector",
        "SQL path for totals planned, not yet built",
      ],
      stack: ["FastAPI", "LangChain", "pgvector", "Ollama", "React", "Tailwind"],
      href: "https://github.com/shreyuu/ZenSpend",
      caseStudy: "case-studies/zenspend.html",
    },
    {
      n: "02",
      title: "FENgine",
      domain: "Vision",
      status: "Prototype",
      blurb:
        "Turns a chess-board photo into a FEN string. OpenCV finds the board and warps it into 64 cells, a Keras classifier labels each cell, and a React page lets you correct any square.",
      highlights: [
        "Board detection and perspective warp with OpenCV",
        "Keras piece classifier: 12 pieces plus empty",
        "Accuracy not yet measured: training code still to add",
      ],
      stack: ["FastAPI", "OpenCV", "Keras", "TensorFlow", "React"],
      href: "https://github.com/shreyuu/FENgine",
      caseStudy: "case-studies/fengine.html",
    },
    {
      n: "03",
      title: "FinCast AI",
      domain: "ML",
      status: "Prototype",
      blurb:
        "Market-analysis prototype: an RBF SVR 7-day price forecast, FinBERT news sentiment and RSI-based Buy/Sell/Hold/Avoid signals, served by FastAPI to a React dashboard.",
      highlights: [
        "FinBERT sentiment on news headlines",
        "SVR 7-day price forecast",
        "EMA, MACD, Bollinger Band and OBV charts",
        "Separate Node.js/TypeScript account service on MySQL, with bcrypt-hashed passwords",
      ],
      stack: ["FastAPI", "React", "TypeScript", "scikit-learn", "FinBERT", "MySQL"],
      href: "https://github.com/shreyuu/FinCastAI",
      caseStudy: "case-studies/fincast-ai.html",
    },
    {
      n: "04",
      title: "BFSI Sentiment Analysis",
      domain: "ML",
      blurb:
        "Hackathon NLP project classifying banking and insurance headlines as positive, negative or neutral. Classical models and voting and stacking ensembles compared on one split.",
      highlights: [
        "Best accuracy 0.77 (XGBoost); soft voting 0.767",
        "Macro-F1 about 0.60–0.65 on a 728-row test split",
        "TF-IDF and n-gram features with domain-specific stopwords",
      ],
      stack: ["Python", "scikit-learn", "XGBoost", "LightGBM", "Pandas"],
      href: "https://github.com/shreyuu/BFSI-NLP-Hackathon",
      caseStudy: "case-studies/bfsi-sentiment.html",
    },
    {
      n: "05",
      title: "Retail Customer Segmentation",
      domain: "Data",
      blurb:
        "Clustered 3,000 retail customers from six months of loyalty-card data into five interpretable segments — Core Grocery, Tobacco Convenience, Cashpoint Users, Drinks & Tobacco, Lottery-Focused.",
      highlights: [
        "Behavioural features from basket + line-item data",
        "Winsorisation, log-transform, RobustScaler, PCA",
        "K-Means with silhouette and elbow validation, stability checked with the Adjusted Rand Index",
        "Segments profiled from 1,824 down to 37 customers",
      ],
      stack: ["Python", "Pandas", "scikit-learn", "PCA", "K-Means", "Matplotlib"],
      href: "https://github.com/shreyuu/retail-customer-segmentation",
      caseStudy: "case-studies/retail-segmentation.html",
    },
    {
      n: "06",
      title: "FoodCorp Store KPI Analysis",
      domain: "Data",
      blurb:
        "Customer-focused KPI study comparing four UK retail stores. SQL views, Databricks notebooks, and Tableau dashboards measuring acquisition, retention, revenue, and growth — recommending London Leadenhall Street for further investment.",
      highlights: [
        "SQL KPI views on Databricks",
        "Tableau dashboards across four stores",
        "Consistently highest repeat-purchase rate at London Leadenhall Street",
      ],
      stack: ["SQL", "Databricks", "Tableau", "Python", "Pandas"],
      href: "https://github.com/shreyuu/foodcorp-store-kpi-analysis",
      caseStudy: "case-studies/foodcorp-kpi.html",
    },
    {
      n: "07",
      title: "Business Risk Prediction Pipeline",
      domain: "ML",
      blurb:
        "Full predictive-analytics workflow for a Foundational Business Analytics module: data prep, exploratory analysis, model training, calibration, and explainable decision-tree visualisation.",
      highlights: [
        "Preprocessing + modelling pipeline saved end-to-end",
        "Calibrated final pipeline for honest probabilities",
        "Six models compared with cross-validation, including a majority-class baseline",
        "Call duration excluded to prevent target leakage",
        "Decision-tree visualisation for stakeholder explanation",
      ],
      stack: ["Python", "scikit-learn", "Pandas", "Matplotlib", "Joblib"],
      href: "https://github.com/shreyuu/business-risk-prediction-pipeline",
      caseStudy: "case-studies/business-risk-pipeline.html",
    },
    {
      n: "08",
      title: "Bluesky Brand Intelligence",
      domain: "Data",
      blurb:
        "Comparative analytics of Wired vs The Verge on Bluesky: collection, cleaning, sentiment, LDA topic modelling, keyword networks, micro-influencer scoring, and a brand perceptual map.",
      highlights: [
        "Seven-stage notebook pipeline, end-to-end",
        "2,731 posts, scored with VADER sentiment",
        "LDA topic models chosen by coherence + keyword network centrality",
        "Micro-influencer scoring + perceptual map",
      ],
      stack: ["Python", "VADER", "NLTK", "Gensim", "NetworkX", "scikit-learn", "Matplotlib"],
      href: "https://github.com/shreyuu/bluesky-brand-intelligence",
      caseStudy: "case-studies/bluesky-brand-intelligence.html",
    },
    {
      n: "09",
      title: "Accident Black Spot Detection",
      domain: "App",
      status: "2026 rebuild",
      blurb:
        "My published BE road-safety project, rebuilt as a full system: an Expo app with proximity warnings, incident reports and SOS, a Next.js moderation dashboard and a FastAPI analytics service on Firebase. Analytics only propose black spots; an administrator publishes every warning.",
      highlights: [
        "About 1,554 automated tests across five suites",
        "DBSCAN clustering (haversine, 150 m) and an ECLAT miner cross-checked against FP-Growth",
        "Firestore rules enforce no location history, no self-moderation and a log of every privileged action",
        "Original 2025 Android app, team of four: I built the Firebase back end and the ECLAT mining",
        "Runs against Firebase emulators; not yet deployed",
      ],
      stack: ["React Native", "Expo", "Next.js", "FastAPI", "Firebase", "TypeScript", "Python"],
      href: "https://github.com/shreyuu/accident-black-spot-detection",
      caseStudy: "case-studies/accident-black-spot.html",
    },
    {
      n: "10",
      title: "Brainfarts & Benchmarks",
      domain: "Systems",
      blurb:
        "A public playground of curiosity-driven coding experiments — micro-benchmarks, 'why is this faster?' probes, and one-off scripts that exist purely because the question wouldn't go away.",
      highlights: [
        "Python timeit micro-benchmarks",
        "One folder per idea — useful or otherwise",
        "Public-experimenting as a learning loop",
      ],
      stack: ["Python", "Jupyter", "timeit"],
      href: "https://github.com/shreyuu/brainfarts-and-benchmarks",
      caseStudy: "case-studies/brainfarts-and-benchmarks.html",
    },
    {
      n: "11",
      title: "Rubiklog",
      domain: "Vision",
      blurb:
        "A Rubik's Cube timer with computer-vision scramble detection — Django backend, React client, OpenCV pipeline.",
      stack: ["Django", "React", "Postgres", "OpenCV", "TensorFlow"],
      href: "https://github.com/shreyuu/RubikLog",
      caseStudy: "case-studies/rubiklog.html",
    },
    {
      n: "12",
      title: "AmazeBot",
      domain: "LLM",
      blurb:
        "Conversational chatbot wired to Hugging Face Blenderbot with a Django REST backend.",
      stack: ["Django", "React", "HF API", "REST"],
      href: "https://github.com/shreyuu/AmazeBot",
      caseStudy: "case-studies/amazebot.html",
    },
    {
      n: "13",
      title: "DjangoChatify",
      domain: "Systems",
      blurb:
        "Real-time WebSocket chat app — channels, rooms, presence, containerised.",
      stack: ["Django Channels", "React", "WebSockets", "Postgres", "Docker"],
      href: "https://github.com/shreyuu/DjangoChatify",
      caseStudy: "case-studies/djangochatify.html",
    },
    {
      n: "14",
      title: "Hand Gesture Recognition",
      domain: "Vision",
      status: "IJSDR 2022",
      blurb:
        "Real-time hand-sign detection with MediaPipe, audio feedback via gTTS.",
      highlights: [
        "Led a four-person diploma team",
        "TensorFlow/Keras classifier on MediaPipe hand landmarks",
        "Published in IJSDR, 2022",
      ],
      stack: ["Python", "TensorFlow", "MediaPipe", "OpenCV", "gTTS"],
      href: "https://github.com/shreyuu/Hand-Gesture-Recognition",
      caseStudy: "case-studies/hand-gesture-recognition.html",
    },
    {
      n: "15",
      title: "Posture Recognition",
      domain: "Vision",
      blurb:
        "CNN-based sitting/standing detector with a matplotlib evaluation report.",
      stack: ["Python", "TensorFlow", "CNN", "scikit-learn"],
      href: "https://github.com/shreyuu/ml-models",
      caseStudy: "case-studies/posture-recognition.html",
    },
    {
      n: "16",
      title: "Expense Analytics",
      domain: "App",
      blurb:
        "Minimal expense tracker with a MERN-stack core and a focus on usable charts.",
      stack: ["React", "Express", "MongoDB", "Tailwind"],
      href: "https://github.com/shreyuu/expense-analytics-react",
      caseStudy: "case-studies/expense-analytics.html",
    },
    {
      n: "17",
      title: "TempTracker",
      domain: "App",
      blurb:
        "Current-temperature web app backed by OpenWeatherMap.",
      stack: ["Django", "React", "Tailwind", "OWM"],
      href: "https://github.com/shreyuu/TempTracker",
      caseStudy: "case-studies/temptracker.html",
    },
    {
      // No public source: the repository holds submitted coursework.
      n: "18",
      title: "Customer Churn Prediction",
      domain: "ML",
      status: "MSc 2026",
      blurb:
        "MSc coursework predicting customer churn. Spark SQL features over four 14-day windows for 8,314 customers on Databricks, with a tuned random forest validated out of time.",
      highlights: [
        "Test ROC-AUC 0.872 and PR-AUC 0.702, out of time",
        "Threshold chosen for the business case: recall 0.449 to 0.743, F1 0.562 to 0.677",
        "Reliance on visit frequency documented as a limitation",
      ],
      stack: ["Python", "Spark SQL", "Databricks", "scikit-learn"],
    },
    {
      n: "19",
      title: "VASP-N Consultancy Pitch",
      domain: "Data",
      status: "MSc 2026",
      blurb:
        "Five-person MSc group pitch on loyalty personalisation, presented as a consultancy.",
      highlights: [
        "Designed the KPI, technology-stack and data slides",
        "Proposed the project-selection criterion the team adopted",
      ],
      stack: ["KPI design"],
    },
  ],
};
