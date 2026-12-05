import type { Homework, Sentence, SentenceStatus, StudentResult, Word, WordSet } from "./types";

// 이번 단계의 예시 데이터. 다음 단계에서 실제 저장소로 교체합니다.
export const SAMPLE_SETS: WordSet[] = [
  { id: "s1", title: "Lesson 1 · My New School", grade: 1, unit: 1, description: "새 학기, 친구와 학교생활 표현" },
  { id: "s2", title: "Lesson 3 · Healthy Life", grade: 1, unit: 3, description: "건강한 생활 습관 표현" },
  { id: "s3", title: "Lesson 2 · Let's Travel", grade: 2, unit: 2, description: "여행과 문화 체험 표현" },
  { id: "s4", title: "Lesson 4 · Science Around Us", grade: 3, unit: 4, description: "과학, 발명, 환경 표현" },
  { id: "s5", title: "Lesson 5 · Future Jobs", grade: 2, unit: 5, description: "아직 단어를 넣지 않은 세트" },
];

type Row = [
  word: string,
  meaning: string,
  pos: string,
  textbook: [text: string, form: string, ko: string],
  ai?: [text: string, form: string, ko: string, status: SentenceStatus],
];

const ROWS: Record<string, Row[]> = {
  s1: [
    ["friendly", "친절한, 다정한", "adj", ["Everyone in my class is very friendly.", "friendly", "우리 반 모두 정말 친절하다."], ["The new teacher has a friendly smile.", "friendly", "새 선생님은 다정한 미소를 지니셨다.", "approved"]],
    ["introduce", "소개하다", "v", ["Let me introduce myself.", "introduce", "제 소개를 할게요."], ["She introduced her best friend to the class.", "introduced", "그녀는 반 친구들에게 단짝을 소개했다.", "pending"]],
    ["favorite", "가장 좋아하는", "adj", ["My favorite subject is science.", "favorite", "내가 가장 좋아하는 과목은 과학이다."], ["What is your favorite food?", "favorite", "네가 가장 좋아하는 음식은 뭐니?", "approved"]],
    ["club", "동아리", "n", ["I want to join the dance club.", "club", "나는 댄스 동아리에 들고 싶다."], ["The club meets every Friday after school.", "club", "그 동아리는 매주 금요일 방과 후에 모인다.", "rejected"]],
    ["join", "가입하다, 함께하다", "v", ["Why don't you join our club?", "join", "우리 동아리에 들어오는 게 어때?"], ["Many students joined the soccer team this year.", "joined", "올해 많은 학생이 축구부에 들어왔다.", "pending"]],
    ["subject", "과목", "n", ["Math is a difficult subject for me.", "subject", "수학은 나에게 어려운 과목이다."], ["We have six subjects on Monday.", "subjects", "우리는 월요일에 여섯 과목을 배운다.", "approved"]],
  ],
  s2: [
    ["exercise", "운동하다", "v", ["I exercise for 30 minutes every day.", "exercise", "나는 매일 30분씩 운동한다."], ["Exercising in the morning makes me feel great.", "Exercising", "아침 운동은 기분을 좋게 해 준다.", "approved"]],
    ["habit", "습관", "n", ["Eating breakfast is a good habit.", "habit", "아침을 먹는 것은 좋은 습관이다."], ["He has a habit of drinking water before bed.", "habit", "그는 자기 전에 물을 마시는 습관이 있다.", "pending"]],
    ["healthy", "건강한", "adj", ["Vegetables keep your body healthy.", "healthy", "채소는 몸을 건강하게 지켜 준다."], ["My grandmother is always healthy and happy.", "healthy", "우리 할머니는 늘 건강하고 행복하시다.", "approved"]],
    ["skip", "거르다, 빼먹다", "v", ["Don't skip breakfast.", "skip", "아침을 거르지 마."], ["I skipped lunch because I was busy.", "skipped", "나는 바빠서 점심을 걸렀다.", "pending"]],
    ["sleep", "자다", "v", ["You should sleep at least eight hours.", "sleep", "적어도 8시간은 자야 한다."], ["The baby is sleeping on the sofa.", "sleeping", "아기가 소파에서 자고 있다.", "approved"]],
  ],
  s3: [
    ["travel", "여행하다", "v", ["I want to travel around the world.", "travel", "나는 세계 여행을 하고 싶다."], ["They traveled to Jeju by plane.", "traveled", "그들은 비행기로 제주에 여행 갔다.", "approved"]],
    ["visit", "방문하다", "v", ["We visited a famous museum in Paris.", "visited", "우리는 파리의 유명한 박물관을 방문했다."], ["Please visit my blog sometime.", "visit", "언제 내 블로그에 한번 들러 줘.", "pending"]],
    ["culture", "문화", "n", ["Food is an important part of culture.", "culture", "음식은 문화의 중요한 부분이다."], ["I learned about Korean culture at the festival.", "culture", "나는 축제에서 한국 문화를 배웠다.", "approved"]],
    ["experience", "경험", "n", ["It was an amazing experience.", "experience", "그것은 놀라운 경험이었다."], ["Traveling alone gave me a new experience.", "experience", "혼자 여행하며 새로운 경험을 했다.", "pending"]],
    ["plan", "계획하다", "v", ["We planned our trip for months.", "planned", "우리는 몇 달 동안 여행을 계획했다."], ["What do you plan to do this summer?", "plan", "이번 여름에 뭘 할 계획이니?", "approved"]],
  ],
  s4: [
    ["discover", "발견하다", "v", ["Scientists discovered a new planet.", "discovered", "과학자들이 새 행성을 발견했다."], ["You can discover many things in nature.", "discover", "자연에서 많은 것을 발견할 수 있다.", "approved"]],
    ["invent", "발명하다", "v", ["Who invented the telephone?", "invented", "누가 전화기를 발명했을까?"], ["My dream is to invent a flying car.", "invent", "내 꿈은 하늘을 나는 자동차를 발명하는 것이다.", "pending"]],
    ["solve", "해결하다, 풀다", "v", ["We need to solve this problem together.", "solve", "우리는 이 문제를 함께 해결해야 한다."], ["She solved the puzzle in five minutes.", "solved", "그녀는 5분 만에 퍼즐을 풀었다.", "approved"]],
    ["environment", "환경", "n", ["We should protect the environment.", "environment", "우리는 환경을 보호해야 한다."], ["The environment of the office is quiet.", "environment", "사무실 환경은 조용하다.", "rejected"]],
    ["protect", "보호하다", "v", ["Trees protect the soil from rain.", "protect", "나무는 비로부터 흙을 보호한다."], ["Wear a helmet to protect your head.", "protect", "머리를 보호하려면 헬멧을 써라.", "pending"]],
  ],
};

export const SAMPLE_WORDS: Word[] = [];
export const SAMPLE_SENTENCES: Sentence[] = [];

for (const set of SAMPLE_SETS) {
  (ROWS[set.id] ?? []).forEach((row, i) => {
    const [word, meaning, pos, tb, ai] = row;
    const wordId = `${set.id}-w${i + 1}`;
    SAMPLE_WORDS.push({ id: wordId, setId: set.id, word, meaning, partOfSpeech: pos });
    SAMPLE_SENTENCES.push({
      id: `${wordId}-tb`,
      wordId,
      text: tb[0],
      answerForm: tb[1],
      translation: tb[2],
      source: "textbook",
      unit: set.unit,
      status: "approved",
    });
    if (ai) {
      SAMPLE_SENTENCES.push({
        id: `${wordId}-ai`,
        wordId,
        text: ai[0],
        answerForm: ai[1],
        translation: ai[2],
        source: "ai",
        unit: null,
        status: ai[3],
      });
    }
  });
}

export const SAMPLE_HOMEWORKS: Homework[] = [
  { id: "h1", title: "1단원 단어 숙제", setId: "s1", className: "1학년 3반", dueDate: "2026-11-25" },
  { id: "h2", title: "3단원 건강 표현", setId: "s2", className: "1학년 3반", dueDate: "2026-11-28" },
  { id: "h3", title: "여행 단어 확인", setId: "s3", className: "2학년 1반", dueDate: "2026-11-20" },
  { id: "h4", title: "과학 단원 미리 보기", setId: "s4", className: "3학년 2반", dueDate: "2026-12-02" },
];

/** 예시 학생(로그인한 학생)이 속한 반 */
export const SAMPLE_STUDENT_CLASS = "1학년 3반";

const NAMES: Record<string, string[]> = {
  "1학년 3반": ["김하늘", "이도윤", "박서연", "최민준", "정지우", "강예은", "윤시우", "한소율"],
  "2학년 1반": ["오지호", "서하린", "임주원", "신채아", "조은우", "배수아"],
  "3학년 2반": ["권태윤", "황다인", "송유준", "문가온", "남지안"],
};

function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

export const SAMPLE_RESULTS: StudentResult[] = SAMPLE_HOMEWORKS.flatMap((hw, hi) => {
  const words = SAMPLE_WORDS.filter((w) => w.setId === hw.setId);
  const rng = seeded(hi + 7);
  return (NAMES[hw.className] ?? []).map((studentName, si) => {
    const submitted = hw.id === "h4" ? si < 1 : rng() > 0.2;
    const wrong = submitted ? words.filter(() => rng() > 0.72).map((w) => w.id) : [];
    return {
      studentName,
      homeworkId: hw.id,
      total: words.length,
      score: submitted ? words.length - wrong.length : 0,
      submittedAt: submitted ? `2026-11-${String(18 + ((si + hi) % 3)).padStart(2, "0")}T1${si % 10}:2${hi}:00` : null,
      wrongWordIds: wrong,
    };
  });
});

/** 예시 학생의 지난 기록 */
export const SAMPLE_STUDENT_PROGRESS = {
  completedHomeworkIds: ["h1"],
  lastScores: { h1: { score: 5, total: 6, wrongWordIds: ["s1-w5"] } } as Record<string, { score: number; total: number; wrongWordIds: string[] }>,
  studyDaysAgo: [0, 1, 2, 3, 6, 9],
  cardsStudied: 42,
};
