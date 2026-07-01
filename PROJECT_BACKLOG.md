# Project Backlog: AI Job Application Helper Chrome Extension

This document outlines the detailed, step-by-step tickets required to build the AI Job Application Helper Chrome Extension. The architecture is designed as a Manifest V3 extension leveraging a persistent **Side Panel** for the user interface, **Content Scripts** for site scraping (LinkedIn & Indeed), and **Gemini API** / **Chrome Prompt API** for processing CV information.

---

## Architectural Blueprint

Below is the layout of the proposed extension directory structure:

```text
├── manifest.json
├── background.js (Service Worker)
├── src/
│   ├── common/
│   │   ├── api.js (AI service layer: Gemini / Prompt API wrapper)
│   │   ├── storage.js (Chrome storage helper)
│   │   └── utils.js
│   ├── content/
│   │   ├── linkedin-scraper.js (LinkedIn page scraper)
│   │   ├── indeed-scraper.js (Indeed page scraper)
│   │   └── toast.js (Injectable feedback overlays)
│   ├── sidepanel/
│   │   ├── sidepanel.html
│   │   ├── sidepanel.css (Premium styles: dark mode, glassmorphism)
│   │   ├── sidepanel.js (Dashboard controller)
│   │   └── lib/
│   │       └── pdf.min.js (Local PDF parser library)
│   └── settings/
│       ├── settings.html
│       └── settings.js
└── assets/
    └── icons/
        ├── icon-16.png
        ├── icon-48.png
        └── icon-128.png
```

---

## Phase 1: Setup & Infrastructure

### Ticket EXT-01: Project Scaffolding & Manifest V3 Core Configuration
- **Title**: Setup Extension Scaffolding, Manifest V3, and Service Worker
- **Objective**: Initialize the repository structure, define the `manifest.json` file conforming to Manifest V3 standards, and configure the background service worker to manage extension events.
- **Description**:
  Create the basic project directory structure. Define a `manifest.json` that includes required permissions, matches for LinkedIn and Indeed host permissions, declares the background service worker, and enables the Chrome Side Panel API.
- **Acceptance Criteria**:
  - `manifest.json` is successfully parsed by Chrome Developer Mode (`chrome://extensions`).
  - Service worker loads successfully and does not crash or throw exceptions.
  - Double-clicks or single-clicks on the extension action icon open the Side Panel using the `chrome.sidePanel` API.
  - Manifest file lists no placeholder images; icons are either omitted or point to valid generated assets.
- **Technical Implementation Details**:
  - Declare the following in `manifest.json`:
    ```json
    {
      "manifest_version": 3,
      "name": "AI Job Match & Application Assistant",
      "version": "0.1.0",
      "description": "Tailor credentials, analyze job match fit, and scrape job listings using your CV.",
      "permissions": ["sidePanel", "storage", "activeTab", "scripting"],
      "host_permissions": [
        "https://www.linkedin.com/jobs/*",
        "https://www.indeed.com/*"
      ],
      "background": {
        "service_worker": "background.js"
      },
      "side_panel": {
        "default_path": "src/sidepanel/sidepanel.html"
      },
      "action": {}
    }
    ```
  - In `background.js`, add a listener to open the side panel on action button click:
    ```javascript
    chrome.action.onClicked.addListener(async (tab) => {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    });
    ```

---

### Ticket EXT-02: Side Panel Dashboard UI & Local CV Parser
- **Title**: Create Premium Side Panel UI and Implement CV Parser
- **Objective**: Design a beautiful, premium Dashboard in the side panel with tab navigation and implement local PDF/text file upload/parsing to extract CV content.
- **Description**:
  Create the Side Panel's HTML and CSS with a modern dark-mode aesthetic (curated HSL palettes, smooth transitions, glassmorphism). Implement a drag-and-drop CV upload interface that processes PDF or text files locally, extracts plain text, and persists it in `chrome.storage.local`.
- **Acceptance Criteria**:
  - Side panel opens on click and presents a clean tabbed navigation (Dashboard, Narrative, Tailor, Match, Discover).
  - Drag-and-drop area accepts `.pdf` and `.txt` files.
  - PDF parser (`pdf.js` integration) successfully extracts text locally in the side panel context.
  - Extracted text and filename are stored in `chrome.storage.local` under keys `cvText` and `cvFileName` respectively.
  - The UI updates dynamically to show "CV Loaded: [Filename]" once uploaded.
- **Files to Create**:
  - `src/sidepanel/sidepanel.html`
  - `src/sidepanel/sidepanel.css`
  - `src/sidepanel/sidepanel.js`

---

### Ticket EXT-03: Secure AI Integration Service Layer
- **Title**: Build AI API Client Wrapper (Gemini & Chrome Prompt API)
- **Objective**: Establish a secure connection service layer to handle communication with the Gemini API (using a user settings-defined API key) and gracefully fallback to Chrome's built-in `window.ai` Prompt API if available.
- **Description**:
  Develop a shared class/wrapper that reads the API configuration from storage. Create a simple settings panel to input and validate the user's Gemini API key. Implement robust response parsing, connection checks, and error boundaries.
- **Acceptance Criteria**:
  - Settings page allows saving an API key into `chrome.storage.local` with visual masking (password field type).
  - The service layer detects native Chrome `window.ai` Prompt API parameters first, falling back to Gemini API via HTTP fetch if unavailable.
  - Standardized function signature for prompts: `async generateResponse(systemPrompt, userPrompt, options)`.
  - Rate limiting, empty key, or network disconnection scenarios show clean inline notifications instead of breaking the UI.
- **Files to Create**:
  - `src/common/api.js`
  - `src/settings/settings.html`
  - `src/settings/settings.js`

---

## Phase 2: Use Cases Implementation

### Ticket EXT-04: Use Case 1 - CV Narrative Generator (STAR Method)
- **Title**: Build Behavioral Narrative Generator (STAR Method)
- **Objective**: Implement a narrative generation engine that crafts detailed, structured responses to typical behavioral questions (e.g. technical achievements) based on the uploaded CV.
- **Description**:
  Create a narrative dashboard view in the side panel. Provide a selection of typical interview questions (e.g., "Tell me about a technical achievement", "Describe a time you solved a complex problem"). When triggered, formulate a prompt containing the CV text and selected question, instructing the LLM to output a story formatted in the STAR (Situation, Task, Action, Result) methodology.
- **Acceptance Criteria**:
  - User can select from a dropdown or input a custom question.
  - Prompt incorporates `cvText` and structures output clearly using markdown headings for Situation, Task, Action, and Result.
  - Output is rendered inside the side panel with formatting, copy-to-clipboard actions, and a "Refine" instruction box.
  - History of generated narratives is saved in storage under `savedNarratives`.
- **Files to Modify/Create**:
  - `src/sidepanel/sidepanel.js` (add narrative tab controllers)

---

### Ticket EXT-05: Use Case 2 - Resume & Credentials Tailoring
- **Title**: Implement Credentials Tailoring Engine
- **Objective**: Generate the optimal version of the user's credentials, experience, or bullet points customized specifically to match a provided Job Description.
- **Description**:
  Implement a page view in the side panel that takes a target Job Description (either pasted manually or pulled from the active scraper) and uses the CV to output tailored accomplishment bullets. The AI will align the phrasing, keywords, and highlights of the user's career history with the requirements of the job description.
- **Acceptance Criteria**:
  - User can paste a job description or toggle "Auto-fill from active page".
  - AI outputs a revised list of core credentials/accomplishment bullets highlighting matching skills.
  - UI displays a comparative Before/After layout showing the original CV snippet next to the tailored version.
  - "Copy Tailored Bullet" buttons copy text directly to clipboard.
- **Files to Modify/Create**:
  - `src/sidepanel/sidepanel.js` (add tailoring logic)

---

### Ticket EXT-06: Use Case 3 - Job Match & Gap Analyzer
- **Title**: Build Job Fit Analysis Dashboard
- **Objective**: Parse a job description and compare it against the user's CV to calculate a compatibility rating, document strengths, list technical and soft skill gaps, and provide actionable recommendations.
- **Description**:
  Implement the matching algorithm inside the side panel. Instruct the LLM to return structured JSON format detailing: match rating (on a scale of 0 to 10, where 1 is a poor match and 10 is a high quality match), strengths (mapped items), gaps (missing skills or keywords), and upskilling/resume adjustments. Format this data as a beautiful, premium fit summary dashboard.
- **Acceptance Criteria**:
  - Output contains an interactive match score meter/gauge indicating the rating on a 0-10 scale.
  - Lists "Matches/Strengths" with green checkmarks and "Gaps/Missing Skills" with red/orange alert icons.
  - Renders a list of actionable bullet recommendations (e.g. "Add details about Docker usage to your Cloud Engineer bullet").
  - Match reports are saved locally to history so users can review past match analyses.
- **Files to Modify/Create**:
  - `src/sidepanel/sidepanel.js` (implement dashboard gauge and parser)

---

### Ticket EXT-07: Use Case 4 - LinkedIn & Indeed Site Scrapers
- **Title**: Build Content Scripts for LinkedIn & Indeed Job Parsing
- **Objective**: Create content scripts to target, extract, and transmit job details (title, company, description, requirements) from active pages on LinkedIn and Indeed.
- **Description**:
  Write content scripts that run on LinkedIn and Indeed job detail pages. Implement robust selectors to read active DOM components (job description texts, company headers). Send this data back to the Side Panel/Service worker via extension message passing.
- **Acceptance Criteria**:
  - Content script detects when a user is on a LinkedIn job details page or Indeed view-job page.
  - Scrapes: `jobTitle`, `companyName`, `jobDescriptionText`, and `location`.
  - Extracted data is sent to the extension using `chrome.runtime.sendMessage`.
  - Side panel displays a blinking active icon "Job Detected: [Job Title] at [Company]" with a button to "Analyze Match" directly.
  - CSS injects a subtle floating feedback badge on the page indicating active scraping status or match ready status.
- **Files to Create**:
  - `src/content/linkedin-scraper.js`
  - `src/content/indeed-scraper.js`
  - `src/content/toast.js`

---

### Ticket EXT-08: Use Case 4 - Job Match Discovery Board
- **Title**: Implement Job Match Discovery Page Scraper Dashboard
- **Objective**: Parse multiple jobs listed in search result pages on LinkedIn and Indeed, calculate quick match ratings, and organize them inside a recommendation panel with quality filtering.
- **Description**:
  Extend content scripts to scrape metadata (job card items, titles, descriptions if loaded in DOM) from list views on Indeed/LinkedIn. Send the batch data to the side panel. In the side panel, render a dashboard of recommended matches sorted by match rating (0-10 scale). Implement UI controls (slider or dropdown) to filter results based on a user-selected minimum match rating (e.g., show only jobs rated 7 or higher).
- **Acceptance Criteria**:
  - Scraping script extracts details from search result list elements without blocking the browser tab.
  - Batching mechanisms evaluate compatibility ratings or key skills overlap and list recommendations inside the "Discover" tab.
  - UI displays search list results with individual match ratings (0-10 scale), direct job URLs, and color-coded quality tags (e.g., "10/10 Excellent Match", "2/10 Poor Match").
  - Dashboard includes interactive filtering UI elements allowing dynamic filter updates of the visible list by minimum rating.
  - Service worker state machine handles asynchronous batches and limits active connections to avoid memory crashes.
- **Files to Modify/Create**:
  - `src/sidepanel/sidepanel.js`
  - `src/content/linkedin-scraper.js`

---

## Phase 3: Polish & Store Readiness

### Ticket EXT-09: Premium Styling, Transitions, and Store Readiness
- **Title**: Design Polish & Chrome Web Store Assets Preparation
- **Objective**: Polish the extension aesthetics, implement micro-animations, and construct `CHROMEWEBSTORE.md` for store listing review preparation.
- **Description**:
  Refine styling tokens (CSS variables, smooth tab slide transitions, focus states). Audit DOM interactions for memory leaks. Create the `CHROMEWEBSTORE.md` detailing listing metadata, version lists, permissions explanations, and privacy policies.
- **Acceptance Criteria**:
  - Complete compliance with extension sandboxing: no dynamic scripts, no inline events, all CSS loads locally.
  - Interaction transition animations operate at a smooth 60fps.
  - `CHROMEWEBSTORE.md` file is created and fully details all host and storage permissions reasons.
- **Files to Create**:
  - `CHROMEWEBSTORE.md`
