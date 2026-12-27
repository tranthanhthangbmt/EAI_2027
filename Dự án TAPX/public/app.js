import { LEVELS, TOPICS, getTopicById } from "/topics.js";

const STORAGE_KEY_API = "speakmate_custom_gemini_key";
const STORAGE_KEY_VOICE = "speakmate_preferred_voice";

const state = {
  levelId: "beginner",
  topicId: "my-family",
  customTopicName: "",
  speechRate: 0.88,
  autoPlay: true,
  currentQuestion: "",
  currentQuestionVi: "",
  currentHint: "",
  currentHintVi: "",
  currentSampleAnswer: "",
  currentVocab: [],
  pendingNext: null,
  history: [],
  isRecording: false,
  isSubmitting: false,
  recognition: null,
  selectedVoiceURI: localStorage.getItem(STORAGE_KEY_VOICE) || "",
  customApiKey: localStorage.getItem(STORAGE_KEY_API) || "",
  aiConfigured: false
};

// DOM Elements
const el = {
  aiStatusBadge: document.getElementById("aiStatusBadge"),
  levelSelector: document.getElementById("levelSelector"),
  topicList: document.getElementById("topicList"),
  customTopicBox: document.getElementById("customTopicBox"),
  customTopicInput: document.getElementById("customTopicInput"),
  applyCustomTopicBtn: document.getElementById("applyCustomTopicBtn"),
  autoPlayToggle: document.getElementById("autoPlayToggle"),
  activeTopicLabel: document.getElementById("activeTopicLabel"),
  activeLevelLabel: document.getElementById("activeLevelLabel"),
  avgScoreLabel: document.getElementById("avgScoreLabel"),
  turnCountBadge: document.getElementById("turnCountBadge"),
  resetSessionBtn: document.getElementById("resetSessionBtn"),
  questionEn: document.getElementById("questionEn"),
  questionVi: document.getElementById("questionVi"),
  listenQuestionBtn: document.getElementById("listenQuestionBtn"),
  toggleViQuestionBtn: document.getElementById("toggleViQuestionBtn"),
  lifelineBtn: document.getElementById("lifelineBtn"),
  lifelinePanel: document.getElementById("lifelinePanel"),
  hintTemplate: document.getElementById("hintTemplate"),
  hintVi: document.getElementById("hintVi"),
  listenSampleBtn: document.getElementById("listenSampleBtn"),
  vocabChips: document.getElementById("vocabChips"),
  micBtn: document.getElementById("micBtn"),
  micBtnText: document.getElementById("micBtnText"),
  recordingIndicator: document.getElementById("recordingIndicator"),
  speechSupportNote: document.getElementById("speechSupportNote"),
  answerInput: document.getElementById("answerInput"),
  clearInputBtn: document.getElementById("clearInputBtn"),
  sendAnswerBtn: document.getElementById("sendAnswerBtn"),
  feedbackCard: document.getElementById("feedbackCard"),
  scoreNumber: document.getElementById("scoreNumber"),
  praiseText: document.getElementById("praiseText"),
  latencyMeta: document.getElementById("latencyMeta"),
  correctedSentence: document.getElementById("correctedSentence"),
  naturalAlternative: document.getElementById("naturalAlternative"),
  vietnameseExplanation: document.getElementById("vietnameseExplanation"),
  grammarTip: document.getElementById("grammarTip"),
  listenCorrectedBtn: document.getElementById("listenCorrectedBtn"),
  nextQuestionBtn: document.getElementById("nextQuestionBtn"),
  historySection: document.getElementById("historySection"),
  historyList: document.getElementById("historyList"),
  copyReportBtn: document.getElementById("copyReportBtn"),
  shareTopicBtn: document.getElementById("shareTopicBtn"),
  summaryBtn: document.getElementById("summaryBtn"),
  summaryModal: document.getElementById("summaryModal"),
  summaryBody: document.getElementById("summaryBody"),
  modalCopyReportBtn: document.getElementById("modalCopyReportBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  settingsModal: document.getElementById("settingsModal"),
  voiceSelect: document.getElementById("voiceSelect"),
  customKeyInput: document.getElementById("customKeyInput"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  toast: document.getElementById("toast")
};

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.toast.classList.add("hidden");
  }, 3000);
}

/* -------------------- Text-to-Speech (Web Speech API) -------------------- */
function getEnglishVoices() {
  if (!("speechSynthesis" in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
}

function populateVoiceSelect() {
  if (!("speechSynthesis" in window)) {
    el.voiceSelect.innerHTML = "<option>Trình duyệt không hỗ trợ đọc giọng nói</option>";
    return;
  }
  const voices = getEnglishVoices();
  if (voices.length === 0) {
    el.voiceSelect.innerHTML = "<option value=''>Mặc định hệ thống (en-US)</option>";
    return;
  }

  // Prefer en-US voices at the top
  const sorted = [...voices].sort((a, b) => {
    const aUS = a.lang === "en-US" ? 0 : 1;
    const bUS = b.lang === "en-US" ? 0 : 1;
    return aUS - bUS;
  });

  el.voiceSelect.innerHTML = sorted
    .map(
      (v) =>
        `<option value="${v.voiceURI}" ${
          v.voiceURI === state.selectedVoiceURI ? "selected" : ""
        }>${v.name} (${v.lang})</option>`
    )
    .join("");
}

function speakEnglish(text, rate = state.speechRate) {
  if (!text || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = rate;

  const voices = getEnglishVoices();
  const chosen =
    voices.find((v) => v.voiceURI === state.selectedVoiceURI) ||
    voices.find((v) => v.lang === "en-US") ||
    voices[0];

  if (chosen) utterance.voice = chosen;
  window.speechSynthesis.speak(utterance);
}

/* -------------------- Speech-to-Text (Web Speech API) -------------------- */
function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    el.micBtn.disabled = true;
    el.speechSupportNote.textContent =
      "Trình duyệt này chưa hỗ trợ Micro Web Speech (hãy dùng Chrome/Edge hoặc gõ trực tiếp bên dưới).";
    return;
  }

  el.speechSupportNote.textContent = "Hỗ trợ nhận diện giọng nói tiếng Anh (en-US).";
  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";

  recognition.onstart = () => {
    state.isRecording = true;
    finalTranscript = el.answerInput.value.trim();
    if (finalTranscript) finalTranscript += " ";
    el.micBtn.classList.add("recording");
    el.micBtn.setAttribute("aria-pressed", "true");
    el.micBtnText.textContent = "Nhấn để dừng nói";
    el.recordingIndicator.classList.remove("hidden");
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + " ";
      } else {
        interim += transcript;
      }
    }
    el.answerInput.value = (finalTranscript + interim).trim();
  };

  recognition.onerror = (event) => {
    if (event.error === "not-allowed") {
      showToast("Bạn chưa cấp quyền Micro. Hãy cho phép Micro hoặc gõ văn bản.");
    } else if (event.error !== "aborted") {
      showToast("Không nhận được giọng nói rõ ràng, bạn có thể thử lại hoặc sửa chữ.");
    }
    stopRecordingUI();
  };

  recognition.onend = () => {
    stopRecordingUI();
  };

  state.recognition = recognition;
}

function stopRecordingUI() {
  state.isRecording = false;
  el.micBtn.classList.remove("recording");
  el.micBtn.setAttribute("aria-pressed", "false");
  el.micBtnText.textContent = "Nhấn để nói tiếng Anh";
  el.recordingIndicator.classList.add("hidden");
}

/* -------------------- Rendering -------------------- */
function renderLevels() {
  el.levelSelector.innerHTML = Object.values(LEVELS)
    .map(
      (lvl) => `
      <button
        type="button"
        class="level-card ${state.levelId === lvl.id ? "active" : ""}"
        data-level="${lvl.id}"
      >
        <span class="level-name">${lvl.label}</span>
        <span class="level-badge">${lvl.badge}</span>
      </button>
    `
    )
    .join("");
}

function renderTopics() {
  const topicCards = TOPICS.map(
    (t) => `
      <button
        type="button"
        class="topic-btn ${state.topicId === t.id ? "active" : ""}"
        data-topic="${t.id}"
      >
        <span class="topic-icon">${t.icon}</span>
        <div class="topic-meta">
          <div class="topic-title">${t.title}</div>
          <div class="topic-sub">${t.titleVi}</div>
        </div>
        ${t.isCore ? `<span class="core-dot">Cốt lõi</span>` : ""}
      </button>
    `
  ).join("");

  const customCard = `
    <button
      type="button"
      class="topic-btn ${state.topicId === "custom" ? "active" : ""}"
      data-topic="custom"
    >
      <span class="topic-icon">✨</span>
      <div class="topic-meta">
        <div class="topic-title">Chủ đề tự chọn</div>
        <div class="topic-sub">Tự nhập chủ đề bạn thích</div>
      </div>
    </button>
  `;

  el.topicList.innerHTML = topicCards + customCard;
  el.customTopicBox.classList.toggle("hidden", state.topicId !== "custom");
}

function loadStarterQuestion({ speak = false } = {}) {
  const level = LEVELS[state.levelId];
  el.activeLevelLabel.textContent = level.label;

  if (state.topicId === "custom") {
    const label = state.customTopicName || "Free Conversation";
    el.activeTopicLabel.textContent = label;
    state.currentQuestion = `Let's talk about ${label}! What do you like most about it?`;
    state.currentQuestionVi = `Hãy cùng nói về ${label}! Bạn thích điều gì nhất về chủ đề này?`;
    state.currentHint = `I really like ${label} because ___.`;
    state.currentHintVi = `Mình rất thích ${label} vì ___.`;
    state.currentSampleAnswer = `I really like ${label} because it is very interesting and fun.`;
    state.currentVocab = ["interesting (thú vị)", "fun (vui)", "favorite (yêu thích)", "often (thường xuyên)"];
  } else {
    const topic = getTopicById(state.topicId);
    const starter = topic.starters[state.levelId];
    el.activeTopicLabel.textContent = topic.title;
    state.currentQuestion = starter.question;
    state.currentQuestionVi = starter.questionVi;
    state.currentHint = starter.hint;
    state.currentHintVi = starter.hintVi;
    state.currentSampleAnswer = starter.sampleAnswer;
    state.currentVocab = starter.vocab;
  }

  renderCurrentQuestion();
  if (speak && state.autoPlay) {
    speakEnglish(state.currentQuestion);
  }
}

function renderCurrentQuestion() {
  el.questionEn.textContent = state.currentQuestion;
  el.questionVi.textContent = state.currentQuestionVi;
  el.questionVi.classList.add("hidden");

  el.hintTemplate.textContent = state.currentHint;
  el.hintVi.textContent = state.currentHintVi;
  el.lifelinePanel.classList.add("hidden");

  el.vocabChips.innerHTML = (state.currentVocab || [])
    .map((w) => `<span class="vocab-chip">${w}</span>`)
    .join("");
}

function updateStatsUI() {
  const count = state.history.length;
  el.turnCountBadge.textContent = String(count);

  if (count === 0) {
    el.avgScoreLabel.textContent = "— / 10";
    el.historySection.classList.add("hidden");
    return;
  }

  const avg = (
    state.history.reduce((sum, item) => sum + item.reflexScore, 0) / count
  ).toFixed(1);
  el.avgScoreLabel.textContent = `${avg} / 10`;

  el.historySection.classList.remove("hidden");
  el.historyList.innerHTML = [...state.history]
    .reverse()
    .map(
      (item, idx) => `
      <div class="history-item">
        <div class="history-item-head">
          <span>Lượt ${count - idx}: ${escapeHtml(item.question)}</span>
          <span>⭐ ${item.reflexScore}/10</span>
        </div>
        <div><strong>Bạn nói:</strong> ${escapeHtml(item.answer)}</div>
        <div><strong>Chuẩn hơn:</strong> ${escapeHtml(item.correctedSentence)}</div>
      </div>
    `
    )
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* -------------------- API Integration -------------------- */
async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    state.aiConfigured = Boolean(data.aiConfigured);
    updateAiStatusBadge();
  } catch {
    el.aiStatusBadge.textContent = "⚠️ Chế độ ngoại tuyến";
    el.aiStatusBadge.className = "status-pill status-demo";
  }
}

function updateAiStatusBadge() {
  if (state.aiConfigured || state.customApiKey) {
    el.aiStatusBadge.textContent = "● Gemini AI Sẵn sàng";
    el.aiStatusBadge.className = "status-pill status-live";
  } else {
    el.aiStatusBadge.textContent = "● Chế độ Demo (Chưa gắn API Key)";
    el.aiStatusBadge.className = "status-pill status-demo";
  }
}

async function submitAnswer() {
  const userAnswer = el.answerInput.value.trim();
  if (!userAnswer) {
    showToast("Hãy nói hoặc nhập câu trả lời tiếng Anh trước nhé!");
    el.answerInput.focus();
    return;
  }

  if (state.isRecording && state.recognition) {
    state.recognition.stop();
  }

  state.isSubmitting = true;
  el.sendAnswerBtn.disabled = true;
  el.sendAnswerBtn.textContent = "Đang chấm phản xạ...";

  const headers = { "Content-Type": "application/json" };
  if (state.customApiKey) {
    headers["X-Gemini-Key"] = state.customApiKey;
  }

  const reqStart = performance.now();
  try {
    const res = await fetch("/api/practice", {
      method: "POST",
      headers,
      body: JSON.stringify({
        topicId: state.topicId,
        level: state.levelId,
        customTopicName: state.customTopicName,
        question: state.currentQuestion,
        userAnswer,
        history: state.history.map((h) => ({ question: h.question, answer: h.answer }))
      })
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Có lỗi xảy ra, vui lòng thử lại.");
      return;
    }

    const totalMs = Math.round(performance.now() - reqStart);
    renderFeedback(data, userAnswer, totalMs);
  } catch {
    showToast("Không kết nối được máy chủ. Vui lòng kiểm tra mạng.");
  } finally {
    state.isSubmitting = false;
    el.sendAnswerBtn.disabled = false;
    el.sendAnswerBtn.textContent = "Gửi & Chấm phản xạ ✨";
  }
}

function renderFeedback(data, userAnswer, totalMs) {
  el.scoreNumber.textContent = String(data.reflexScore);
  el.praiseText.textContent = data.praise || "Rất tốt!";
  el.latencyMeta.textContent =
    data.mode === "demo"
      ? "Chế độ Demo • Hãy thêm GEMINI_API_KEY để chấm AI toàn diện"
      : `Phản hồi trong ${(totalMs / 1000).toFixed(2)} giây`;

  el.correctedSentence.textContent = data.correctedSentence;
  el.naturalAlternative.textContent =
    data.naturalAlternative && data.naturalAlternative !== data.correctedSentence
      ? `Cách nói khác tự nhiên: "${data.naturalAlternative}"`
      : "";
  el.vietnameseExplanation.textContent = data.vietnameseExplanation;
  el.grammarTip.textContent = data.grammarTip ? `📌 ${data.grammarTip}` : "";

  state.pendingNext = {
    question: data.nextQuestion,
    questionVi: data.nextQuestionVi,
    hint: data.nextHint,
    hintVi: data.nextHintVi
  };

  state.history.push({
    question: state.currentQuestion,
    answer: userAnswer,
    correctedSentence: data.correctedSentence,
    reflexScore: Number(data.reflexScore) || 7
  });

  el.feedbackCard.classList.remove("hidden");
  updateStatsUI();

  if (state.autoPlay) {
    speakEnglish(data.correctedSentence);
  }
}

function goToNextQuestion() {
  if (!state.pendingNext) return;
  state.currentQuestion = state.pendingNext.question;
  state.currentQuestionVi = state.pendingNext.questionVi || "";
  state.currentHint = state.pendingNext.hint || "";
  state.currentHintVi = state.pendingNext.hintVi || "";
  state.currentSampleAnswer = state.pendingNext.hint?.replace(/___/g, "...") || "";
  state.currentVocab = [];
  state.pendingNext = null;

  el.answerInput.value = "";
  el.feedbackCard.classList.add("hidden");
  renderCurrentQuestion();

  if (state.autoPlay) {
    speakEnglish(state.currentQuestion);
  }
}

/* -------------------- Teacher Share & Summary Report -------------------- */
function buildReportText() {
  const topicName =
    state.topicId === "custom"
      ? state.customTopicName || "Free Topic"
      : getTopicById(state.topicId).title;
  const levelName = LEVELS[state.levelId].label;
  const count = state.history.length;
  const avg =
    count > 0
      ? (state.history.reduce((s, h) => s + h.reflexScore, 0) / count).toFixed(1)
      : "0";

  const lines = [
    `BÁO CÁO LUYỆN PHẢN XẠ SPEAKMATE AI`,
    `Chủ đề: ${topicName} | Trình độ: ${levelName}`,
    `Số lượt luyện tập: ${count} | Điểm phản xạ trung bình: ${avg}/10`,
    `---`
  ];

  state.history.forEach((h, i) => {
    lines.push(`${i + 1}. Q: ${h.question}`);
    lines.push(`   Bạn nói: ${h.answer}`);
    lines.push(`   Câu chuẩn: ${h.correctedSentence} (${h.reflexScore}/10)`);
  });

  return lines.join("\n");
}

function openSummaryModal() {
  const count = state.history.length;
  if (count === 0) {
    el.summaryBody.innerHTML =
      "<p>Bạn chưa hoàn thành lượt trả lời nào trong phiên này. Hãy trả lời ít nhất 1 câu hỏi nhé!</p>";
  } else {
    const avg = (
      state.history.reduce((s, h) => s + h.reflexScore, 0) / count
    ).toFixed(1);
    el.summaryBody.innerHTML = `
      <p><strong>Số câu đã luyện:</strong> ${count} câu</p>
      <p><strong>Điểm phản xạ trung bình:</strong> ${avg} / 10</p>
      <div class="history-list">
        ${state.history
          .map(
            (h, i) => `
          <div class="history-item">
            <div><strong>${i + 1}. ${escapeHtml(h.question)}</strong> (${h.reflexScore}/10)</div>
            <div>Bạn nói: ${escapeHtml(h.answer)}</div>
            <div>Chuẩn hơn: ${escapeHtml(h.correctedSentence)}</div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }
  el.summaryModal.classList.remove("hidden");
}

/* -------------------- Events & Init -------------------- */
function bindEvents() {
  el.levelSelector.addEventListener("click", (e) => {
    const card = e.target.closest("[data-level]");
    if (!card) return;
    state.levelId = card.dataset.level;
    renderLevels();
    el.feedbackCard.classList.add("hidden");
    loadStarterQuestion({ speak: true });
  });

  el.topicList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-topic]");
    if (!btn) return;
    state.topicId = btn.dataset.topic;
    renderTopics();
    el.feedbackCard.classList.add("hidden");
    if (state.topicId !== "custom") {
      loadStarterQuestion({ speak: true });
    } else {
      el.customTopicInput.focus();
    }
  });

  el.applyCustomTopicBtn.addEventListener("click", () => {
    state.customTopicName = el.customTopicInput.value.trim();
    if (!state.customTopicName) {
      showToast("Hãy nhập tên chủ đề bạn muốn luyện nhé!");
      return;
    }
    el.feedbackCard.classList.add("hidden");
    loadStarterQuestion({ speak: true });
  });

  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".speed-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.speechRate = Number(btn.dataset.rate) || 0.88;
      showToast(`Đã chỉnh tốc độ đọc: ${btn.textContent.trim()}`);
    });
  });

  el.autoPlayToggle.addEventListener("change", () => {
    state.autoPlay = el.autoPlayToggle.checked;
  });

  el.listenQuestionBtn.addEventListener("click", () => speakEnglish(state.currentQuestion));
  el.toggleViQuestionBtn.addEventListener("click", () => {
    el.questionVi.classList.toggle("hidden");
  });

  el.lifelineBtn.addEventListener("click", () => {
    el.lifelinePanel.classList.toggle("hidden");
  });

  el.listenSampleBtn.addEventListener("click", () => {
    speakEnglish(state.currentSampleAnswer || state.currentHint);
  });

  el.micBtn.addEventListener("click", () => {
    if (!state.recognition) return;
    if (state.isRecording) {
      state.recognition.stop();
    } else {
      try {
        state.recognition.start();
      } catch {
        showToast("Micro đang bận, hãy thử lại sau 1 giây.");
      }
    }
  });

  el.clearInputBtn.addEventListener("click", () => {
    el.answerInput.value = "";
    el.answerInput.focus();
  });

  el.sendAnswerBtn.addEventListener("click", submitAnswer);
  el.answerInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  });

  el.listenCorrectedBtn.addEventListener("click", () => {
    speakEnglish(el.correctedSentence.textContent);
  });

  el.nextQuestionBtn.addEventListener("click", goToNextQuestion);

  el.resetSessionBtn.addEventListener("click", () => {
    state.history = [];
    state.pendingNext = null;
    el.answerInput.value = "";
    el.feedbackCard.classList.add("hidden");
    updateStatsUI();
    loadStarterQuestion({ speak: false });
    showToast("Đã làm mới phiên luyện tập.");
  });

  el.shareTopicBtn.addEventListener("click", async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set("topic", state.topicId);
    shareUrl.searchParams.set("level", state.levelId);
    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      showToast("Đã sao chép link giao bài cho học sinh!");
    } catch {
      showToast(`Link giao bài: ${shareUrl.toString()}`);
    }
  });

  const copyHandler = async () => {
    const text = buildReportText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Đã sao chép báo cáo buổi luyện tập!");
    } catch {
      showToast("Không thể tự động sao chép, vui lòng thử lại.");
    }
  };
  el.copyReportBtn.addEventListener("click", copyHandler);
  el.modalCopyReportBtn.addEventListener("click", copyHandler);

  el.summaryBtn.addEventListener("click", openSummaryModal);

  el.settingsBtn.addEventListener("click", () => {
    populateVoiceSelect();
    el.customKeyInput.value = state.customApiKey;
    el.settingsModal.classList.remove("hidden");
  });

  el.saveSettingsBtn.addEventListener("click", () => {
    state.selectedVoiceURI = el.voiceSelect.value || "";
    state.customApiKey = el.customKeyInput.value.trim();
    localStorage.setItem(STORAGE_KEY_VOICE, state.selectedVoiceURI);
    if (state.customApiKey) {
      localStorage.setItem(STORAGE_KEY_API, state.customApiKey);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
    }
    updateAiStatusBadge();
    el.settingsModal.classList.add("hidden");
    showToast("Đã lưu cài đặt!");
  });

  document.querySelectorAll("[data-close-modal]").forEach((node) => {
    node.addEventListener("click", () => {
      document.getElementById(node.dataset.closeModal).classList.add("hidden");
    });
  });
}

function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const topic = params.get("topic");
  const level = params.get("level");
  if (level && LEVELS[level]) {
    state.levelId = level;
  }
  if (topic && TOPICS.some((t) => t.id === topic)) {
    state.topicId = topic;
  }
}

function init() {
  applyUrlParams();
  renderLevels();
  renderTopics();
  bindEvents();
  initSpeechRecognition();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = populateVoiceSelect;
    populateVoiceSelect();
  }
  loadStarterQuestion({ speak: false });
  updateStatsUI();
  checkHealth();
}

init();
