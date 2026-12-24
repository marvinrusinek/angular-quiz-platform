<h1 align="center">🚀 Angular Quiz & Interview Platform</h1>

<p align="center">
  A full-stack Angular learning and interview-preparation platform featuring topic-based quizzes, timed assessments, performance analytics, targeted practice, and backend-authoritative scoring.
</p>

<p align="center">
  Built with Angular 22, TypeScript, Signals, RxJS, Signal Forms,
  zoneless change detection, and Angular Material, with selective
  NgRx SignalStore adoption for Interview History view state.
  Integrates Node.js/Express and Spring Boot REST APIs with PostgreSQL
  for secure quiz data management and backend-driven assessments.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Angular-22-red" alt="Angular 22">
  <img src="https://img.shields.io/badge/TypeScript-6-blue" alt="TypeScript 6">
  <img src="https://img.shields.io/badge/Spring_Boot-Java_21-6DB33F" alt="Spring Boot with Java 21">
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Node.js-22-43853D" alt="Node.js 22">
  <img src="https://img.shields.io/badge/PWA-Enabled-7549AB" alt="Progressive Web App">
  <img src="https://img.shields.io/badge/Status-Active_Development-brightgreen" alt="Active Development">
</p>

<p align="center">
  <a href="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/frontend-ci.yml">
    <img
      src="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/frontend-ci.yml/badge.svg?branch=main"
      alt="Frontend CI"
    >
  </a>
  <a href="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/backend-node-ci.yml">
    <img
      src="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/backend-node-ci.yml/badge.svg?branch=main"
      alt="Backend Node CI"
    >
  </a>
  <a href="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/backend-spring-ci.yml">
    <img
      src="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/backend-spring-ci.yml/badge.svg?branch=main"
      alt="Backend Spring CI"
    >
  </a>
  <a href="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/cross-runtime-parity.yml">
    <img
      src="https://github.com/marvinrusinek/ng-quiz-platform/actions/workflows/cross-runtime-parity.yml/badge.svg?branch=main"
      alt="Cross-Runtime Parity"
    >
  </a>
</p>

<p align="center">
  <a href="https://marvinrusinek.github.io/ng-quiz-platform/">▶ <strong>Live Demo</strong></a>
  ·
  <a href="#-screenshots">📸 Screenshots</a>
  ·
  <a href="#-core-features">✨ Features</a>
  ·
  <a href="#-architecture-overview">🧭 Architecture</a>
  ·
  <a href="#getting-started">⚙️ Getting Started</a>
</p>

<hr>

<h2>📸 Screenshots</h2>

<p align="center">
  <img src="docs/images/quiz-selection.png" alt="Quiz Selection with catalog statistics, difficulty filter, and quiz cards" width="800">
</p>

<table>
  <tr>
    <td align="center">
      <img src="docs/images/topic-quiz.png" alt="Dependency Injection Topic Quiz with score, question number, and timer" width="450"><br>
      <strong>Topic Quiz</strong>
    </td>
    <td align="center">
      <img src="docs/images/interview-builder.png" alt="Interview Builder with the Mid-Level Angular Developer preset selected, showing its question count, duration, difficulty mix and topics" width="450"><br>
      <strong>Interview Builder</strong>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/mobile-selection.png" alt="Mobile Quiz Selection with filters and responsive quiz cards" width="260"><br>
  <strong>Mobile Quiz Selection</strong>
</p>

<hr>

<h2>🎯 Goal / Purpose</h2>

<p>This project provides an interactive environment for learning, practicing, and assessing modern Angular knowledge through guided Topic Quizzes, timed interview-style assessments, and performance-based practice.</p>

<p>It also serves as a production-oriented full-stack engineering project for applying modern Angular patterns, designing secure frontend/backend boundaries, building reliable assessment workflows, and improving architecture, testing, accessibility, and performance.</p>

<hr>

<h2>✨ Core Features</h2>

<ul>
  <li><strong>Topic Quizzes:</strong> Single- and multiple-answer questions, code snippets, per-question timers, option shuffling, immediate feedback, explanations, and detailed result review.</li>
  <li><strong>Interview Mode:</strong> Configurable mixed-topic assessments with difficulty-based presets, timed sessions, deferred feedback, session recovery, server-side scoring, and protected result retrieval.</li>
  <li><strong>Performance Insights:</strong> Interview History, Interview Readiness, Topic Trends, topic-level performance analysis, progress tracking, and achievements that help users evaluate their knowledge and identify areas for improvement.</li>
  <li><strong>Weak Areas Practice:</strong> Uses previous performance data to identify weaker topics and generate targeted practice opportunities without affecting Interview Mode history.</li>
  <li><strong>Accessible, Responsive Experience:</strong> Angular Material, keyboard navigation, screen reader support tested with Windows Narrator in Chrome, mobile-responsive layouts, dark and light themes, and Progressive Web App support.</li>
  <li><strong>Interview Certificate Claims (Production Rollout Pending):</strong> Implemented email-verified certificate claiming, recovery, and owner notifications using the Node/Express backend and PostgreSQL. Validated through automated browser tests and controlled email-delivery testing. Production enablement remains pending. See the <a href="./docs/runbooks/certificate-claims-runbook.md">certificate claims runbook</a> for implementation details.</li>
</ul>

<hr>

<h2>♿ Accessibility</h2>

<p>
  The Angular Quiz Platform prioritizes accessible and
  inclusive user experiences across Topic Quizzes and
  Interview Mode.
</p>

<ul>
  <li>Keyboard navigation and accessible interactive controls</li>
  <li>Screen reader support with Windows Narrator testing</li>
  <li>Semantic HTML and appropriate ARIA attributes</li>
  <li>Accessible radio groups, checkboxes and dialogs</li>
  <li>Focus management across navigation and dynamic content</li>
  <li>Grouped screen reader announcements for quiz results,
      scores and performance statistics</li>
  <li>Reduced-motion support for GSAP and CSS animations</li>
  <li>Light and dark themes with accessible color contrast</li>
  <li>Responsive layouts across desktop, tablet and mobile</li>
  <li>Automated accessibility regression testing and
      manual screen reader verification</li>
</ul>

<hr>
<h2>🔄 Continuous Integration</h2>

<p>GitHub Actions provides automated verification through four workflows, each scoped to the files it covers:</p>

<ul>
  <li><a href="./.github/workflows/frontend-ci.yml"><strong>Frontend CI</strong></a> — Angular application checks (see below).</li>
  <li><a href="./.github/workflows/backend-node-ci.yml"><strong>Backend Node CI</strong></a> — runs TypeScript checks, Jest tests, and OpenAPI contract validation for the Node/Express API.</li>
  <li><a href="./.github/workflows/backend-spring-ci.yml"><strong>Backend Spring CI</strong></a> — runs <code>./mvnw -B verify</code> for the Spring Boot API: the unit tests plus the PostgreSQL integration tests on disposable Testcontainers databases, then confirms the production Docker image builds. It needs no production database or secrets.</li>
  <li><a href="./.github/workflows/cross-runtime-parity.yml"><strong>Cross-Runtime Parity</strong></a> — checks that the Node/Express and Spring Boot APIs agree on quiz metadata, Topic Quiz receipts and answer checks, the Interview Mode session lifecycle, and HTTP/security behavior, using a disposable PostgreSQL database and synthetic data.</li>
</ul>

<h3>Frontend CI</h3>

<p>The workflow runs on pull requests and pushes to <code>main</code> when relevant frontend files change. It performs TypeScript checks, executes the Jest test suites, builds the Angular application for production, and verifies that the generated artifacts do not expose the private quiz bank.</p>

<p>The workflows perform verification only; production deployment is handled separately.</p>

<hr>

<h2>🧭 Architecture Overview</h2>

<p>The application follows a modular frontend/backend architecture with a clear separation of concerns. Angular container components orchestrate application flow, focused services encapsulate business logic, and reactive state management keeps the UI synchronized with user interactions. Architectural boundaries and dependency checks help maintain a loosely coupled codebase free of circular dependencies.</p>
<p>Topic Quizzes, quiz metadata, and certificate claims are served through a Node/Express REST API, while Interview Mode session workflows are served through a Spring Boot REST API. Both backends connect to a shared PostgreSQL database, hosted on Neon in production, which serves as the authoritative store for quiz content, assessment sessions, submitted answers, server-side results, and issued certificates.</p>
<p>The frontend combines Angular Signals for fine-grained reactive UI state with RxJS for asynchronous data flows, event coordination, and cross-component communication. NgRx SignalStore (@ngrx/signals) is selectively adopted through a component-scoped store for Interview History filtering and derived view state. InterviewHistoryService remains the single source of truth for persisted history, validation, retention, deduplication, and trends.</p>
<p>Correctness-sensitive operations, including answer validation and scoring, remain backend-authoritative, ensuring that answer-bearing quiz data is not bundled with the Angular application.</p>

<h3>High-Level Flow</h3>

<p align="center">
  <img src="docs/architecture-high-level.svg" alt="Angular 22 frontend connects to Node/Express and Spring Boot APIs, both backed by PostgreSQL on Neon." width="600">
</p>

*Interview Mode primarily uses Spring JDBC for persistence, while Spring Data JPA supports quiz metadata access.*

<hr>

<h2>🛠️ Technology Stack</h2>

<ul>
  <li><strong>Frontend:</strong> Angular 22, TypeScript 6</li>
  <li><strong>Reactive State:</strong> Angular Signals, RxJS, NgRx SignalStore (Interview History view state only)</li>
  <li><strong>UI:</strong> Angular Material, SCSS</li>
  <li><strong>Forms:</strong> Reactive Forms, Signal Forms</li>
  <li><strong>HTTP Integration:</strong> Angular HttpClient with Fetch backend (<code>withFetch()</code>) and functional HTTP interceptors (<code>withInterceptors()</code>)</li>
  <li><strong>Topic Quiz REST API:</strong> Node.js 22, Express, TypeScript</li>
  <li><strong>Interview REST API:</strong> Java 21, Spring Boot 4.1.1, Spring JDBC, Spring Data JPA</li>
  <li><strong>Database:</strong> PostgreSQL — Neon-hosted in production</li>
  <li><strong>Security:</strong> Backend-authoritative correctness, strict CSP, CORS allow-list, rate limiting, HMAC-signed attempt receipts</li>
  <li><strong>Testing:</strong> Jest, Playwright, JUnit 5, MockMvc, Testcontainers, API contract-parity testing</li>
  <li><strong>Platform:</strong> Progressive Web App (PWA)</li>
  <li><strong>Hosting:</strong> GitHub Pages, Render, Oracle Cloud Infrastructure, Neon</li>
  <li><strong>Transactional Email:</strong> Postmark HTTPS API for certificate verification, recovery, and owner notifications; optional SMTP support.</li>
</ul>

<hr>

<h2>⚙️ Engineering Highlights</h2>

<ul>
  <li>Modern Angular architecture using standalone components, Signals and zoneless change detection</li>
  <li>Reactive state management using Signals, RxJS and selective NgRx SignalStore adoption</li>
  <li>Signal Forms for dynamic interview configuration</li>
  <li>Feature-based modular architecture with separation of concerns</li>
  <li>Lazy-loaded routes and deferred component rendering</li>
  <li>RESTful API integration with Node.js/Express and Java/Spring Boot backends</li>
  <li>PostgreSQL persistence with database migrations</li>
  <li>Progressive Web App (PWA) with service worker caching and update management</li>
  <li>GSAP animations with reduced-motion support and lifecycle cleanup</li>
  <li>Comprehensive unit, integration and end-to-end testing using Jest and Playwright</li>
  <li>Automated CI verification using GitHub Actions, with separately managed deployment.</li>
  <li>OpenAPI specifications and automated REST API contract validation</li>
  <li>Typed API models, adapters, and runtime DTO validation</li>
  <li>Request correlation IDs and structured backend logging</li>
  <li>Cross-runtime API contract and behavioral parity testing</li>
</ul>

<hr>

<h2>⚡ Performance Optimization</h2>

<ul>
  <li><strong>Lazy loading:</strong> Route-level code splitting and <code>injectAsync()</code> for optional services.</li>
  <li><strong>Intelligent prefetching:</strong> Topic Quiz session prefetching that respects Save-Data and slow connections.</li>
  <li><strong>Efficient rendering:</strong> Angular Signals, zoneless change detection, OnPush and selective <code>@defer</code> usage.</li>
  <li><strong>Animation efficiency:</strong> Lazy-loaded GSAP, reduced-motion support and lifecycle cleanup.</li>
  <li><strong>Offline and repeat-visit performance:</strong> PWA service worker caching.</li>
  <li><strong>Production optimization:</strong> Angular build optimization and tree shaking.</li>
  <li><strong>Image optimization:</strong> Responsive WebP thumbnails, adaptive image sizing, and selective eager and lazy loading.</li>
</ul>

<p>Performance optimizations are adopted selectively to reduce unnecessary initial loading while preserving application behavior and maintainability.</p>

<hr>

<h2>🔒 Security</h2>

<ul>
  <li>Server-side quiz answer validation and scoring</li>
  <li>Protection of correct answers from client-side exposure</li>
  <li>Content Security Policy (CSP) enforcement</li>
  <li>Cross-Origin Resource Sharing (CORS) allowlists</li>
  <li>Parameterized database queries to prevent SQL injection</li>
  <li>Server-side request validation</li>
  <li>Environment-based configuration and secret management</li>
  <li>Secure HTTPS communication</li>
  <li>Cryptographically signed quiz completion receipts</li>
  <li>Secure and idempotent certificate issuance</li>
  <li>Automated security regression testing</li>
</ul>

<hr>
<h2>📁 Project Structure</h2>
<p>The project is organized into an Angular frontend, dedicated Node/Express and Spring Boot APIs, automated end-to-end testing, and deployment infrastructure, with focused service layers and clear separation between application domains.</p>
<pre><code>
ng-quiz-platform/
├── src/                             # Angular 22 frontend
│   ├── app/
│   │   ├── core/                    # App-wide infrastructure: http/ (error interceptor), tokens/ (API base URLs), pwa/ (update service), routing/ (selective Quiz Session prefetch + route specs), feedback/
│   │   ├── features/                # One folder per feature (see below)
│   │   │   ├── quiz-selection/      # Quiz Selection and its dashboard
│   │   │   ├── topic-quiz/
│   │   │   │   ├── introduction/
│   │   │   │   ├── session/         # Question UI, quiz data / state / flow, verdicts, timer
│   │   │   │   └── results/
│   │   │   ├── interview/           # Interview Mode
│   │   │   ├── weak-areas-practice/
│   │   │   ├── certificates/
│   │   │   └── progress/            # Your Progress, scores, achievements
│   │   ├── app.routes.ts            # Route table composed from the feature route files
│   │   └── shared/                  # Feature-independent, reusable code (never imports core or a feature)
│   │       ├── ui/                  # Shared UI: code snippet, keyboard-shortcuts dialog, scroll cue, theme toggle, spinner, intro-exposed-text directive
│   │       ├── services/            # UI services (theme, start spinner), assessment builder
│   │       ├── models/  constants/  data/  utils/  testing/
│   │       ├── tokens/              # Component-scoped tokens
│   │       └── styles/              # Shared SCSS partials
│   ├── architecture/                # Architecture boundary and path-alias tests
│   ├── assets/  icons/              # Static assets and PWA icons
│   └── index.html  main.ts  styles.scss  manifest.webmanifest  ...
│
├── backend/                         # Node/Express API (owns the database migrations)
│   └── src/
│       ├── routes/
│       ├── quiz/
│       ├── interview/
│       ├── certificate/
│       └── db/
│
├── backend-spring/                  # Spring Boot API
│   └── src/
│       ├── main/
│       │   └── java/
│       └── test/
│
├── e2e/                             # Playwright end-to-end tests (playwright.config.ts)
│   └── cert-claim/                  # Certificate-claim suite (its own config: playwright.cert-e2e.config.ts)
├── test-fixtures/                   # Synthetic fixtures (outside backend/ on purpose)
├── deploy/
│   └── oracle/                      # Oracle Cloud deployment
├── docs/
│   ├── runbooks/                    # Deployment and operations runbooks
│   ├── accessibility/               # Accessibility investigations
│   ├── images/                      # README screenshots
│   └── architecture-high-level.*    # System diagram (Mermaid source and SVG)
├── scripts/                         # Dev, staging and verification scripts
├── .github/workflows/               # CI: frontend, Node, Spring, cross-runtime parity
└── package.json  angular.json  tsconfig*.json  ngsw-config.json  render.yaml  ...
</code></pre>

<p>
  Browse the frontend architecture on GitHub:
  <a href="src/app/core"><code>src/app/core</code></a> ·
  <a href="src/app/features"><code>src/app/features</code></a> ·
  <a href="src/app/features/topic-quiz/session"><code>src/app/features/topic-quiz/session</code></a> ·
  <a href="src/app/shared"><code>src/app/shared</code></a> ·
  <a href="src/app/app.routes.ts"><code>src/app/app.routes.ts</code></a>
</p>

<h3>Architecture boundaries</h3>
<p>
  Dependencies point one way: <code>app</code> may use <code>core</code>, <code>features</code> and <code>shared</code>; <code>features</code> may use <code>core</code> and <code>shared</code>; <code>core</code> may use <code>shared</code>; and <code>shared</code> uses nothing above it.
  Code that only one feature uses (its dialogs, directives, services and models) lives in that feature.
  Features do not import each other freely: only these cross-feature dependencies are permitted, and a Jest spec (<code>src/architecture/dependency-boundaries.spec.ts</code>) fails on any other:
</p>
<ul>
  <li><code>results</code> → <code>quiz-session</code>, <code>progress</code></li>
  <li><code>introduction</code> → <code>quiz-session</code></li>
  <li><code>selection</code> → <code>progress</code>, <code>quiz-session</code>, <code>interview</code>, <code>certificates</code>, <code>practice</code></li>
  <li><code>practice</code> → <code>quiz-session</code>, <code>progress</code></li>
  <li><code>certificates</code> → <code>interview</code>, <code>progress</code></li>
  <li><code>progress</code> → <code>interview</code>, <code>practice</code>, <code>results</code></li>
  <li><code>interview</code> → <code>certificates</code>, <code>progress</code></li>
</ul>
<p>
  Some of these pairs depend on each other in both directions (for example <code>progress</code> and <code>interview</code>); that mutual coupling is known and tracked in <code>docs/architecture/architecture-audit-2026-12-19.md</code>.
</p>

<h3>Root files</h3>
<p>The files at the repository root are tooling entry points that Angular, npm, CI or the hosting platforms look for there, so they stay at the root:</p>
<ul>
  <li><code>package.json</code>, <code>package-lock.json</code>, <code>.npmrc</code> — npm scripts and dependencies; <code>.stackblitzrc</code> — StackBlitz start command.</li>
  <li><code>angular.json</code>, <code>tsconfig.json</code> (path aliases), <code>tsconfig.app.json</code>, <code>tsconfig.spec.json</code>, <code>ngsw-config.json</code> (service worker) — Angular build.</li>
  <li><code>jest.config.js</code>, <code>setup-jest.ts</code>, <code>jest.e2e-support.config.js</code> — unit tests for the app and for the e2e support code; <code>playwright.config.ts</code>, <code>playwright.cert-e2e.config.ts</code> — end-to-end suites.</li>
  <li><code>render.yaml</code> — Render deployment blueprint for the Node/Express and Spring Boot APIs; <code>.prettierrc</code> — formatting; <code>.git-blame-ignore-revs</code> — mechanical commits skipped by blame; <code>.gitignore</code> — ignored files.</li>
  <li><code>.vscode/settings.json</code> and the JetBrains Prettier / code-style files in <code>.idea/</code> are the only tracked editor settings; everything else an IDE generates stays local and is ignored.</li>
</ul>

<h3>Conventions</h3>
<ul>
  <li>Component and directive selectors use the <code>aqp-</code> prefix (<code>aqp-quiz-header</code>, <code>[aqpCountUp]</code>); <code>ng generate</code> is configured to follow this, with <code>.component</code> / <code>.service</code> / <code>.directive</code> / <code>.pipe</code> / <code>.interceptor</code> file suffixes (guards use <code>-guard</code>), SCSS, and external templates and tests.</li>
  <li>Path aliases: <code>@core/*</code>, <code>@features/*</code> and <code>@shared/*</code>.</li>
  <li>Formatting: Prettier at 80 columns (<code>.prettierrc</code>) for <code>src/**/*.ts</code> and <code>*.scss</code>; inline template strings and HTML templates are left as written so screen-reader text is never reflowed. The one mechanical reformat commit is listed in <code>.git-blame-ignore-revs</code> (<code>git config blame.ignoreRevsFile .git-blame-ignore-revs</code>; GitHub reads it automatically).</li>
  <li>Architecture boundary tests in <code>src/architecture/</code> keep <code>core</code> and shared code from importing feature code and allow feature-to-feature dependencies only along a documented list.</li>
</ul>

<h3>Abbreviations in file and class names</h3>
<p>The Topic Quiz Session code uses a few short prefixes. Files are renamed only when they move, so these stay as they are:</p>
<ul>
  <li><code>qqc</code> — <code>QuizQuestionComponent</code>, the question page component. <code>qqc-*</code> services are its collaborators, split by job: <code>qqc-orch-*</code> are the orchestrators it delegates to (click, display, explanation, lifecycle, reset, selection, timer, question load), and <code>qqc-ql-*</code> belong to its question loader (<code>fetch</code>, <code>stream</code>, <code>option-build</code>).</li>
  <li><code>soc</code> — <code>SharedOptionComponent</code>, the answer-option list. <code>soc-*</code> services in <code>session/options/engine</code> hold its answer-processing and option-UI logic.</li>
  <li><code>FET</code> — formatted explanation text: the explanation shown in place of the question heading after an answer or a timer expiry.</li>
  <li><code>AOTA</code> — "All of the above" options, which get special last-position and selection handling.</li>
  <li><code>aqp</code> — Angular Quiz Platform, the selector prefix (<code>aqp-quiz-header</code>, <code>[aqpCountUp]</code>).</li>
</ul>

<h3>Feature folders</h3>
<p>Each feature owns its pages, components and services (<code>pages/</code>, <code>components/</code>, <code>services/</code>; Topic Quiz Session also has <code>data/</code>, <code>state/</code>, <code>flow/</code> and <code>options/</code>). Each feature also owns its route file (<code>*.routes.ts</code>) and guards; <code>router/quiz-routing.routes.ts</code> only composes them in the original order. Public URLs and the lazy-loading boundaries are unchanged. Shared models stay in <code>shared/models</code>. The boundary tests keep features from reaching into each other except along a documented list.</p>

<hr>
<h2>⚙️ Getting Started</h2>

<h3>Prerequisites</h3>

<ul>
  <li>Node.js 22 or later</li>
  <li>Angular CLI 22</li>
  <li>Java 21</li>
  <li>PostgreSQL-compatible database access (Neon is used in production)</li>
</ul>

<p>The project uses two backend services: a Node/Express API for Topic Quizzes and a Spring Boot API for Interview Mode. Both services connect to PostgreSQL.</p>

<h3>Installation</h3>

<pre><code>git clone https://github.com/marvinrusinek/ng-quiz-platform.git
cd ng-quiz-platform
npm install</code></pre>

<h3>Database Configuration</h3>

<p>PostgreSQL serves as the authoritative data store for quiz content, interview sessions, submitted answers, and assessment results. Production uses Neon-hosted PostgreSQL.</p>
<p>Before starting the backend services, configure the required database connections and environment variables. Refer to the <a href="./backend/.env.example">Node/Express environment configuration</a> for available settings.</p>
<p>Both backend services require access to PostgreSQL. Keep database credentials, API keys, and application secrets in local environment configuration and never commit sensitive information to source control.</p>

<h3>Run the Topic Quiz API and Angular Frontend</h3>

<p>The Node/Express backend serves Topic Quizzes, quiz metadata, and certificate claim endpoints.</p>

<p>Start the Node/Express API and Angular development server together:</p>

<pre><code>npm run dev</code></pre>

<p>This command starts both development services. The Angular application is available at http://localhost:4200, while the Node/Express API runs on port 3000 by default.</p>

<p>Certificate claim functionality requires additional configuration and is disabled by default.</p>

<h3>Run the Interview API</h3>

<p>Interview Mode is served by the Spring Boot backend. The project includes the Maven Wrapper, so a separate global Maven installation is not required.</p>

<pre><code>cd backend-spring
./mvnw spring-boot:run</code></pre>

<p>On Windows PowerShell:</p>

<pre><code>cd backend-spring
.\mvnw.cmd spring-boot:run</code></pre>

<p>The Spring Boot API runs locally on port <code>8080</code> when using the default development configuration.</p>

<h3>Run the Angular Frontend separately</h3>

<p>If the frontend is not already running through the development command, start it separately with:</p>

<pre><code>ng serve</code></pre>

<p>Open your browser and navigate to:</p>

<pre><code>http://localhost:4200</code></pre>

<p>For full local functionality, ensure the Angular frontend, Node/Express Topic Quiz API, Spring Boot Interview API, and PostgreSQL database are running and correctly configured.</p>
<p>Topic Quizzes require the Node/Express API, while Interview Mode requires the Spring Boot API. Features that depend on unavailable backend services or missing configuration may not function as expected.</p>

<hr>

<h2>🗺️ Roadmap</h2>

<p>Planned improvements focus on maintainability, accessibility, performance, user experience, and advanced Angular development.</p>

<ul>
  <li><strong>Architecture:</strong> Continue decomposing large components and services, reducing coupling, improving type safety, and maintaining zero circular dependencies.</li>
  <li><strong>Accessibility:</strong> Improve Windows Narrator compatibility, keyboard navigation, focus management, and accessible animations.</li>
  <li><strong>UI/UX:</strong> Modernize component layouts, refine responsive designs, and improve visual consistency across the platform.</li>
  <li><strong>Performance:</strong> Optimize application startup, quiz loading, image delivery, rendering, and bundle sizes.</li>
  <li><strong>Interview Analytics:</strong> Expand performance insights, personalized practice recommendations, and persistent historical answer reviews.</li>
  <li><strong>Quiz Content:</strong> Add advanced Angular questions, practical code examples, and real-world scenarios.</li>
  <li><strong>Angular APIs:</strong> Continue adopting modern Angular APIs, Signals, and appropriate reactive state management patterns.</li>
  <li><strong>API Documentation:</strong> Maintain OpenAPI specifications, strengthen API contract validation, and improve developer documentation.</li>
  <li><strong>Backend Architecture:</strong> Refine service boundaries, API Model-Adapter patterns, and evaluate selective microservice opportunities, including dedicated search functionality.</li>
  <li><strong>Quality:</strong> Expand automated accessibility, security, performance, integration, and regression testing.</li>
</ul>

<hr>

## ⭐ Support

<p>If you find this project useful for learning Angular, practicing your skills, or preparing for technical interviews, please give it a ⭐ on GitHub.</p>
<p>Your support helps increase the project's visibility and encourages continued development, new features, and ongoing improvements.</p>
<p>This project continues to evolve, with a focus on modern Angular development, accessibility, interactive assessments, and a better learning experience for the Angular community.</p>

<hr>

<h2>📄 License</h2>
<p>Copyright © 2026 Marvin Rusinek. All rights reserved.</p>
<p>This project is publicly available for educational viewing and portfolio demonstration purposes.</p>
<p>Except as permitted by applicable law or GitHub's Terms of Service, no permission is granted to copy, modify, redistribute, or commercially use the original source code without prior written authorization from the copyright holder.</p>
<p>Third-party dependencies and assets remain subject to their respective licenses.</p>
