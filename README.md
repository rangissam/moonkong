# Textbook Words In Context

제품: 영어 단어를 교과서 문장 속에서 익히는 학습 앱 (클래스카드 개선 MVP)
문제: 기존 단어장은 단어-뜻만 외워서, 교과서 지문에서 그 단어를 만나면 쓰임을 모른다.
개선: 단어마다 교과서 문장과 학년 수준 예문을 연결하고, 숙제를 문장 빈칸 채우기로 낸다.
사용자: 중학교 영어 교사(세트·문장·숙제 관리, 데스크톱), 중학생(학습, 주로 휴대폰)
원칙:
- 화면 문구는 모두 한국어, 영어 단어와 문장만 영어로 쓴다.
- 문장에는 출처 라벨을 항상 붙인다: '교과서 n단원' 또는 'AI 생성'.
- AI가 만든 예문은 교사가 승인하기 전에는 학생에게 보이지 않는다.
- AI 호출은 항상 서버 쪽 함수에서만 한다.
- 목록 화면에는 모두 검색과 분류(학년·단원)를 둔다.
- 모든 화면에 로딩·빈 화면·오류 상태를 둔다. 학생 화면은 휴대폰에서 한 열로 접는다.
스타일: 게이미피케이션(achievement badges, progress rings, streak counters), 넉넉한 여백, 둥근 모서리.
글꼴: -apple-system, BlinkMacSystemFont, 'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', sans-serif (웹폰트는 불러오지 않는다)

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://textbook-words-in-context.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/02cd2eaf-48be-4ab9-bc07-5fa795e70d59).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
