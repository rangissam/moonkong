// 클래스카드 Google Play 리뷰 분석 결과 (2026-12-11 수집). 원문 대신 요약만 담는다.
// 테스트 문제의 context 문장은 문콩이 직접 쓴 예문이다(교과서 원문 아님).
export const REVIEW_EVIDENCE = {
  meta: {
    title: "클래스카드 Google Play 리뷰 분석 — 문콩 AI 유사 정답 채점 기능의 근거",
    source: "Google Play 스토어 · 클래스카드 | 영어쌤 1/3이 선택한 스마트 단어장 (CLASSCARD)",
    sourceUrl: "https://play.google.com/store/apps/details?id=classcard.net&hl=ko",
    collectedAt: "2026-12-11",
    appRating: 4.2,
    appReviewCount: "약 3.1만 개 (스토어 표시 기준)",
    sampleSize: 520,
    samplePeriod: "2018년 12월 ~ 2026년 12월 (2026년 리뷰 297개)",
    sampleSort: "스토어 '관련성순' 상위 리뷰",
    method:
      "리뷰 본문을 키워드로 유형 분류. 한 리뷰가 여러 유형에 함께 집계될 수 있음. '공감'은 '이 리뷰가 유용하다'를 누른 사용자 수.",
    note: "리뷰 원문은 저작권·개인정보를 고려해 요약문으로만 표기",
  },
  starDistribution: [
    {
      star: 5,
      count: 232,
    },
    {
      star: 4,
      count: 84,
    },
    {
      star: 3,
      count: 46,
    },
    {
      star: 2,
      count: 43,
    },
    {
      star: 1,
      count: 115,
    },
  ],
  complaintCategories: [
    {
      id: "keyboard",
      label: "전용 키보드(Green Board)",
      count: 84,
      helpful: 711,
      avgHelpful: 8.5,
      highlight: false,
      summary:
        "2026년 9월 업데이트 후 급증. 천지인 고정·배열 차이로 오타. 이후 옵션 추가로 대부분 해결 중",
    },
    {
      id: "selfstudy",
      label: "혼자 공부 지원 부족",
      count: 70,
      helpful: 4408,
      avgHelpful: 63.0,
      highlight: false,
      summary: "클래스 없이 학습 시 안내문, 모바일 세트 수정 불가, 별표 단어 모으기·초기화 요청",
    },
    {
      id: "speaking",
      label: "스피킹·음성 인식 판정",
      count: 62,
      helpful: 3422,
      avgHelpful: 55.2,
      highlight: false,
      summary: "정확히 발음해도 실패, 짧은 단어 인식 불가",
    },
    {
      id: "sound",
      label: "효과음·진동·모션",
      count: 48,
      helpful: 2199,
      avgHelpful: 45.8,
      highlight: false,
      summary: "바뀐 효과음이 거슬림, 소리 끄기 기능 없음",
    },
    {
      id: "bug",
      label: "버그·튕김·렉",
      count: 47,
      helpful: 2165,
      avgHelpful: 46.1,
      highlight: false,
      summary: "학습 중 튕김, 진행 기록 유실",
    },
    {
      id: "test",
      label: "테스트 방식(자동 넘김·이탈 경고)",
      count: 31,
      helpful: 1022,
      avgHelpful: 33.0,
      highlight: false,
      summary: "자동으로 다음 문제로 넘어감, 상단바만 내려도 이탈 경고",
    },
    {
      id: "grading",
      label: "정답 판정(동의어·유사 답안 오답)",
      count: 13,
      helpful: 1095,
      avgHelpful: 84.2,
      highlight: true,
      summary:
        "뜻이 같거나 표현만 다른 답을 오답 처리. 건수는 적지만 리뷰 1개당 공감 수가 가장 높음",
    },
  ],
  strengthCategories: [
    {
      id: "game",
      label: "게임 요소(매칭·퀴즈배틀·스크램블)로 재미",
      count: 63,
    },
    {
      id: "memorize",
      label: "단어 암기 효과·성적 향상",
      count: 51,
    },
    {
      id: "convenient",
      label: "편리함(오프라인·이동 중·광고 없음)",
      count: 48,
    },
    {
      id: "support",
      label: "빠른 고객 대응·피드백 반영",
      count: 6,
    },
  ],
  keyFinding: {
    headline: "몰라서가 아니라 '표현이 달라서' 틀리는 억울한 오답",
    evidence: [
      "정답 판정 불만은 13건이지만 리뷰 1개당 공감 84.2명으로 7개 유형 중 1위 (전체 평균의 약 2배)",
      "해당 리뷰 대부분이 별점 1~2점 — 불신과 이탈로 이어지는 불만",
      "2019년부터 2026년까지 같은 유형의 불만이 반복됨 — 아직 해결되지 않은 문제",
    ],
    rootCause: "학생 답과 정답의 글자가 정확히 같아야 정답으로 인정하는 방식",
    solution: "교과서 문맥을 함께 보는 AI 유사 정답 채점 (정답 / 유사 정답 인정 / 오답 + 이유)",
  },
  representativeCases: [
    {
      id: "R1",
      date: "2026-09-11",
      star: 1,
      helpful: 107,
      type: "동의어",
      summary:
        "'사로잡다'의 영어 단어로 attract를 골랐는데 다른 단어가 정답이라며 오답 처리. 매칭과 테스트 모두에서 같은 문제가 생겨 운에 맡기는 느낌이라는 불만",
    },
    {
      id: "R2",
      date: "2019-03-24",
      star: 1,
      helpful: 141,
      type: "뜻은 맞음",
      summary: "단어 뜻을 맞게 입력했는데 틀렸다고 나온다는 불만",
    },
    {
      id: "R3",
      date: "2026-11-10",
      star: 2,
      helpful: 0,
      type: "괄호 표현",
      summary:
        "단어책에서 '교섭하다'로 외웠고 앱 정답도 '협상(교섭)하다'인데, '교섭하다'로 쓰면 고치라고 나옴",
    },
    {
      id: "R4",
      date: "2026-11-30",
      star: 1,
      helpful: 5,
      type: "띄어쓰기·형태",
      summary: "'잠을 자다'를 '잠자다'로 썼더니 오답 처리",
    },
    {
      id: "R5",
      date: "2026-09-13",
      star: 4,
      helpful: 1,
      type: "띄어쓰기",
      summary: "재미있고 편리하지만 띄어쓰기 하나 때문에 틀리는 건 봐줬으면 좋겠다는 의견",
    },
    {
      id: "R6",
      date: "2026-10-12",
      star: 1,
      helpful: 17,
      type: "품사·뜻 범위",
      summary: "different를 '다른'으로 썼는데 '차이점'이 정답이라며 오답 처리",
    },
    {
      id: "R7",
      date: "2026-06-30",
      star: 1,
      helpful: 33,
      type: "대소문자",
      summary: "리스닝 받아쓰기에서 대소문자 차이까지 고치라고 해서 매우 화가 났다는 불만",
    },
  ],
  testCases: [
    {
      caseRef: "R1",
      word: "attract",
      pos: "동사",
      answer: "(마음을) 끌다, 사로잡다",
      studentAnswer: "매료시키다",
      legacyResult: "오답",
      expectedAI: "유사정답",
      reason: "같은 뜻의 다른 표현",
      context: "The colorful poster attracted many students to the event.",
    },
    {
      caseRef: "R3",
      word: "negotiate",
      pos: "동사",
      answer: "협상(교섭)하다",
      studentAnswer: "교섭하다",
      legacyResult: "오답",
      expectedAI: "정답",
      reason: "괄호 안 표현도 정답으로 인정",
      context: "The two teams negotiated a new plan for the festival.",
    },
    {
      caseRef: "R4",
      word: "sleep",
      pos: "동사",
      answer: "잠을 자다",
      studentAnswer: "잠자다",
      legacyResult: "오답",
      expectedAI: "정답",
      reason: "띄어쓰기·조사만 다른 같은 표현",
      context: "I usually sleep for eight hours on school nights.",
    },
    {
      caseRef: "R5",
      word: "take care of",
      pos: "숙어",
      answer: "~을 돌보다",
      studentAnswer: "~을돌보다",
      legacyResult: "오답",
      expectedAI: "정답",
      reason: "띄어쓰기 차이",
      context: "She takes care of her little brother after school.",
    },
    {
      caseRef: "R6",
      word: "different",
      pos: "형용사",
      answer: "다른",
      studentAnswer: "차이점",
      legacyResult: "오답",
      expectedAI: "오답",
      reason:
        "형용사인데 명사로 답함 — 품사가 달라 오답이 맞음. 이유를 설명해 억울함을 줄이는 사례",
      context: "My sister and I have very different hobbies.",
    },
    {
      caseRef: "R7",
      word: "Monday",
      pos: "명사",
      answer: "Monday",
      studentAnswer: "monday",
      legacyResult: "오답",
      expectedAI: "유사정답",
      reason: "철자는 맞고 대문자만 다름 — 인정하되 대문자 규칙 안내",
      context: "We have an English test on Monday.",
    },
  ],
  conclusion:
    "클래스카드 리뷰 520개를 분석한 결과, 정답 판정 불만은 리뷰 1개당 공감 수가 가장 높은 '억울한 오답' 문제였다. 문콩은 교과서 문맥을 보는 AI 유사 정답 채점으로 이 문제를 해결한다.",
} as const;

export type ReviewEvidence = typeof REVIEW_EVIDENCE;
export type ReviewTestCase = ReviewEvidence["testCases"][number];
export type ComplaintCategory = ReviewEvidence["complaintCategories"][number];

export function findReviewCase(caseRef: string): ReviewTestCase | undefined {
  return REVIEW_EVIDENCE.testCases.find((c) => c.caseRef === caseRef);
}

export function findRepresentative(caseRef: string) {
  return REVIEW_EVIDENCE.representativeCases.find((c) => c.id === caseRef);
}
