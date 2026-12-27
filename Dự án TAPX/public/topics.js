/**
 * SpeakMate AI - Curriculum Topics, Levels, and "Phao cứu sinh" (Lifeline Hints)
 * Aligned with Vietnamese K-12 English curriculum & the SpeakMate AI proposal.
 */

export const LEVELS = {
  beginner: {
    id: "beginner",
    label: "Mới bắt đầu",
    badge: "Pre-A1 / A1",
    description: "Từ vựng quen thuộc, câu ngắn, tốc độ nghe chậm rãi.",
    defaultRate: 0.78
  },
  elementary: {
    id: "elementary",
    label: "Cơ bản",
    badge: "A1 / A2",
    description: "Giao tiếp tự nhiên hằng ngày, luyện mở rộng ý.",
    defaultRate: 0.92
  }
};

export const TOPICS = [
  {
    id: "my-family",
    icon: "👨‍👩‍👧‍👦",
    title: "My Family",
    titleVi: "Gia đình của tôi",
    isCore: true,
    description: "Giới thiệu thành viên, nghề nghiệp và hoạt động cùng gia đình.",
    starters: {
      beginner: {
        question: "How many people are there in your family?",
        questionVi: "Gia đình bạn có bao nhiêu người?",
        hint: "There are ___ people in my family: my parents, my ___, and me.",
        hintVi: "Nhà mình có ___ người: bố mẹ, ___ và mình.",
        sampleAnswer: "My family has four people: my parents, my sister, and me.",
        vocab: ["parents (bố mẹ)", "brother (anh/em trai)", "sister (chị/em gái)", "live with (sống cùng)"]
      },
      elementary: {
        question: "Who are you closest to in your family, and why?",
        questionVi: "Bạn thân thiết với ai nhất trong gia đình và vì sao?",
        hint: "I am closest to my ___ because we often ___ together.",
        hintVi: "Mình thân nhất với ___ vì chúng mình thường ___ cùng nhau.",
        sampleAnswer: "I am closest to my mother because she always listens to me and cooks delicious meals.",
        vocab: ["closest to (thân nhất với)", "share stories (chia sẻ chuyện)", "kind (tốt bụng)", "supportive (luôn ủng hộ)"]
      }
    }
  },
  {
    id: "daily-routines",
    icon: "⏰",
    title: "Daily Routines",
    titleVi: "Thói quen hằng ngày",
    isCore: true,
    description: "Nói về giờ thức dậy, đi học, ăn uống và sinh hoạt mỗi ngày.",
    starters: {
      beginner: {
        question: "What time do you usually wake up in the morning?",
        questionVi: "Bạn thường thức dậy lúc mấy giờ vào buổi sáng?",
        hint: "I usually wake up at ___ o'clock in the morning.",
        hintVi: "Mình thường thức dậy lúc ___ giờ sáng.",
        sampleAnswer: "I usually wake up at six o'clock in the morning.",
        vocab: ["wake up (thức dậy)", "brush my teeth (đánh răng)", "have breakfast (ăn sáng)", "go to school (đi học)"]
      },
      elementary: {
        question: "What do you usually do after finishing school in the afternoon?",
        questionVi: "Bạn thường làm gì sau khi tan học vào buổi chiều?",
        hint: "After school, I usually ___ and then I ___.",
        hintVi: "Sau giờ học, mình thường ___ và sau đó ___.",
        sampleAnswer: "After school, I usually play badminton with my friends and then do my homework.",
        vocab: ["after school (sau giờ học)", "take a rest (nghỉ ngơi)", "do homework (làm bài tập)", "help my parents (giúp bố mẹ)"]
      }
    }
  },
  {
    id: "favorite-food",
    icon: "🍜",
    title: "Favorite Food & Drinks",
    titleVi: "Ẩm thực & Đồ uống",
    isCore: true,
    description: "Chia sẻ món ăn, thức uống yêu thích và hương vị quen thuộc.",
    starters: {
      beginner: {
        question: "What is your favorite food?",
        questionVi: "Món ăn yêu thích của bạn là gì?",
        hint: "My favorite food is ___. It is very delicious!",
        hintVi: "Món ăn yêu thích của mình là ___. Nó rất ngon!",
        sampleAnswer: "My favorite food is pho because the soup is very delicious.",
        vocab: ["delicious (ngon)", "spicy (cay)", "sweet (ngọt)", "milk tea (trà sữa)", "noodles (mì/phở)"]
      },
      elementary: {
        question: "What do you usually eat for breakfast, and do you like it?",
        questionVi: "Bạn thường ăn gì vào bữa sáng và bạn có thích món đó không?",
        hint: "For breakfast, I usually have ___ because it is ___ and gives me energy.",
        hintVi: "Bữa sáng mình thường ăn ___ vì nó ___ và cho mình năng lượng.",
        sampleAnswer: "For breakfast, I usually have bread with eggs because it is quick and tasty.",
        vocab: ["tasty (ngon miệng)", "healthy (lành mạnh)", "quick (nhanh gọn)", "energy (năng lượng)"]
      }
    }
  },
  {
    id: "school-hobbies",
    icon: "🎒",
    title: "School & Hobbies",
    titleVi: "Trường học & Sở thích",
    isCore: true,
    description: "Môn học yêu thích, bạn bè ở trường và hoạt động giải trí.",
    starters: {
      beginner: {
        question: "What do you like doing in your free time?",
        questionVi: "Bạn thích làm gì vào thời gian rảnh?",
        hint: "In my free time, I like ___ and ___.",
        hintVi: "Vào thời gian rảnh, mình thích ___ và ___.",
        sampleAnswer: "In my free time, I like listening to music and playing football.",
        vocab: ["free time (thời gian rảnh)", "listen to music (nghe nhạc)", "read books (đọc sách)", "play sports (chơi thể thao)"]
      },
      elementary: {
        question: "Which subject at school do you enjoy the most, and why?",
        questionVi: "Bạn thích môn học nào nhất ở trường và tại sao?",
        hint: "I enjoy ___ the most because my teacher is ___ and the lessons are ___.",
        hintVi: "Mình thích môn ___ nhất vì thầy/cô rất ___ và bài học rất ___.",
        sampleAnswer: "I enjoy English the most because it helps me talk with people around the world.",
        vocab: ["subject (môn học)", "interesting (thú vị)", "helpful (hữu ích)", "practice (luyện tập)"]
      }
    }
  },
  {
    id: "greetings-intro",
    icon: "👋",
    title: "Greetings & Introductions",
    titleVi: "Chào hỏi & Giới thiệu",
    isCore: false,
    description: "Làm quen bạn mới, giới thiệu tên, quê quán và ước mơ.",
    starters: {
      beginner: {
        question: "Hello! What is your name and where are you from?",
        questionVi: "Xin chào! Bạn tên là gì và bạn đến từ đâu?",
        hint: "Hi! My name is ___. I am from ___.",
        hintVi: "Chào bạn! Mình tên là ___. Mình đến từ ___.",
        sampleAnswer: "Hi! My name is Minh. I am from Dak Lak, Vietnam.",
        vocab: ["name (tên)", "from (đến từ)", "student (học sinh)", "nice to meet you (rất vui được gặp bạn)"]
      },
      elementary: {
        question: "Tell me a little about your hometown. What do you like about it?",
        questionVi: "Hãy kể một chút về quê hương bạn. Bạn thích điều gì ở đó?",
        hint: "I live in ___. I really like it because the people are ___ and the weather is ___.",
        hintVi: "Mình sống ở ___. Mình rất thích nơi đây vì mọi người ___ và thời tiết ___.",
        sampleAnswer: "I live in Buon Ma Thuot. I really like it because the people are friendly and the coffee is famous.",
        vocab: ["hometown (quê hương)", "friendly (thân thiện)", "peaceful (yên bình)", "famous for (nổi tiếng về)"]
      }
    }
  },
  {
    id: "weather-weekend",
    icon: "☀️",
    title: "Weather & Weekend",
    titleVi: "Thời tiết & Cuối tuần",
    isCore: false,
    description: "Trò chuyện về thời tiết hôm nay và dự định cuối tuần.",
    starters: {
      beginner: {
        question: "How is the weather today in your city?",
        questionVi: "Thời tiết hôm nay ở chỗ bạn thế nào?",
        hint: "Today the weather is ___ and ___.",
        hintVi: "Hôm nay thời tiết ___ và ___.",
        sampleAnswer: "Today the weather is sunny and cool.",
        vocab: ["sunny (nắng)", "rainy (mưa)", "cloudy (nhiều mây)", "cool (mát mẻ)", "warm (ấm áp)"]
      },
      elementary: {
        question: "What are your plans for this weekend?",
        questionVi: "Kế hoạch cuối tuần này của bạn là gì?",
        hint: "This weekend, I plan to ___ with ___ if the weather is nice.",
        hintVi: "Cuối tuần này mình dự định ___ cùng ___ nếu thời tiết đẹp.",
        sampleAnswer: "This weekend, I plan to visit my grandparents and ride my bike in the park.",
        vocab: ["plan to (dự định)", "hang out (đi chơi)", "visit (thăm)", "relax (thư giãn)"]
      }
    }
  }
];

export function getTopicById(id) {
  return TOPICS.find((t) => t.id === id) || TOPICS[0];
}
