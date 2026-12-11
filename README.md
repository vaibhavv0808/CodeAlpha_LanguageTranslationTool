# CodeAlpha_LanguageTranslationTool

A clean, modern, and responsive **Language Translation Tool** web application built by **Vaibhav Verma** using pure **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **CodeAlpha Artificial Intelligence Internship (Task 1)**.

It runs directly in any modern browser or on GitHub Pages with **zero build tools, zero npm dependencies, and zero API keys required**.

> **Author:** Vaibhav Verma  
> **Live Demo:** [https://vaibhavv0808.github.io/CodeAlpha_LanguageTranslationTool/](https://vaibhavv0808.github.io/CodeAlpha_LanguageTranslationTool/)

---

## Project Overview

**LinguaFlow** (`CodeAlpha_LanguageTranslationTool`) enables instant multilingual text translation across **15 popular global and Indian languages**. It integrates the free **MyMemory Translation API** for real-time translation, the **Web Speech API** (`window.speechSynthesis`) for native pronunciation playback on both source and translated text, and the **Clipboard API** for one-click copying.

---

## Key Features

- **15 Supported Languages with ISO Codes & Native Labels**:
  - English (`en`), Hindi (`hi`), Spanish (`es`), French (`fr`), German (`de`), Arabic (`ar` with automatic RTL layout), Chinese (`zh-CN`), Japanese (`ja`), Korean (`ko`), Russian (`ru`), Portuguese (`pt`), Italian (`it`), Tamil (`ta`), Bengali (`bn`), and Marathi (`mr`).
- **Live Character Counter & Clear Control**:
  - Enforces a 500-character limit with real-time count (`0 / 500`), visual threshold warnings at 450+ characters, and a one-click **Clear** button.
- **Bidirectional Language & Text Swap**:
  - **Swap Languages** button exchanges both the selected Source/Target languages and the input/output text (while preserving draft input if no translation has been generated yet).
- **Zero-Key Translation API Integration**:
  - Powered by the CORS-enabled **MyMemory Translation API** (`https://api.mymemory.translated.net/get`) using native `fetch()` with `AbortController` timeout protection.
- **Robust Edge-Case Handling**:
  - Empty/whitespace input warnings.
  - Same-language selection guard (prevents redundant API calls).
  - Clear error feedback for offline mode, HTTP rate limits, API error statuses, and request timeouts.
- **One-Click Copy with Visual Confirmation**:
  - Uses `navigator.clipboard.writeText()` (with a fallback for restricted `file://` environments) and displays a `"Copied!"` confirmation badge.
- **Text-to-Speech (Listen) for Source & Output**:
  - Uses `window.speechSynthesis` with automatic BCP-47 voice matching, Listen/Stop toggle controls, and graceful handling when speech synthesis is unavailable.
- **Responsive UI + Light/Dark Theme**:
  - Adapts smoothly from mobile phones to desktop viewports, includes `Ctrl + Enter` shortcut support, and persists light/dark theme preference.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Structure** | Semantic HTML5 (`index.html`) |
| **Styling** | Modern CSS3 with Custom Properties, CSS Grid, Flexbox & Responsive Media Queries (`style.css`) |
| **Logic & APIs** | Vanilla JavaScript ES6+ (`script.js`), Fetch API, Web Speech API (`window.speechSynthesis`), Clipboard API |
| **Translation Service** | [MyMemory Translation API](https://mymemory.translated.net/doc/spec.php) (free, no API key needed) |

---

## Project Structure

```text
CodeAlpha_LanguageTranslationTool/
├── index.html   # Semantic UI layout and accessible controls
├── style.css    # Responsive design, animations, and light/dark themes
├── script.js    # Language config, MyMemory API integration, TTS, and clipboard logic
└── README.md    # Project documentation and usage guide
```

---

## Supported Languages

| Language | Native Name | API ISO Code | Speech Synthesis Tag |
| :--- | :--- | :---: | :---: |
| English | English | `en` | `en-US` |
| Hindi | हिन्दी | `hi` | `hi-IN` |
| Spanish | Español | `es` | `es-ES` |
| French | Français | `fr` | `fr-FR` |
| German | Deutsch | `de` | `de-DE` |
| Arabic | العربية | `ar` | `ar-SA` |
| Chinese | 中文 | `zh-CN` | `zh-CN` |
| Japanese | 日本語 | `ja` | `ja-JP` |
| Korean | 한국어 | `ko` | `ko-KR` |
| Russian | Русский | `ru` | `ru-RU` |
| Portuguese | Português | `pt` | `pt-PT` |
| Italian | Italiano | `it` | `it-IT` |
| Tamil | தமிழ் | `ta` | `ta-IN` |
| Bengali | বাংলা | `bn` | `bn-IN` |
| Marathi | मराठी | `mr` | `mr-IN` |

---

## How to Run

### Option 1: Open Directly in Any Browser
1. Clone or download the repository:
   ```bash
   git clone https://github.com/vaibhavv0808/CodeAlpha_LanguageTranslationTool.git
   cd CodeAlpha_LanguageTranslationTool
   ```
2. Double-click `index.html` (or open it from your browser via `File > Open File...`).

### Option 2: Run with a Local Development Server
For the best Clipboard API and Web Speech API behavior, serve the folder over HTTP:
- **VS Code Live Server**: Right-click `index.html` and select **Open with Live Server**.
- **Python**:
  ```bash
  python -m http.server 8080
  ```
  Then visit `http://localhost:8080`.

### Option 3: Deploy to GitHub Pages
1. Push `index.html`, `style.css`, `script.js`, and `README.md` to your `CodeAlpha_LanguageTranslationTool` GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Your live app will be available at `https://vaibhavv0808.github.io/CodeAlpha_LanguageTranslationTool/`.

---

## Demo Instructions

1. **Translate Text**:
   - Keep **English** as the source language and select **Hindi** (or any target language).
   - Type `"Good morning, how are you today?"` into the source box (watch the live `0 / 500` counter update).
   - Click **Translate** (or press `Ctrl + Enter` / `Cmd + Enter`). The loading spinner displays while fetching, and the translation appears in the output panel.
2. **Listen (Text-to-Speech)**:
   - Click **Listen** under the source box to hear the English phrase, or **Listen** under the output box to hear the translated phrase. Click **Stop** anytime to cancel playback.
3. **Copy Translation**:
   - Click **Copy** under the output panel to copy the translated text; the button briefly updates to **Copied!**.
4. **Swap Languages & Text**:
   - Click the circular **Swap** button between the dropdowns to swap both the source/target languages and the text between panels.
5. **Verify Edge Cases**:
   - Click **Clear** and then click **Translate** with empty input to see the validation warning.
   - Set both dropdowns to the same language (e.g., `English` → `English`) and click **Translate** to verify same-language handling.
   - Select **Arabic** to verify automatic right-to-left (`RTL`) text rendering.

---

## Notes on External APIs

- **MyMemory Translation API**: Free anonymous usage supports standard translation queries without registration and is subject to MyMemory's daily public rate limits.
- **Web Speech API**: Voice availability depends on the operating system and browser installed on the user's device.

---

**Built by Vaibhav Verma · CodeAlpha Artificial Intelligence Internship — Task 1: Language Translation Tool**
