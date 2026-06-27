/**
 * ═══════════════════════════════════════════════════════
 *  APP.JS — ResumeAI Visual Overhaul
 *  Particle canvas · Cursor glow · AOS · PDF · Rendering
 * ═══════════════════════════════════════════════════════
 */

// ─── PDF.js ──────────────────────────────────────────────────────────────────
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// ─── PARTICLE CANVAS ─────────────────────────────────────────────────────────
(function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function Particle() {
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.r = Math.random() * 1.5 + .3;
    this.vx = (Math.random() - .5) * .3;
    this.vy = (Math.random() - .5) * .3;
    this.life = Math.random();
    this.maxLife = Math.random() * 200 + 100;
    this.frame = 0;
    const cols = ['167,139,250','56,189,248','52,211,153','251,191,36'];
    this.col = cols[Math.floor(Math.random() * cols.length)];
  }

  Particle.prototype.update = function() {
    this.x += this.vx; this.y += this.vy; this.frame++;
    if (this.frame > this.maxLife || this.x < 0 || this.x > W || this.y < 0 || this.y > H) {
      this.x = Math.random() * W; this.y = Math.random() * H;
      this.frame = 0;
    }
  };

  Particle.prototype.draw = function() {
    const alpha = Math.sin((this.frame / this.maxLife) * Math.PI) * .6;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${this.col},${alpha})`;
    ctx.fill();
  };

  function init() {
    resize();
    particles = Array.from({ length: 120 }, () => new Particle());
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    // Draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(167,139,250,${(1 - dist/100) * .06})`;
          ctx.lineWidth = .5;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  init();
  loop();
})();

// ─── CURSOR GLOW ─────────────────────────────────────────────────────────────
(function initCursor() {
  const glow = document.getElementById('cursor-glow');
  if (!glow) return;
  document.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
  });
})();

// ─── SIMPLE AOS (Animate on Scroll) ──────────────────────────────────────────
(function initAOS() {
  const style = document.createElement('style');
  style.textContent = `
    [data-aos] { opacity: 0; transform: translateY(24px); transition: opacity .6s ease, transform .6s ease; }
    [data-aos].aos-visible { opacity: 1; transform: none; }
  `;
  document.head.appendChild(style);

  function check() {
    document.querySelectorAll('[data-aos]').forEach(el => {
      const delay = parseInt(el.dataset.aosDelay || 0);
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 60) {
        setTimeout(() => el.classList.add('aos-visible'), delay);
      }
    });
  }
  window.addEventListener('scroll', check, { passive: true });
  setTimeout(check, 200);
})();

// ─── NAV ACTIVE STATES ────────────────────────────────────────────────────────
function updateNavActive(pageId) {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageId);
  });
}

// ─── NAVIGATION ──────────────────────────────────────────────────────────────
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + pageId).classList.add('active');
  updateNavActive(pageId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  // Re-trigger AOS
  setTimeout(() => {
    document.querySelectorAll('[data-aos]').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 60) el.classList.add('aos-visible');
    });
  }, 100);
}

// ─── PDF HANDLING ─────────────────────────────────────────────────────────────
async function extractTextFromPDF(file) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(it => it.str).join(' ') + '\n';
  }
  return { text: text.trim(), pages: pdf.numPages };
}

async function handlePDFUpload(mode, input) {
  const file = input.files[0];
  if (!file) return;

  const nameEl    = document.getElementById(`pdf-name-${mode}`);
  const previewEl = document.getElementById(`pdf-preview-${mode}`);
  const textareaEl= document.getElementById(`resume-text-${mode}`);
  const uploadEl  = document.getElementById(`upload-area-${mode}`);

  nameEl.textContent = '  ' + file.name;
  textareaEl.value = '⏳ Extracting text from PDF…';
  previewEl.classList.remove('hidden');
  uploadEl.style.display = 'none';

  try {
    const { text, pages } = await extractTextFromPDF(file);
    textareaEl.value = text || 'Could not extract text — please paste manually.';
    const pagesEl = document.getElementById(`pdf-pages-${mode}`);
    if (pagesEl) pagesEl.textContent = `${pages} pages`;
  } catch (e) {
    textareaEl.value = 'Error reading PDF. Please paste your resume text manually.';
  }
}

function clearPDF(mode) {
  document.getElementById(`pdf-preview-${mode}`).classList.add('hidden');
  document.getElementById(`upload-area-${mode}`).style.display = '';
  document.getElementById(`resume-text-${mode}`).value = '';
  document.getElementById(`pdf-upload-${mode}`).value = '';
}

// ─── DRAG & DROP ──────────────────────────────────────────────────────────────
function initDragDrop() {
  const area = document.getElementById('upload-area-job');
  if (!area) return;
  area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('dragging'); });
  area.addEventListener('dragleave', () => area.classList.remove('dragging'));
  area.addEventListener('drop', e => {
    e.preventDefault(); area.classList.remove('dragging');
    const file = e.dataTransfer?.files[0];
    if (file?.type === 'application/pdf') handlePDFUpload('job', { files: [file] });
  });
}

// ─── JOB RECOMMENDATION ──────────────────────────────────────────────────────
function runJobRecommendation() {
  const t1 = document.getElementById('resume-text-job')?.value || '';
  const t2 = document.getElementById('manual-text-job').value  || '';
  const input = (t1 + ' ' + t2).trim();

  if (input.length < 20) { showToast('Please upload a PDF or paste at least 20 characters.', 'warn'); return; }

  const showNLP = document.getElementById('show-nlp-job').checked;
  const { query, results, qVec } = rankDocuments(input, JOB_DATABASE.map(j => ({ ...j })));

  if (showNLP) renderNLPPanel('job', input, query, qVec, results.length);
  else document.getElementById('nlp-panel-job').classList.add('hidden');

  renderJobCards(results);
}

function renderNLPPanel(mode, original, queryProc, qVec, numDocs) {
  const panel = document.getElementById(`nlp-panel-${mode}`);
  const steps = document.getElementById(`nlp-steps-${mode}`);
  panel.classList.remove('hidden');

  const topTF = [...qVec.entries()].sort((a,b)=>b[1]-a[1]).slice(0, 14);
  const termsHtml = topTF.map(([t,v]) =>
    `<span style="color:var(--cyan)">${esc(t)}</span><span style="color:var(--faint)">→${v.toFixed(4)}</span>`
  ).join('  &nbsp; ');

  steps.innerHTML = `
    <div class="nlp-step">
      <div class="nlp-step-label">Step 1 — Lowercasing</div>
      <div class="nlp-step-value">${esc(original.toLowerCase().slice(0, 220))}…</div>
    </div>
    <div class="nlp-step">
      <div class="nlp-step-label">Step 2 — Tokenization (first 30 raw tokens)</div>
      <div class="nlp-step-value">[${queryProc.rawTokens.slice(0,30).map(esc).join(', ')}…]</div>
    </div>
    <div class="nlp-step">
      <div class="nlp-step-label">Step 3 — After Stopword Removal (${queryProc.tokens.length} meaningful tokens)</div>
      <div class="nlp-step-value">[${queryProc.tokens.slice(0,24).map(esc).join(', ')}…]</div>
    </div>
    <div class="nlp-step">
      <div class="nlp-step-label">Step 4 — TF-IDF Top Terms  <small style="color:var(--faint);font-style:normal">(term → weighted score)</small></div>
      <div class="nlp-step-value">${termsHtml}</div>
    </div>
    <div class="nlp-step">
      <div class="nlp-step-label">Step 5 — Cosine Similarity against ${numDocs} job descriptions</div>
      <div class="nlp-step-value" style="color:var(--muted)">sim(A,B) = <span style="color:var(--sky)">dot(A,B)</span> / (<span style="color:var(--violet)">‖A‖</span> × <span style="color:var(--violet)">‖B‖</span>) &nbsp;→&nbsp; Results sorted descending below ↓</div>
    </div>
  `;
}

function renderJobCards(results) {
  const section = document.getElementById('job-results');
  const cards   = document.getElementById('job-cards');
  const badge   = document.getElementById('job-count-badge');

  section.classList.remove('hidden');
  badge.textContent = `${results.length} jobs`;

  cards.innerHTML = results.map((job, i) => {
    const pct = Math.round(job.score * 100);
    const tier = pct >= 40 ? 'high' : pct >= 20 ? 'med' : pct >= 10 ? 'low' : 'vlow';
    const label = pct >= 40 ? '🟢 Strong Match' : pct >= 20 ? '🔵 Good Match' : pct >= 10 ? '🟡 Partial' : '⚫ Low';
    const fillW = Math.min(pct * 1.7, 100);
    const hasQuiz = !!QUIZ_BANK[job.id];
    const safeTitle = job.title.replace(/'/g, "\\'");

    return `<div class="job-card" data-job-id="${esc(job.id)}" style="animation-delay:${i * 60}ms">
      <div class="job-card-rank-stripe stripe-${tier}"></div>
      <div class="job-card-top">
        <div>
          <div class="job-rank-label">#${i+1} of ${results.length}</div>
          <div class="job-title">${esc(job.title)}</div>
          <span class="job-category">${esc(job.category)}</span>
        </div>
        <div class="job-score-block">
          <div class="job-score-pct score-color-${tier}">${pct}%</div>
          <div class="score-sublabel" style="font-size:.72rem;color:var(--faint);margin-top:.15rem">${label}</div>
        </div>
      </div>
      <div class="job-desc">${esc(job.text.replace(/\s+/g,' ').trim().slice(0, 190))}…</div>
      <div class="job-bar-wrap">
        <div class="job-bar-meta">
          <span>Cosine Similarity</span>
          <span>${job.score.toFixed(6)}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill fill-${tier}" style="width:0%" data-w="${fillW}"></div>
        </div>
      </div>
      ${hasQuiz ? `
      <div style="margin-top:1rem;padding-top:.9rem;border-top:1px solid rgba(167,139,250,.1)">
        <div style="font-size:.78rem;color:#64748b;margin-bottom:.55rem">
          🎯 <strong style="color:#a78bfa">Boost your score!</strong> Answer 5 interview questions correctly to earn up to <strong style="color:#fbbf24">+20%</strong> on your match percentage.
        </div>
        <button
          onclick="startQuiz('${esc(job.id)}','${safeTitle}',${pct})"
          style="padding:.55rem 1.2rem;border-radius:10px;border:1.5px solid rgba(167,139,250,.4);background:rgba(167,139,250,.1);color:#a78bfa;font-size:.84rem;font-weight:600;cursor:pointer;transition:all .2s;font-family:inherit;display:inline-flex;align-items:center;gap:.5rem"
          onmouseover="this.style.background='rgba(167,139,250,.2)';this.style.borderColor='rgba(167,139,250,.7)'"
          onmouseout="this.style.background='rgba(167,139,250,.1)';this.style.borderColor='rgba(167,139,250,.4)'"
        >⚡ Take Interview Quiz</button>
      </div>` : ''}
    </div>`;
  }).join('');

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // Animate bars after DOM paint
  requestAnimationFrame(() => setTimeout(() => {
    cards.querySelectorAll('[data-w]').forEach(el => {
      el.style.width = el.dataset.w + '%';
    });
  }, 80));
}
// ─── INTERVIEW QUIZ ENGINE ────────────────────────────────────────────────────

/**
 * Per-job question bank.
 * Each job id maps to an array of { q, options, answer, hint } objects.
 * answer = index into options (0-based).
 */
const QUIZ_BANK = {
  j01: [ // Machine Learning Engineer
    { q:'Which optimizer is most commonly used to train deep neural networks?', options:['Gradient Descent','Adam','Bubble Sort','K-Means'], answer:1, hint:'Adaptive moment estimation.' },
    { q:'What does "overfitting" mean in ML?', options:['Model performs well on training data but poorly on unseen data','Model is too simple to learn anything','Dataset is too small','Loss function is broken'], answer:0, hint:'The model memorises noise.' },
    { q:'Which Python library provides high-level APIs for building neural networks on top of TensorFlow?', options:['NumPy','Keras','Pandas','Matplotlib'], answer:1, hint:'It was merged into TF 2.x.' },
    { q:'What is the purpose of dropout in a neural network?', options:['Speed up training','Reduce overfitting by randomly deactivating neurons','Increase model size','Normalise input data'], answer:1, hint:'Regularisation technique.' },
    { q:'What does "MLOps" stand for?', options:['Machine Learning Operations','Multiple Layer Optimisation','Model Loss Options','Machine Learning Objects'], answer:0, hint:'DevOps applied to ML.' }
  ],
  j02: [ // Data Scientist
    { q:'What does the p-value represent in hypothesis testing?', options:['Probability the null hypothesis is true','Probability of observing results at least as extreme if the null is true','Statistical power','Effect size'], answer:1, hint:'It is NOT the probability the null is true.' },
    { q:'Which pandas method removes duplicate rows?', options:['.dedupe()','-.unique()','drop_duplicates()','remove_dupes()'], answer:2, hint:'Think about dropping rows.' },
    { q:'What type of plot best shows the distribution of a single continuous variable?', options:['Bar chart','Scatter plot','Histogram','Pie chart'], answer:2, hint:'Bins and counts.' },
    { q:'What does A/B testing measure?', options:['Database performance','Whether a change causes a statistically significant difference between two groups','Model accuracy','Network speed'], answer:1, hint:'Experiment with two variants.' },
    { q:'Which algorithm is NOT a clustering technique?', options:['K-Means','DBSCAN','Logistic Regression','Hierarchical Clustering'], answer:2, hint:'One of these is classification.' }
  ],
  j03: [ // Data Analyst
    { q:'In SQL, which clause filters rows AFTER aggregation?', options:['WHERE','FILTER','HAVING','GROUP BY'], answer:2, hint:'Works with GROUP BY.' },
    { q:'What does ETL stand for?', options:['Extract, Transform, Load','Export, Transfer, Link','Evaluate, Test, Launch','Extract, Test, Link'], answer:0, hint:'Classic data pipeline acronym.' },
    { q:'Which Excel function looks up a value in a table by column?', options:['SUMIF','VLOOKUP','INDEX','COUNTIF'], answer:1, hint:'Vertical lookup.' },
    { q:'What is a KPI?', options:['Key Performance Indicator','Kernel Prediction Index','Key Process Integration','Knowledge Platform Interface'], answer:0, hint:'Business metric.' },
    { q:'In Power BI, what language is used to write custom measures?', options:['Python','DAX','SQL','MDX'], answer:1, hint:'Data Analysis Expressions.' }
  ],
  j04: [ // Full Stack Developer
    { q:'What does REST stand for?', options:['Remote Execution State Transfer','Representational State Transfer','Rapid Endpoint Structured Transfer','Real-time Event Streaming Technology'], answer:1, hint:'Architectural style for APIs.' },
    { q:'Which HTTP status code means "Not Found"?', options:['200','301','404','500'], answer:2, hint:'The classic missing page code.' },
    { q:'What is the purpose of JWT?', options:['Styling web pages','Securely transmitting information as a JSON object between parties','Database querying','Server rendering'], answer:1, hint:'JSON Web Token — authentication.' },
    { q:'In React, what hook manages component state?', options:['useEffect','useContext','useState','useRef'], answer:2, hint:'State hook.' },
    { q:'Which command initialises a new Node.js project?', options:['node start','npm init','npx create','node new'], answer:1, hint:'Creates package.json.' }
  ],
  j05: [ // DevOps / Cloud
    { q:'What does CI/CD stand for?', options:['Code Integration / Code Deployment','Continuous Integration / Continuous Delivery','Container Infrastructure / Container Deployment','Cloud Integration / Cloud Delivery'], answer:1, hint:'Automation pipeline for software delivery.' },
    { q:'Which tool is used for Infrastructure as Code (IaC)?', options:['Docker','Kubernetes','Terraform','Jenkins'], answer:2, hint:'HashiCorp product.' },
    { q:'What does Kubernetes do?', options:['Monitors server logs','Orchestrates containerised applications','Provides cloud storage','Manages DNS'], answer:1, hint:'Container orchestration platform.' },
    { q:'Which command shows running containers in Docker?', options:['docker list','docker ps','docker show','docker ls -a'], answer:1, hint:'Process status.' },
    { q:'What is a VPC in AWS?', options:['Virtual Private Cloud','Very Powerful Computing','Virtual Processing Core','Verified Public Container'], answer:0, hint:'Isolated network environment.' }
  ],
  j06: [ // NLP Engineer
    { q:'What does TF-IDF measure?', options:['Network traffic frequency','Importance of a word in a document relative to a corpus','Time frequency in audio','Training frequency in deep learning'], answer:1, hint:'Term Frequency × Inverse Document Frequency.' },
    { q:'What is tokenisation in NLP?', options:['Encrypting text','Breaking text into individual words or subwords','Translating languages','Generating embeddings'], answer:1, hint:'First step of most NLP pipelines.' },
    { q:'Which transformer model was introduced by Google for NLP tasks?', options:['GPT','BERT','LLaMA','Mistral'], answer:1, hint:'Bidirectional Encoder Representations from Transformers.' },
    { q:'What is Named Entity Recognition (NER)?', options:['Naming variables in code','Identifying and classifying named entities (people, places) in text','Recognising neural network errors','A type of encryption'], answer:1, hint:'Extracts entities from text.' },
    { q:'Which library provides pre-trained NLP models and a simple API?', options:['NumPy','Matplotlib','HuggingFace Transformers','OpenCV'], answer:2, hint:'Hub for transformer models.' }
  ],
  j07: [ // Computer Vision
    { q:'What does YOLO stand for in object detection?', options:['You Only Look Once','Your Output Learns Optimally','Yet Another Object Layer Optimiser','You Optimise Layers Once'], answer:0, hint:'Real-time detector by Redmon.' },
    { q:'Which Python library is fundamental for image processing in CV?', options:['Pandas','OpenCV','BeautifulSoup','Flask'], answer:1, hint:'Open Source Computer Vision Library.' },
    { q:'What is image segmentation?', options:['Cropping images','Classifying each pixel into a category','Rotating images','Compressing image files'], answer:1, hint:'Pixel-level classification.' },
    { q:'In a CNN, what does a pooling layer do?', options:['Adds more parameters','Reduces spatial dimensions while retaining important features','Converts to RGB','Applies dropout'], answer:1, hint:'Downsampling operation.' },
    { q:'What is data augmentation in CV?', options:['Adding more GPU RAM','Generating variations of training images (flips, rotations) to improve generalisation','Increasing model layers','Scaling loss values'], answer:1, hint:'Artificially expand dataset.' }
  ],
  j08: [ // Cybersecurity
    { q:'What does SQL injection exploit?', options:['Weak passwords','Unsanitised user input inserted into SQL queries','Open ports','Weak encryption'], answer:1, hint:'Classic OWASP vulnerability.' },
    { q:'What is a man-in-the-middle attack?', options:['Attacking a server directly','Intercepting communication between two parties','A phishing email','DDoS attack'], answer:1, hint:'Intercept and relay.' },
    { q:'What does SIEM stand for?', options:['Secure Internet Event Monitor','Security Information and Event Management','System Intrusion and Event Monitoring','Software Integration Engine Module'], answer:1, hint:'Aggregates security logs.' },
    { q:'Which tool is used for network packet analysis?', options:['Metasploit','Wireshark','Nmap','Burp Suite'], answer:1, hint:'Famous packet sniffer.' },
    { q:'What is the purpose of penetration testing?', options:['Testing internet speed','Simulating attacks to find vulnerabilities before real attackers do','Optimising database queries','Load testing web servers'], answer:1, hint:'Ethical hacking.' }
  ],
  j09: [ // Mobile Developer
    { q:'Which language is primarily used for Android development?', options:['Swift','Kotlin','Dart','Ruby'], answer:1, hint:'Modern Android language.' },
    { q:'What is Flutter?', options:['An iOS-only framework','A cross-platform mobile framework by Google using Dart','A backend framework','A CSS preprocessor'], answer:1, hint:'Google\'s UI toolkit.' },
    { q:'What does APK stand for?', options:['Apple Package Kit','Android Package Kit','Application Permission Key','Automated Process Kit'], answer:1, hint:'Android app file format.' },
    { q:'What is Firebase used for in mobile apps?', options:['UI design','Backend services like auth, database, and push notifications','App store submission','Compiling code'], answer:1, hint:'Google\'s BaaS platform.' },
    { q:'In iOS development, what does SwiftUI provide?', options:['Network requests','Declarative framework for building user interfaces','Database management','Push notification handling'], answer:1, hint:'Apple\'s modern UI framework.' }
  ],
  j10: [ // Business Intelligence
    { q:'What is a star schema in data warehousing?', options:['A star-shaped network topology','A fact table surrounded by dimension tables','A security model','A type of join'], answer:1, hint:'Dimensional modelling pattern.' },
    { q:'What does OLAP stand for?', options:['Online Linear Algorithm Processing','Online Analytical Processing','Object Linking and Protocol','Optimised Load and Process'], answer:1, hint:'Multi-dimensional analysis.' },
    { q:'In DAX, what does CALCULATE() do?', options:['Adds two numbers','Evaluates an expression in a modified filter context','Counts rows','Merges tables'], answer:1, hint:'Most powerful DAX function.' },
    { q:'What is Snowflake in the context of data?', options:['A weather API','A cloud data warehousing platform','A visualisation tool','An ETL tool'], answer:1, hint:'Cloud-native warehouse.' },
    { q:'What is the purpose of an ETL pipeline?', options:['Deploy web apps','Extract data from sources, transform it, and load it into a warehouse','Monitor server health','Generate dashboards'], answer:1, hint:'Data movement and transformation.' }
  ],
  j11: [ // Blockchain
    { q:'What is a smart contract?', options:['A legal PDF document','Self-executing code stored on a blockchain','A type of NFT','A wallet address'], answer:1, hint:'Code that runs on-chain.' },
    { q:'Which language is primarily used to write Ethereum smart contracts?', options:['Python','JavaScript','Solidity','Rust'], answer:2, hint:'Ethereum\'s native language.' },
    { q:'What does DeFi stand for?', options:['Decentralised Finance','Digital File Indexing','Distributed Framework Infrastructure','Deterministic Function Interface'], answer:0, hint:'Finance without banks.' },
    { q:'What is a blockchain "gas fee"?', options:['Energy cost of mining rigs','Fee paid to execute transactions and smart contracts on the network','Monthly subscription','Wallet creation cost'], answer:1, hint:'Computational cost on Ethereum.' },
    { q:'What is an NFT?', options:['A type of cryptocurrency','Non-Fungible Token — a unique digital asset on a blockchain','A DeFi protocol','A consensus algorithm'], answer:1, hint:'Unique, non-interchangeable token.' }
  ],
  j12: [ // UI/UX Designer
    { q:'What is the purpose of wireframing?', options:['Writing code','Creating low-fidelity sketches to plan layout and structure','Generating colour palettes','Writing copy'], answer:1, hint:'Blueprint before visual design.' },
    { q:'What does usability testing measure?', options:['Server performance','How easily real users can complete tasks with a product','Brand perception','Visual aesthetics'], answer:1, hint:'User effectiveness and satisfaction.' },
    { q:'What is a design system?', options:['A project management tool','A reusable collection of components, tokens, and guidelines','An animation library','A prototyping tool'], answer:1, hint:'Single source of design truth.' },
    { q:'In UX, what does "affordance" mean?', options:['The cost of a design tool','The perceived property that suggests how an object should be used','A type of prototype','A usability metric'], answer:1, hint:'Door handle suggests pulling.' },
    { q:'Which principle does WCAG address?', options:['Web coding guidelines','Web Content Accessibility Guidelines','Website colour aesthetics','Web container architecture'], answer:1, hint:'Accessibility standard.' }
  ],
  j13: [ // QA / Test Engineer
    { q:'What is the page object model (POM) in Selenium?', options:['A type of HTML element','A design pattern that separates page locators from test logic','A Selenium configuration file','A browser plugin'], answer:1, hint:'Keeps tests maintainable.' },
    { q:'What does API testing verify?', options:['Visual layout of a page','Business logic, data integrity, and security of application interfaces','Server hardware specs','CSS rendering'], answer:1, hint:'Testing at the service layer.' },
    { q:'What is regression testing?', options:['Testing only new features','Re-testing existing functionality to ensure new changes didn\'t break it','Performance benchmarking','Security scanning'], answer:1, hint:'Safety net for changes.' },
    { q:'What is JMeter used for?', options:['UI automation','Load and performance testing','Database management','Code review'], answer:1, hint:'Apache load testing tool.' },
    { q:'Which Agile ceremony reviews completed work with stakeholders?', options:['Daily standup','Sprint planning','Sprint review','Retrospective'], answer:2, hint:'Demo of completed sprint work.' }
  ],
  j14: [ // Data Engineer
    { q:'What is Apache Kafka used for?', options:['Machine learning model training','High-throughput distributed event streaming and message queuing','Database storage','Web scraping'], answer:1, hint:'Real-time data streaming.' },
    { q:'What does Apache Spark enable?', options:['Mobile app development','Large-scale distributed data processing in memory','UI testing','DNS management'], answer:1, hint:'Fast cluster computing.' },
    { q:'What is Apache Airflow?', options:['A cloud storage service','A workflow orchestration tool for scheduling and monitoring data pipelines','A messaging queue','A BI tool'], answer:1, hint:'DAG-based scheduler.' },
    { q:'What is a data lake vs a data warehouse?', options:['Same thing','A data lake stores raw unstructured data; a warehouse stores structured processed data','A warehouse is cheaper','A data lake is faster'], answer:1, hint:'Raw vs curated.' },
    { q:'What does partitioning do in big data systems?', options:['Encrypts data','Divides data into smaller chunks by a key for faster querying','Compresses files','Backs up data'], answer:1, hint:'Improves query performance.' }
  ],
  j15: [ // Backend Developer
    { q:'What is a REST API?', options:['A database engine','An architectural style for networked applications using HTTP methods','A frontend framework','A caching system'], answer:1, hint:'Stateless client-server communication.' },
    { q:'What does Docker containerisation solve?', options:['Slow internet','Inconsistent environments across development, staging and production','Database slowness','UI rendering issues'], answer:1, hint:'It works on my machine — solved.' },
    { q:'What is the purpose of Redis?', options:['SQL database','In-memory data structure store used for caching and message brokering','Version control','API gateway'], answer:1, hint:'Super-fast in-memory store.' },
    { q:'What does OAuth 2.0 provide?', options:['Data encryption','A framework for authorisation allowing third-party access to resources','Database migrations','Load balancing'], answer:1, hint:'Delegated authorisation.' },
    { q:'What is a microservices architecture?', options:['One large application handling everything','An approach where an application is composed of small independent services','A type of database','A UI pattern'], answer:1, hint:'Opposite of monolith.' }
  ]
};

// ─── QUIZ STATE ───────────────────────────────────────────────────────────────
let quizState = null;

function startQuiz(jobId, jobTitle, baseScore) {
  const questions = QUIZ_BANK[jobId];
  if (!questions) { showToast('No quiz available for this job yet.', 'warn'); return; }

  quizState = {
    jobId, jobTitle, baseScore,
    questions,
    current: 0,
    correct: 0,
    answered: [],   // { chosen, correct }
    bonus: 0
  };

  renderQuizModal();
}

function renderQuizModal() {
  // Remove existing modal
  const existing = document.getElementById('quiz-modal');
  if (existing) existing.remove();

  const { questions, current, jobTitle, baseScore, correct, answered } = quizState;
  const q = questions[current];
  const total = questions.length;
  const progress = Math.round((current / total) * 100);

  const modal = document.createElement('div');
  modal.id = 'quiz-modal';
  modal.style.cssText = `
    position:fixed;inset:0;z-index:10000;
    background:rgba(5,10,24,.85);backdrop-filter:blur(12px);
    display:flex;align-items:center;justify-content:center;
    padding:1rem;animation:quizFadeIn .3s ease;
  `;

  const optionsHtml = q.options.map((opt, i) => `
    <button class="quiz-opt" onclick="answerQuiz(${i})" style="
      width:100%;text-align:left;padding:.85rem 1.1rem;border-radius:10px;
      border:1.5px solid rgba(167,139,250,.2);background:rgba(167,139,250,.05);
      color:#e2e8f0;font-size:.92rem;cursor:pointer;margin:.35rem 0;
      transition:all .2s;font-family:inherit;
    "
    onmouseover="this.style.borderColor='rgba(167,139,250,.6)';this.style.background='rgba(167,139,250,.12)'"
    onmouseout="this.style.borderColor='rgba(167,139,250,.2)';this.style.background='rgba(167,139,250,.05)'"
    >
      <span style="color:var(--violet,#a78bfa);font-weight:600;margin-right:.6rem">${String.fromCharCode(65+i)}.</span>${esc(opt)}
    </button>
  `).join('');

  modal.innerHTML = `
    <style>
      @keyframes quizFadeIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
      @keyframes quizCorrect{0%{background:rgba(52,211,153,.15)}100%{background:transparent}}
      @keyframes quizWrong{0%{background:rgba(248,113,113,.15)}100%{background:transparent}}
    </style>
    <div style="
      background:linear-gradient(135deg,rgba(15,21,38,.98),rgba(20,28,50,.98));
      border:1px solid rgba(167,139,250,.25);border-radius:20px;
      max-width:580px;width:100%;padding:2rem;
      box-shadow:0 25px 80px rgba(0,0,0,.6),0 0 60px rgba(167,139,250,.08);
    ">
      <!-- Header -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1.4rem">
        <div>
          <div style="font-size:.72rem;letter-spacing:.1em;color:#a78bfa;text-transform:uppercase;margin-bottom:.3rem">🎯 Interview Round — ${esc(jobTitle)}</div>
          <div style="font-size:.85rem;color:#64748b">Question ${current+1} of ${total} &nbsp;·&nbsp; Base match: <span style="color:#34d399;font-weight:600">${baseScore}%</span></div>
        </div>
        <button onclick="closeQuiz()" style="
          background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.3);
          color:#f87171;border-radius:8px;padding:.3rem .7rem;cursor:pointer;font-size:.82rem;
          font-family:inherit;transition:all .2s;
        " onmouseover="this.style.background='rgba(248,113,113,.22)'" onmouseout="this.style.background='rgba(248,113,113,.12)'">✕ Quit</button>
      </div>

      <!-- Progress bar -->
      <div style="background:rgba(255,255,255,.07);border-radius:100px;height:5px;margin-bottom:1.6rem;overflow:hidden">
        <div style="width:${progress}%;height:100%;background:linear-gradient(90deg,#a78bfa,#38bdf8);border-radius:100px;transition:width .4s ease"></div>
      </div>

      <!-- Question -->
      <div id="quiz-question-box" style="
        background:rgba(167,139,250,.06);border:1px solid rgba(167,139,250,.15);
        border-radius:14px;padding:1.2rem 1.4rem;margin-bottom:1.2rem;
      ">
        <div style="font-size:1.05rem;color:#f1f5f9;font-weight:500;line-height:1.5">${esc(q.q)}</div>
      </div>

      <!-- Options -->
      <div id="quiz-options">${optionsHtml}</div>

      <!-- Hint -->
      <div style="margin-top:1rem;font-size:.78rem;color:#475569;font-style:italic">💡 Hint: ${esc(q.hint)}</div>

      <!-- Score tally -->
      <div style="margin-top:1.2rem;padding:.7rem 1rem;background:rgba(56,189,248,.06);border-radius:10px;border:1px solid rgba(56,189,248,.12);font-size:.82rem;color:#64748b;display:flex;gap:1.5rem">
        <span>✅ Correct: <strong style="color:#34d399">${correct}</strong></span>
        <span>❌ Wrong: <strong style="color:#f87171">${current - correct}</strong></span>
        <span>⚡ Bonus so far: <strong style="color:#fbbf24">+${Math.round(quizState.bonus)}%</strong></span>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
}

function answerQuiz(chosen) {
  const { questions, current } = quizState;
  const q = questions[current];
  const isCorrect = chosen === q.answer;

  // Lock buttons, show feedback
  const optBtns = document.querySelectorAll('.quiz-opt');
  optBtns.forEach((btn, i) => {
    btn.disabled = true;
    btn.onmouseover = null; btn.onmouseout = null;
    if (i === q.answer) {
      btn.style.borderColor = '#34d399';
      btn.style.background = 'rgba(52,211,153,.15)';
      btn.style.color = '#34d399';
    } else if (i === chosen && !isCorrect) {
      btn.style.borderColor = '#f87171';
      btn.style.background = 'rgba(248,113,113,.15)';
      btn.style.color = '#f87171';
    }
  });

  // Update state
  quizState.answered.push({ chosen, correct: isCorrect });
  if (isCorrect) {
    quizState.correct++;
    quizState.bonus += 4; // +4% per correct answer (5 questions max = +20%)
  }

  // Show feedback toast briefly
  showToast(isCorrect ? '✅ Correct! +4% to your match score' : `❌ Correct answer: ${q.options[q.answer]}`, isCorrect ? 'info' : 'warn');

  // Advance after a short pause
  setTimeout(() => {
    quizState.current++;
    if (quizState.current >= questions.length) {
      showQuizResult();
    } else {
      renderQuizModal();
    }
  }, 1400);
}

function showQuizResult() {
  const { jobTitle, baseScore, correct, questions, bonus } = quizState;
  const total = questions.length;
  const finalScore = Math.min(Math.round(baseScore + bonus), 100);
  const pct = Math.round((correct / total) * 100);

  const existing = document.getElementById('quiz-modal');
  if (existing) existing.remove();

  const grade = pct >= 80 ? { label:'Excellent!', col:'#34d399', ico:'🏆' }
              : pct >= 60 ? { label:'Good job!', col:'#38bdf8', ico:'🎯' }
              : pct >= 40 ? { label:'Keep practicing!', col:'#fbbf24', ico:'📚' }
              : { label:'Needs improvement', col:'#f87171', ico:'💪' };

  const modal = document.createElement('div');
  modal.id = 'quiz-modal';
  modal.style.cssText = `
    position:fixed;inset:0;z-index:10000;
    background:rgba(5,10,24,.85);backdrop-filter:blur(12px);
    display:flex;align-items:center;justify-content:center;
    padding:1rem;animation:quizFadeIn .3s ease;
  `;

  modal.innerHTML = `
    <div style="
      background:linear-gradient(135deg,rgba(15,21,38,.98),rgba(20,28,50,.98));
      border:1px solid rgba(167,139,250,.25);border-radius:20px;
      max-width:500px;width:100%;padding:2.2rem;text-align:center;
      box-shadow:0 25px 80px rgba(0,0,0,.6),0 0 60px rgba(167,139,250,.1);
    ">
      <div style="font-size:3rem;margin-bottom:.5rem">${grade.ico}</div>
      <div style="font-size:1.6rem;font-weight:700;color:${grade.col};margin-bottom:.3rem">${grade.label}</div>
      <div style="font-size:.88rem;color:#64748b;margin-bottom:1.8rem">Interview round completed for <strong style="color:#e2e8f0">${esc(jobTitle)}</strong></div>

      <!-- Score comparison -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.8rem">
        <div style="background:rgba(167,139,250,.08);border:1px solid rgba(167,139,250,.2);border-radius:14px;padding:1.2rem">
          <div style="font-size:.72rem;color:#64748b;text-transform:uppercase;letter-spacing:.08em;margin-bottom:.4rem">Base Match</div>
          <div style="font-size:2.2rem;font-weight:800;color:#a78bfa">${baseScore}%</div>
        </div>
        <div style="background:rgba(52,211,153,.08);border:1px solid rgba(52,211,153,.25);border-radius:14px;padding:1.2rem">
          <div style="font-size:.72rem;color:#64748b;text-transform:uppercase;letter-spacing:.08em;margin-bottom:.4rem">Final Score</div>
          <div style="font-size:2.2rem;font-weight:800;color:#34d399">${finalScore}%</div>
        </div>
      </div>

      <!-- Progress bar -->
      <div style="background:rgba(255,255,255,.07);border-radius:100px;height:8px;margin-bottom:.5rem;overflow:hidden">
        <div style="width:${finalScore}%;height:100%;background:linear-gradient(90deg,#a78bfa,#34d399);border-radius:100px;transition:width 1s ease"></div>
      </div>
      <div style="font-size:.82rem;color:#64748b;margin-bottom:1.6rem">
        ${correct}/${total} correct &nbsp;·&nbsp; <span style="color:#fbbf24">+${Math.round(bonus)}% bonus</span> added to your match
      </div>

      <!-- Breakdown -->
      <div style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;margin-bottom:1.8rem">
        ${quizState.answered.map((a,i) => `
          <div style="
            width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;
            font-size:.8rem;font-weight:700;
            background:${a.correct?'rgba(52,211,153,.2)':'rgba(248,113,113,.2)'};
            border:2px solid ${a.correct?'#34d399':'#f87171'};
            color:${a.correct?'#34d399':'#f87171'};
          " title="Q${i+1}">${a.correct?'✓':'✗'}</div>
        `).join('')}
      </div>

      <button onclick="closeQuiz();updateJobCardScore('${quizState.jobId}',${finalScore})" style="
        width:100%;padding:.9rem;border-radius:12px;border:none;cursor:pointer;
        background:linear-gradient(135deg,#a78bfa,#38bdf8);
        color:#fff;font-weight:700;font-size:1rem;font-family:inherit;
        transition:opacity .2s;
      " onmouseover="this.style.opacity='.85'" onmouseout="this.style.opacity='1'">
        ✓ Save Score & Close
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  // Animate bar
  requestAnimationFrame(() => setTimeout(() => {
    const bar = modal.querySelector('[style*="transition:width 1s"]');
    if (bar) bar.style.width = finalScore + '%';
  }, 100));
}

function closeQuiz() {
  const modal = document.getElementById('quiz-modal');
  if (modal) modal.remove();
  quizState = null;
}

function updateJobCardScore(jobId, finalScore) {
  // Update the card's displayed percentage to reflect quiz bonus
  const card = document.querySelector(`[data-job-id="${jobId}"]`);
  if (!card) return;

  const tier = finalScore >= 40 ? 'high' : finalScore >= 20 ? 'med' : finalScore >= 10 ? 'low' : 'vlow';
  const label = finalScore >= 40 ? '🟢 Strong Match' : finalScore >= 20 ? '🔵 Good Match' : finalScore >= 10 ? '🟡 Partial' : '⚫ Low';

  const pctEl = card.querySelector('.job-score-pct');
  const labelEl = card.querySelector('[class*="score-color"]');
  if (pctEl) { pctEl.textContent = finalScore + '%'; pctEl.className = `job-score-pct score-color-${tier}`; }

  const subLabel = card.querySelector('.score-sublabel');
  if (subLabel) subLabel.textContent = label;

  const fillEl = card.querySelector('.bar-fill');
  if (fillEl) {
    fillEl.className = `bar-fill fill-${tier}`;
    fillEl.style.width = Math.min(finalScore * 1.7, 100) + '%';
  }

  // Add a "quiz done" badge to the card
  const existingBadge = card.querySelector('.quiz-done-badge');
  if (!existingBadge) {
    const badge = document.createElement('div');
    badge.className = 'quiz-done-badge';
    badge.style.cssText = `
      margin-top:.6rem;padding:.35rem .8rem;border-radius:100px;
      background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.3);
      color:#34d399;font-size:.76rem;font-weight:600;display:inline-flex;align-items:center;gap:.4rem;
    `;
    badge.innerHTML = '✅ Interview Completed &nbsp;·&nbsp; Score updated with quiz bonus';
    card.appendChild(badge);
  }

  showToast(`Score updated to ${finalScore}% for ${quizState?.jobTitle || 'this job'}!`, 'info');
  quizState = null;
}

// ─── STUDENT RANKING ─────────────────────────────────────────────────────────
function runStudentRanking() {
  const roleInput = document.getElementById('role-input').value.trim();
  if (!roleInput) { showToast('Please select or enter a job role.', 'warn'); return; }

  let roleText = ROLE_DATABASE[roleInput] || '';
  if (!roleText) {
    const key = Object.keys(ROLE_DATABASE).find(k =>
      k.toLowerCase().includes(roleInput.toLowerCase()) ||
      roleInput.toLowerCase().includes(k.toLowerCase())
    );
    roleText = key ? ROLE_DATABASE[key] : roleInput;
  }

  const showNLP = document.getElementById('show-nlp-rank').checked;
  const { query, results, qVec } = rankDocuments(roleText, STUDENT_DATABASE);

  if (showNLP) renderNLPPanel('rank', roleText, query, qVec, results.length);
  else document.getElementById('nlp-panel-rank').classList.add('hidden');

  renderRankCards(results, roleInput);
}

function renderRankCards(results, roleName) {
  const section = document.getElementById('rank-results');
  const grid    = document.getElementById('rank-cards-grid');
  const badge   = document.getElementById('role-display-badge');

  section.classList.remove('hidden');
  badge.textContent = roleName;

  grid.innerHTML = results.map((s, i) => {
    const rank = i + 1;
    const pct  = Math.round(s.score * 100);
    const tier = pct >= 40 ? 'high' : pct >= 20 ? 'med' : pct >= 10 ? 'low' : 'vlow';
    const medalClass = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    const topWords = s.proc?.tokens?.slice(0, 7).join(' · ') || '';
    const fillW = Math.min(pct * 1.7, 100);

    return `<div class="rank-card" style="animation-delay:${i * 50}ms">
      <div class="rank-medal ${medalClass}">${medal}</div>
      <div class="rank-body">
        <div class="rank-name">${esc(s.name)}</div>
        <div class="rank-skills">${esc(topWords)}</div>
      </div>
      <div class="rank-score-col">
        <div class="rank-pill pill-${tier}">${pct}%</div>
        <div class="rank-mini-bar">
          <div class="rank-mini-fill fill-${tier}" style="width:0%" data-w="${fillW}"></div>
        </div>
      </div>
    </div>`;
  }).join('');

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  requestAnimationFrame(() => setTimeout(() => {
    grid.querySelectorAll('[data-w]').forEach(el => {
      el.style.width = el.dataset.w + '%';
    });
  }, 80));
}

// ─── ROLE CHIPS ───────────────────────────────────────────────────────────────
function initRoleChips() {
  const container = document.getElementById('role-chips');
  const input     = document.getElementById('role-input');
  if (!container || !input) return;

  ROLE_SUGGESTIONS.forEach(role => {
    const chip = document.createElement('button');
    chip.className = 'role-chip';
    chip.textContent = role;
    chip.type = 'button';
    chip.onclick = () => {
      container.querySelectorAll('.role-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      input.value = role;
    };
    container.appendChild(chip);
  });
}

// ─── TOAST ───────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info') {
  const t = document.createElement('div');
  t.style.cssText = `
    position:fixed;bottom:2rem;right:2rem;z-index:9999;
    background:rgba(15,21,38,.95);border:1px solid ${type==='warn'?'rgba(251,191,36,.4)':'rgba(167,139,250,.4)'};
    color:${type==='warn'?'#fbbf24':'#a78bfa'};
    padding:.75rem 1.2rem;border-radius:10px;font-size:.88rem;font-weight:500;
    backdrop-filter:blur(20px);max-width:320px;
    animation:toastIn .3s ease;
  `;
  const style = document.createElement('style');
  style.textContent = '@keyframes toastIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}';
  document.head.appendChild(style);
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ─── UTILS ───────────────────────────────────────────────────────────────────
function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initRoleChips();
  initDragDrop();
  updateNavActive('home');
});
