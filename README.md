# 이미지 프롬프트 백과사전

GPT 이미지 2.0에 특화된 정적 웹앱입니다. 빌드 과정 없이 GitHub Pages에 바로 올릴 수 있도록 `index.html`, `styles.css`, `data.js`, `app.js`만 사용했습니다.

## 구성

- `index.html` — 웹앱 화면 구조
- `styles.css` — 보라/화이트 톤의 반응형 UI 스타일
- `data.js` — 200개의 이미지 프롬프트 데이터
- `app.js` — 검색, 카테고리 필터, 북마크, 복사, 모달 기능
- `.nojekyll` — GitHub Pages에서 Jekyll 처리를 건너뛰기 위한 빈 파일
- `favicon.svg` — 사이트 아이콘

## 바로 배포하는 방법

1. GitHub에서 새 저장소를 만듭니다.
2. 이 폴더 안의 파일들을 저장소 루트에 그대로 업로드합니다.
3. 저장소의 **Settings → Pages**로 이동합니다.
4. **Deploy from a branch**를 선택하고, `main` 브랜치와 `/root`를 선택합니다.
5. 저장하면 GitHub Pages 주소가 생성됩니다.

## 수정 팁

프롬프트를 추가하려면 `data.js`의 `window.PROMPT_ENCYCLOPEDIA_DATA.prompts` 배열에 같은 형식의 항목을 추가하면 됩니다.

```js
{
  id: "IP-0201",
  title: "새 프롬프트 제목",
  category: "제품 / 상업",
  model: "GPT 이미지 2.0",
  style: "사진",
  level: "입문",
  ratio: "1:1",
  prompt: "짧고 선명한 이미지 프롬프트",
  negative: "텍스트, 워터마크, 로고 제외",
  tags: ["제품", "광고", "사진"],
  views: 1200,
  likes: 120,
  score: 132,
  featured: false,
  new: true,
  accent: "violet",
  emoji: "🎨"
}
```
