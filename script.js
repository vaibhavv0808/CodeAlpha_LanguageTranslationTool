'use strict';

(() => {
  const MAX_CHARS = 500;
  const REQUEST_TIMEOUT_MS = 12000;
  const COPY_FEEDBACK_MS = 2000;
  const API_BASE_URL = 'https://api.mymemory.translated.net/get';
  const THEME_STORAGE_KEY = 'linguaflow-theme';

  /**
   * 15 supported languages with MyMemory ISO codes, BCP-47 speech tags,
   * native script names, and text directionality.
   */
  const LANGUAGES = [
    { code: 'en', name: 'English', native: 'English', speechCode: 'en-US', dir: 'ltr' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी', speechCode: 'hi-IN', dir: 'ltr' },
    { code: 'es', name: 'Spanish', native: 'Español', speechCode: 'es-ES', dir: 'ltr' },
    { code: 'fr', name: 'French', native: 'Français', speechCode: 'fr-FR', dir: 'ltr' },
    { code: 'de', name: 'German', native: 'Deutsch', speechCode: 'de-DE', dir: 'ltr' },
    { code: 'ar', name: 'Arabic', native: 'العربية', speechCode: 'ar-SA', dir: 'rtl' },
    { code: 'zh-CN', name: 'Chinese', native: '中文', speechCode: 'zh-CN', dir: 'ltr' },
    { code: 'ja', name: 'Japanese', native: '日本語', speechCode: 'ja-JP', dir: 'ltr' },
    { code: 'ko', name: 'Korean', native: '한국어', speechCode: 'ko-KR', dir: 'ltr' },
    { code: 'ru', name: 'Russian', native: 'Русский', speechCode: 'ru-RU', dir: 'ltr' },
    { code: 'pt', name: 'Portuguese', native: 'Português', speechCode: 'pt-PT', dir: 'ltr' },
    { code: 'it', name: 'Italian', native: 'Italiano', speechCode: 'it-IT', dir: 'ltr' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்', speechCode: 'ta-IN', dir: 'ltr' },
    { code: 'bn', name: 'Bengali', native: 'বাংলা', speechCode: 'bn-IN', dir: 'ltr' },
    { code: 'mr', name: 'Marathi', native: 'मराठी', speechCode: 'mr-IN', dir: 'ltr' }
  ];

  const LANGUAGE_MAP = new Map(LANGUAGES.map((lang) => [lang.code, lang]));

  const HTML_ENTITIES = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#x27;': "'",
    '&apos;': "'"
  };

  // DOM References
  const sourceLangSelect = document.getElementById('source-lang');
  const targetLangSelect = document.getElementById('target-lang');
  const swapBtn = document.getElementById('swap-btn');
  const clearBtn = document.getElementById('clear-btn');
  const sourceTextarea = document.getElementById('source-text');
  const charCountEl = document.getElementById('char-count');
  const sourcePanelLabel = document.getElementById('source-panel-label');
  const targetPanelLabel = document.getElementById('target-panel-label');
  const targetBox = document.getElementById('target-box');
  const outputContent = document.getElementById('output-content');
  const translationBadge = document.getElementById('translation-badge');
  const speakSourceBtn = document.getElementById('speak-source-btn');
  const speakTargetBtn = document.getElementById('speak-target-btn');
  const copyBtn = document.getElementById('copy-btn');
  const translateBtn = document.getElementById('translate-btn');
  const translateBtnLabel = document.getElementById('translate-btn-label');
  const statusBanner = document.getElementById('status-banner');
  const statusMessage = document.getElementById('status-message');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');

  // Application State
  let currentTranslation = '';
  let activeAbortController = null;
  let copyResetTimer = null;
  let activeSpeechTarget = null;
  let swapVisualState = false;

  /**
   * Initialize theme from localStorage or OS preference.
   */
  function initTheme() {
    let savedTheme = null;
    try {
      savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      savedTheme = null;
    }

    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : (prefersDark ? 'dark' : 'light');

    applyTheme(initialTheme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggleBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }

  /**
   * Populate Source & Target dropdowns with all supported languages.
   */
  function populateLanguageSelects() {
    const buildFragment = () => {
      const fragment = document.createDocumentFragment();
      LANGUAGES.forEach((lang) => {
        const option = document.createElement('option');
        option.value = lang.code;
        option.textContent = `${lang.name} (${lang.native})`;
        fragment.appendChild(option);
      });
      return fragment;
    };

    sourceLangSelect.appendChild(buildFragment());
    targetLangSelect.appendChild(buildFragment());

    sourceLangSelect.value = 'en';
    targetLangSelect.value = 'hi';
    syncLanguageMetadata();
  }

  /**
   * Update panel titles and RTL/LTR directionality when language selections change.
   */
  function syncLanguageMetadata() {
    const sourceLang = LANGUAGE_MAP.get(sourceLangSelect.value);
    const targetLang = LANGUAGE_MAP.get(targetLangSelect.value);

    if (sourceLang) {
      sourcePanelLabel.textContent = `Source · ${sourceLang.name}`;
      sourceTextarea.setAttribute('dir', sourceLang.dir);
    }
    if (targetLang) {
      targetPanelLabel.textContent = `Target · ${targetLang.name}`;
      targetBox.setAttribute('dir', targetLang.dir);
    }
  }

  /**
   * Update live character counter and action button availability.
   */
  function updateSourceState() {
    if (sourceTextarea.value.length > MAX_CHARS) {
      sourceTextarea.value = sourceTextarea.value.slice(0, MAX_CHARS);
    }

    const length = sourceTextarea.value.length;
    const hasContent = sourceTextarea.value.trim().length > 0;

    charCountEl.textContent = `${length} / ${MAX_CHARS}`;
    charCountEl.classList.toggle('is-near-limit', length >= 450 && length < MAX_CHARS);
    charCountEl.classList.toggle('is-at-limit', length >= MAX_CHARS);

    clearBtn.disabled = !length;
    speakSourceBtn.disabled = !hasContent;

    if (hasContent && statusBanner.classList.contains('is-warning')) {
      hideStatus();
    }
  }

  /**
   * Render translated text or reset to empty placeholder state.
   */
  function setTranslationOutput(text) {
    currentTranslation = text;
    const hasOutput = text.trim().length > 0;

    if (hasOutput) {
      outputContent.textContent = text;
      targetBox.classList.remove('is-empty');
      translationBadge.textContent = 'Translated';
      translationBadge.classList.add('is-done');
    } else {
      outputContent.textContent = 'Translation will appear here...';
      targetBox.classList.add('is-empty');
      translationBadge.textContent = 'Ready';
      translationBadge.classList.remove('is-done');
    }

    copyBtn.disabled = !hasOutput;
    speakTargetBtn.disabled = !hasOutput;
    resetCopyFeedback();
  }

  function showStatus(message, type = 'warning') {
    statusBanner.className = `status-banner is-${type}`;
    statusMessage.textContent = message;
    statusBanner.hidden = false;
  }

  function hideStatus() {
    statusBanner.hidden = true;
    statusMessage.textContent = '';
    statusBanner.className = 'status-banner';
  }

  function setLoadingState(isLoading) {
    translateBtn.disabled = isLoading;
    translateBtn.classList.toggle('is-loading', isLoading);
    translateBtnLabel.textContent = isLoading ? 'Translating...' : 'Translate';
  }

  /**
   * Decode common HTML entities safely without touching innerHTML.
   */
  function decodeHtmlEntities(str) {
    return str.replace(/&(amp|lt|gt|quot|apos|#39|#x27);/g, (match) => HTML_ENTITIES[match] || match);
  }

  /**
   * Translate source text via MyMemory Translation API.
   */
  async function handleTranslate() {
    const rawText = sourceTextarea.value;
    const trimmedText = rawText.trim();
    const sourceCode = sourceLangSelect.value;
    const targetCode = targetLangSelect.value;

    if (!trimmedText) {
      showStatus('Please enter some text to translate.', 'warning');
      sourceTextarea.focus();
      return;
    }

    if (sourceCode === targetCode) {
      showStatus(
        'Source and target languages are the same. Please choose a different target language.',
        'warning'
      );
      targetLangSelect.focus();
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showStatus('You appear to be offline. Please check your internet connection and try again.', 'error');
      return;
    }

    // Cancel any previous in-flight translation request.
    if (activeAbortController) {
      activeAbortController.abort('superseded');
    }

    const controller = new AbortController();
    activeAbortController = controller;
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort('timeout');
    }, REQUEST_TIMEOUT_MS);

    hideStatus();
    stopSpeech();
    setLoadingState(true);

    try {
      const endpoint = `${API_BASE_URL}?q=${encodeURIComponent(trimmedText)}&langpair=${encodeURIComponent(sourceCode)}|${encodeURIComponent(targetCode)}`;
      const response = await fetch(endpoint, {
        method: 'GET',
        signal: controller.signal
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Daily free translation limit reached. Please wait a bit and try again.');
        }
        throw new Error(`Translation service returned HTTP ${response.status}. Please try again.`);
      }

      const data = await response.json();

      if (data.quotaFinished) {
        throw new Error('Free daily translation quota reached for today. Please try again later.');
      }

      if (Number(data.responseStatus) !== 200) {
        const detail = typeof data.responseDetails === 'string' && data.responseDetails.trim()
          ? data.responseDetails.trim()
          : 'Translation failed due to an API error. Please try again.';
        throw new Error(detail);
      }

      const translatedRaw = data?.responseData?.translatedText;
      if (typeof translatedRaw !== 'string' || !translatedRaw.trim()) {
        throw new Error('No translation was returned for this input. Please try rephrasing.');
      }

      const cleanTranslation = decodeHtmlEntities(translatedRaw.trim());
      setTranslationOutput(cleanTranslation);
    } catch (error) {
      if (error.name === 'AbortError') {
        if (timedOut) {
          showStatus('Translation request timed out. Please check your connection and try again.', 'error');
        }
        return;
      }

      const fallbackMsg = 'Unable to connect to the translation service. Please check your network and try again.';
      showStatus(error.message || fallbackMsg, 'error');
    } finally {
      window.clearTimeout(timeoutId);
      if (activeAbortController === controller) {
        activeAbortController = null;
        setLoadingState(false);
      }
    }
  }

  /**
   * Swap both selected languages and the text between source and target panels.
   */
  function handleSwapLanguages() {
    stopSpeech();
    hideStatus();

    const prevSourceLang = sourceLangSelect.value;
    const prevTargetLang = targetLangSelect.value;

    sourceLangSelect.value = prevTargetLang;
    targetLangSelect.value = prevSourceLang;
    syncLanguageMetadata();

    swapVisualState = !swapVisualState;
    swapBtn.classList.toggle('is-swapped', swapVisualState);

    const prevSourceText = sourceTextarea.value;
    const prevTranslatedText = currentTranslation;

    // Swap texts when a translation exists; if output is empty, keep user's draft input intact.
    if (prevTranslatedText.trim().length > 0) {
      sourceTextarea.value = prevTranslatedText.slice(0, MAX_CHARS);
      setTranslationOutput(prevSourceText.trim().length > 0 ? prevSourceText : '');
      if (prevTranslatedText.length > MAX_CHARS) {
        showStatus(`Swapped text was trimmed to the ${MAX_CHARS}-character input limit.`, 'info');
      }
    }

    updateSourceState();
    sourceTextarea.focus();
  }

  /**
   * Clear source text, output translation, status alerts, and active speech.
   */
  function handleClear() {
    if (activeAbortController) {
      activeAbortController.abort('cleared');
      activeAbortController = null;
      setLoadingState(false);
    }

    stopSpeech();
    hideStatus();
    sourceTextarea.value = '';
    setTranslationOutput('');
    updateSourceState();
    sourceTextarea.focus();
  }

  /**
   * Copy translated output to clipboard with fallback for restricted/file:// contexts.
   */
  async function handleCopy() {
    if (!currentTranslation) {
      return;
    }

    let copied = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(currentTranslation);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      copied = copyViaFallbackTextarea(currentTranslation);
    }

    if (copied) {
      showCopyFeedback();
    } else {
      showStatus('Could not access clipboard. Please select and copy the text manually.', 'warning');
    }
  }

  function copyViaFallbackTextarea(text) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    temp.style.pointerEvents = 'none';
    document.body.appendChild(temp);
    temp.select();

    let succeeded = false;
    try {
      succeeded = document.execCommand('copy');
    } catch {
      succeeded = false;
    }

    document.body.removeChild(temp);
    return succeeded;
  }

  function showCopyFeedback() {
    resetCopyFeedback();
    const labelSpan = copyBtn.querySelector('.btn-label');
    copyBtn.classList.add('is-copied');
    if (labelSpan) {
      labelSpan.textContent = 'Copied!';
    }

    copyResetTimer = window.setTimeout(() => {
      resetCopyFeedback();
    }, COPY_FEEDBACK_MS);
  }

  function resetCopyFeedback() {
    if (copyResetTimer) {
      window.clearTimeout(copyResetTimer);
      copyResetTimer = null;
    }
    const labelSpan = copyBtn.querySelector('.btn-label');
    copyBtn.classList.remove('is-copied');
    if (labelSpan) {
      labelSpan.textContent = 'Copy';
    }
  }

  /**
   * Web Speech API Text-to-Speech handler for source or target text.
   */
  function handleSpeak(target) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      showStatus('Text-to-Speech is not supported in this browser.', 'warning');
      return;
    }

    // Clicking the currently speaking button stops playback.
    if (activeSpeechTarget === target) {
      stopSpeech();
      return;
    }

    const text = target === 'source' ? sourceTextarea.value.trim() : currentTranslation.trim();
    if (!text) {
      return;
    }

    const langCode = target === 'source' ? sourceLangSelect.value : targetLangSelect.value;
    const langMeta = LANGUAGE_MAP.get(langCode);
    const speechTag = langMeta ? langMeta.speechCode : langCode;
    const isoPrefix = langCode.split('-')[0].toLowerCase();

    window.speechSynthesis.cancel();
    resetSpeechButtons();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechTag;
    utterance.rate = 1;
    utterance.pitch = 1;

    const matchingVoice = findBestVoice(speechTag, isoPrefix);
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    activeSpeechTarget = target;
    setSpeakButtonActive(target, true);

    utterance.onend = () => {
      if (activeSpeechTarget === target) {
        activeSpeechTarget = null;
        resetSpeechButtons();
      }
    };

    utterance.onerror = (event) => {
      const wasCanceled = event.error === 'interrupted' || event.error === 'canceled';
      if (activeSpeechTarget === target) {
        activeSpeechTarget = null;
        resetSpeechButtons();
      }
      if (!wasCanceled) {
        showStatus('Unable to play speech for the selected language on this device.', 'warning');
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  function findBestVoice(speechTag, isoPrefix) {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      return null;
    }

    const normalizedTag = speechTag.toLowerCase();
    return (
      voices.find((v) => v.lang.toLowerCase() === normalizedTag) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${isoPrefix}-`)) ||
      voices.find((v) => v.lang.toLowerCase() === isoPrefix) ||
      null
    );
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeSpeechTarget = null;
    resetSpeechButtons();
  }

  function setSpeakButtonActive(target, isSpeaking) {
    const btn = target === 'source' ? speakSourceBtn : speakTargetBtn;
    const labelSpan = btn.querySelector('.btn-label');
    btn.classList.toggle('is-speaking', isSpeaking);
    btn.setAttribute('aria-pressed', String(isSpeaking));
    if (labelSpan) {
      labelSpan.textContent = isSpeaking ? 'Stop' : 'Listen';
    }
  }

  function resetSpeechButtons() {
    setSpeakButtonActive('source', false);
    setSpeakButtonActive('target', false);
  }

  /**
   * Bind all UI and keyboard event listeners.
   */
  function bindEvents() {
    themeToggleBtn.addEventListener('click', toggleTheme);

    sourceLangSelect.addEventListener('change', () => {
      syncLanguageMetadata();
      stopSpeech();
      hideStatus();
    });

    targetLangSelect.addEventListener('change', () => {
      syncLanguageMetadata();
      stopSpeech();
      hideStatus();
    });

    swapBtn.addEventListener('click', handleSwapLanguages);
    clearBtn.addEventListener('click', handleClear);
    translateBtn.addEventListener('click', handleTranslate);
    copyBtn.addEventListener('click', handleCopy);

    speakSourceBtn.addEventListener('click', () => handleSpeak('source'));
    speakTargetBtn.addEventListener('click', () => handleSpeak('target'));

    sourceTextarea.addEventListener('input', updateSourceState);

    // Allow Ctrl+Enter / Cmd+Enter inside textarea to trigger translation.
    sourceTextarea.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        handleTranslate();
      }
    });

    // Warm up voice list in browsers that load voices asynchronously.
    if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        window.speechSynthesis.getVoices();
      });
    }

    window.addEventListener('beforeunload', stopSpeech);
  }

  // Bootstrap Application
  initTheme();
  populateLanguageSelects();
  updateSourceState();
  setTranslationOutput('');
  bindEvents();
})();
