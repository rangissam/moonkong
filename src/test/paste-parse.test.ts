import { describe, expect, it } from "vitest";
import { exactMatchLinks, parseSentenceLines, parseWordLines } from "@/lib/paste-parse";

describe("단어 붙여넣기", () => {
  it("틀린 줄은 줄 번호로 알려주고 나머지는 등록한다", () => {
    const r = parseWordLines("decide,결정하다,v\n잘못된줄\n\nplanet,행성,명사");
    expect(r.items.map((i) => i.word)).toEqual(["decide", "planet"]);
    expect(r.items[1]?.partOfSpeech).toBe("n");
    expect(r.errors.map((e) => e.line)).toEqual([2]);
  });
});

describe("교과서 문장 붙여넣기", () => {
  it("단원이 숫자가 아니면 그 줄만 빠진다", () => {
    const r = parseSentenceLines("3|I decided to go.|나는 가기로 했다.\nx|Hello.|안녕\n13|Hi.|\n2|We protect the planet.");
    expect(r.items).toEqual([{ unit: 3, text: "I decided to go.", translation: "나는 가기로 했다." }, { unit: 2, text: "We protect the planet.", translation: "" }]);
    expect(r.errors.map((e) => e.line)).toEqual([2, 3]);
  });
});

describe("글자 일치 연결", () => {
  it("원형은 1점, 변화형은 0.8점, 없으면 연결 안 함", () => {
    const links = exactMatchLinks(
      [{ id: "w1", word: "decide" }, { id: "w2", word: "planet" }],
      [{ id: "s1", text: "I decided to go." }, { id: "s2", text: "Save the planet!" }],
    );
    expect(links).toEqual([
      { wordId: "w1", sentenceId: "s1", form: "decided", score: 0.8 },
      { wordId: "w2", sentenceId: "s2", form: "planet", score: 1 },
    ]);
  });
});
