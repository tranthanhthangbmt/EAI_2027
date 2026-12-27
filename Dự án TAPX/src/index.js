/**
 * SpeakMate AI - Cloudflare Worker Backend
 * Handles API requests (/api/health, /api/practice) and delegates static assets to env.ASSETS.
 */

const ALLOWED_LEVELS = new Set(["beginner", "elementary"]);

const TOPIC_DESCRIPTIONS = {
  "my-family": "My Family (Gia đình: thành viên, nghề nghiệp, sở thích, hoạt động cùng gia đình)",
  "daily-routines": "Daily Routines (Thói quen hằng ngày: giờ thức dậy, đi học, ăn uống, giải trí, đi ngủ)",
  "favorite-food": "Favorite Food & Drinks (Ẩm thực: món ăn, đồ uống yêu thích, bữa sáng/trưa/tối, hương vị)",
  "school-hobbies": "School & Hobbies (Trường học & Sở thích: môn học, bạn bè, thể thao, âm nhạc, đọc sách)",
  "greetings-intro": "Greetings & Introductions (Chào hỏi & Giới thiệu bản thân: tên, tuổi, quê quán, ước mơ)",
  "weather-weekend": "Weather & Weekend (Thời tiết & Cuối tuần: nắng mưa, kế hoạch cuối tuần, đi chơi)",
  "custom": "General Everyday English Conversation (Giao tiếp tiếng Anh hằng ngày phù hợp học sinh)"
};

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    correctedSentence: {
      type: "STRING",
      description: "The student's sentence corrected for grammar and naturalness in American English. If already great, keep it or slightly polish it."
    },
    naturalAlternative: {
      type: "STRING",
      description: "An alternative natural way a native speaker of the same age/level might say this."
    },
    vietnameseExplanation: {
      type: "STRING",
      description: "Short, friendly, encouraging explanation in Vietnamese (2-3 sentences max) explaining any grammar/vocabulary fix or praising what they did well."
    },
    grammarTip: {
      type: "STRING",
      description: "One concise takeaway tip in Vietnamese (e.g., 'Lưu ý: Danh từ tập hợp như family đi với động từ chia số ít (has).')."
    },
    reflexScore: {
      type: "INTEGER",
      description: "Reflex & communication score from 1 to 10, encouraging for beginners."
    },
    praise: {
      type: "STRING",
      description: "Short encouraging praise in Vietnamese (e.g., 'Tuyệt vời!', 'Rất tự tin!', 'Cố lên, gần đúng rồi!')."
    },
    nextQuestion: {
      type: "STRING",
      description: "The next short, engaging follow-up question in English matching the student's level and topic."
    },
    nextQuestionVi: {
      type: "STRING",
      description: "Accurate Vietnamese translation of nextQuestion."
    },
    nextHint: {
      type: "STRING",
      description: "A fill-in-the-blank sentence template in English to help the student answer nextQuestion (e.g., 'My favorite subject is ___ because ___.')."
    },
    nextHintVi: {
      type: "STRING",
      description: "Vietnamese meaning/guide for nextHint."
    }
  },
  required: [
    "correctedSentence",
    "naturalAlternative",
    "vietnameseExplanation",
    "grammarTip",
    "reflexScore",
    "praise",
    "nextQuestion",
    "nextQuestionVi",
    "nextHint",
    "nextHintVi"
  ]
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders
    }
  });
}

function buildSystemPrompt(topicId, level, customTopicName) {
  const topicDesc =
    topicId === "custom" && customTopicName
      ? `Chủ đề tự chọn: ${customTopicName}`
      : TOPIC_DESCRIPTIONS[topicId] || TOPIC_DESCRIPTIONS["my-family"];

  const levelDesc =
    level === "beginner"
      ? "Mới bắt đầu (Beginner / Pre-A1 - A1): Dùng từ vựng rất đơn giản, câu hỏi ngắn 5-10 từ, chấm điểm khích lệ (thường 7-10 nếu đúng ý), sửa lỗi nhẹ nhàng."
      : "Cơ bản (Elementary / A1 - A2): Dùng câu giao tiếp tự nhiên hằng ngày, câu hỏi 7-14 từ, khuyến khích mở rộng ý với 'because', 'and', 'usually'.";

  return [
    "Bạn là SpeakMate AI — trợ lý gia sư tiếng Anh thân thiện, chuyên luyện nghe-nói phản xạ cho học sinh phổ thông Việt Nam (Tiểu học đến THPT) và người mới bắt đầu.",
    `Chủ đề hiện tại: ${topicDesc}`,
    `Trình độ người học: ${levelDesc}`,
    "",
    "NGUYÊN TẮC SƯ PHẠM & AN TOÀN:",
    "1. Chỉ giao tiếp trong phạm vi giáo dục, lành mạnh, phù hợp lứa tuổi học sinh. Nếu người học nói nội dung không phù hợp hoặc lạc đề hoàn toàn, hãy nhẹ nhàng hướng họ quay lại chủ đề bằng tiếng Việt.",
    "2. Phản hồi sát tâm lý người Việt: Không chấm điểm máy móc hay chê bai. Luôn khen ngợi nỗ lực trước, sau đó mới sửa 1-2 lỗi quan trọng nhất (chia động từ, thì, mạo từ, giới từ, dùng từ tự nhiên).",
    "3. Giải thích lỗi sai thật ngắn gọn, dễ hiểu bằng tiếng Việt (không dùng thuật ngữ ngữ pháp quá hàn lâm với học sinh nhỏ).",
    "4. Luôn giữ mạch hội thoại liên tục bằng cách đặt 1 câu hỏi tiếp nối ngắn gọn, tự nhiên kèm 1 gợi ý mẫu câu ('Phao cứu sinh') để học sinh không bị đứng hình.",
    "5. Nếu học sinh trả lời quá ngắn hoặc chỉ 1-2 từ, vẫn công nhận ý đúng, gợi ý cách nói thành câu hoàn chỉnh, và cho điểm khích lệ hợp lý (ví dụ 6-7/10)."
  ].join("\n");
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-6)
    .filter(
      (item) =>
        item &&
        typeof item.question === "string" &&
        typeof item.answer === "string"
    )
    .map((item) => ({
      question: item.question.slice(0, 300),
      answer: item.answer.slice(0, 500)
    }));
}

async function callGemini({ apiKey, model, systemPrompt, question, userAnswer, history }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const historyText =
    history.length > 0
      ? "Lịch sử hội thoại gần đây:\n" +
        history
          .map((h, i) => `Lượt ${i + 1} - AI hỏi: "${h.question}" | Học sinh đáp: "${h.answer}"`)
          .join("\n") +
        "\n\n"
      : "";

  const userPrompt = [
    historyText,
    `Câu hỏi hiện tại của AI: "${question}"`,
    `Câu trả lời của học sinh: "${userAnswer}"`,
    "",
    "Hãy đánh giá câu trả lời, sửa lỗi (nếu có), giải thích ngắn gọn bằng tiếng Việt, chấm điểm phản xạ (1-10), và đặt câu hỏi tiếp theo kèm phao cứu sinh."
  ].join("\n");

  const payload = {
    system_instruction: {
      parts: [{ text: systemPrompt }]
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 700,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA
    }
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    const error = new Error(`Gemini API returned ${response.status}`);
    error.status = response.status;
    error.details = errBody.slice(0, 400);
    throw error;
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Empty response from Gemini API");
  }

  return JSON.parse(rawText);
}

/**
 * Local rule-based demo fallback when GEMINI_API_KEY is not configured yet.
 * Helps teachers/evaluators preview the UX immediately after cloning.
 */
function buildDemoFeedback(userAnswer, topicId) {
  const trimmed = userAnswer.trim();
  let corrected = trimmed;
  let explanation =
    "Bạn đã phản xạ rất tự tin! (Chế độ Demo: hãy cấu hình GEMINI_API_KEY trên Cloudflare để nhận phân tích AI chuyên sâu cho mọi câu trả lời.)";
  let grammarTip = "Mẹo nhỏ: Luôn kiểm tra chia động từ số ít/số nhiều với chủ ngữ nhé.";
  let score = 8;

  // Catch the classic example from the proposal doc: "My family have four people"
  if (/\bmy family have\b/i.test(trimmed)) {
    corrected = trimmed.replace(/\bmy family have\b/gi, "My family has");
    explanation =
      "Câu của bạn rất rõ ý! Tuy nhiên, 'My family' là danh từ tập hợp số ít nên động từ 'have' cần chia thành 'has'.";
    grammarTip = "Chủ ngữ số ít (My family, He, She, It) đi với 'has', không dùng 'have'.";
    score = 8;
  } else if (/\bi very like\b/i.test(trimmed)) {
    corrected = trimmed.replace(/\bi very like\b/gi, "I really like");
    explanation =
      "Trong tiếng Anh, chúng ta không dùng 'very' đứng trước động từ 'like'. Hãy dùng 'really like' hoặc 'like ... very much' nhé!";
    grammarTip = "Dùng 'really + động từ' thay cho 'very + động từ'.";
    score = 7;
  } else if (!/[.!?]$/.test(corrected)) {
    corrected = `${corrected.charAt(0).toUpperCase()}${corrected.slice(1)}.`;
  }

  const demoFollowUps = {
    "my-family": {
      nextQuestion: "What do you and your family usually do together on weekends?",
      nextQuestionVi: "Bạn và gia đình thường làm gì cùng nhau vào cuối tuần?",
      nextHint: "On weekends, my family and I usually ___ together.",
      nextHintVi: "Vào cuối tuần, gia đình tôi và tôi thường ___ cùng nhau."
    },
    "daily-routines": {
      nextQuestion: "What time do you usually go to school or start studying?",
      nextQuestionVi: "Bạn thường đi học hoặc bắt đầu học lúc mấy giờ?",
      nextHint: "I usually go to school at ___ in the morning.",
      nextHintVi: "Tôi thường đi học lúc ___ giờ sáng."
    },
    "favorite-food": {
      nextQuestion: "Do you like cooking, or do you prefer eating out?",
      nextQuestionVi: "Bạn thích tự nấu ăn hay thích đi ăn ngoài hơn?",
      nextHint: "I prefer ___ because it is ___.",
      nextHintVi: "Tôi thích ___ hơn vì nó ___."
    },
    "school-hobbies": {
      nextQuestion: "What is your favorite subject at school, and why?",
      nextQuestionVi: "Môn học yêu thích của bạn ở trường là gì và tại sao?",
      nextHint: "My favorite subject is ___ because it is very ___.",
      nextHintVi: "Môn học yêu thích của tôi là ___ vì nó rất ___."
    }
  };

  const followUp = demoFollowUps[topicId] || demoFollowUps["my-family"];

  return {
    correctedSentence: corrected,
    naturalAlternative: corrected,
    vietnameseExplanation: explanation,
    grammarTip,
    reflexScore: score,
    praise: "Rất cố gắng! 👍",
    ...followUp,
    mode: "demo"
  };
}

export async function handleApiRequest(request, env) {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Gemini-Key"
      }
    });
  }

  if (url.pathname === "/api/health" && request.method === "GET") {
    return jsonResponse({
      ok: true,
      service: "SpeakMate AI",
      aiConfigured: Boolean(env?.GEMINI_API_KEY),
      model: env?.GEMINI_MODEL || "gemini-3.5-flash-lite"
    });
  }

  if (url.pathname === "/api/practice" && request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ (JSON)." }, 400);
    }

    const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "my-family";
    const level = ALLOWED_LEVELS.has(body.level) ? body.level : "beginner";
    const customTopicName =
      typeof body.customTopicName === "string" ? body.customTopicName.trim().slice(0, 80) : "";
    const question = typeof body.question === "string" ? body.question.trim().slice(0, 300) : "";
    const userAnswer =
      typeof body.userAnswer === "string" ? body.userAnswer.trim().slice(0, 500) : "";
    const history = sanitizeHistory(body.history);

    if (!userAnswer) {
      return jsonResponse(
        { error: "Vui lòng nói hoặc nhập câu trả lời bằng tiếng Anh trước khi gửi." },
        400
      );
    }

    if (!question) {
      return jsonResponse({ error: "Thiếu câu hỏi hiện tại." }, 400);
    }

    const headerKey = request.headers.get("X-Gemini-Key")?.trim();
    const apiKey = env?.GEMINI_API_KEY || headerKey;
    const model = env?.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      const demoResult = buildDemoFeedback(userAnswer, topicId);
      return jsonResponse(demoResult, 200);
    }

    const startTime = Date.now();
    try {
      const systemPrompt = buildSystemPrompt(topicId, level, customTopicName);
      const result = await callGemini({
        apiKey,
        model,
        systemPrompt,
        question,
        userAnswer,
        history
      });

      const clampedScore = Math.min(10, Math.max(1, Number(result.reflexScore) || 7));
      return jsonResponse({
        ...result,
        reflexScore: clampedScore,
        latencyMs: Date.now() - startTime,
        mode: "gemini"
      });
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "gemini_error",
          status: err.status || 500,
          message: err.message
        })
      );

      if (err.status === 401 || err.status === 403) {
        return jsonResponse(
          { error: "API Key Gemini không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại cấu hình." },
          502
        );
      }

      if (err.status === 429) {
        return jsonResponse(
          { error: "Hệ thống đang có nhiều lượt luyện tập cùng lúc. Bạn đợi vài giây rồi thử lại nhé!" },
          429
        );
      }

      return jsonResponse(
        { error: "Không thể kết nối gia sư AI lúc này. Vui lòng thử lại sau giây lát." },
        502
      );
    }
  }

  return jsonResponse({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApiRequest(request, env, ctx);
    }
    if (env?.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("SpeakMate AI Worker is running.", { status: 200 });
  }
};
