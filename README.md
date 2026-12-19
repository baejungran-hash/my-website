# THE 54KM

웰컴ON청도 「54 kilometers」 홈페이지입니다. 아임웹 사이트를 [Astro](https://astro.build)로 옮겨 만든 정적 사이트이고, Vercel에서 배포합니다.
글과 이미지는 모두 이 저장소 안에 있어서 아임웹 없이도 동작합니다.

## 폴더 구성

| 경로 | 내용 |
|---|---|
| `src/content/posts/<게시판>/<글번호>/` | 게시글 (`index.md` + 이미지) |
| `src/data/site.js` | 메뉴, 푸터, 카카오 채널, 네이버 스토어 주소 |
| `src/data/boards.js` | 게시판별 모양 (카드형/목록형, 한 줄 개수, 한 페이지 글 수) |
| `src/pages/` | 페이지 주소 (`index.astro` = 메인, `[board]/` = 게시판 목록과 글 보기) |
| `src/layouts/Base.astro` | 공통 헤더·메뉴·푸터 |
| `src/styles/global.css` | 공통 디자인 |
| `src/assets/` | 로고, 게시판 제목 이미지, 메인 사진 |
| `backup/` | 아임웹 고정 페이지·약관 원본 백업 (디자인 참고용) |
| `scripts/migrate-imweb.mjs` | 아임웹 백업 스크립트 |

## 주소

- 메인: `/`
- 게시판 목록: `/event`, `/event/2` … (`event`, `education`, `CheongdoNews`, `tips`, `CheongdoEats`, `work`, `Stay`, `41`, `cd_people`)
- 글 보기: `/event/post/176984446`

## 새 글 쓰기

1. `src/content/posts/<게시판>/` 안에 새 폴더를 만들어요. 폴더 이름은 겹치지 않는 숫자나 영문이면 돼요 (예: `2027-01-05-farmers-market`).
2. 그 안에 이미지 파일과 `index.md`를 넣어요.

```markdown
---
title: "1/10 청도 농부 시장"
date: "2027-01-05"
board: "event"
thumbnail: "./poster.jpg"
---

본문을 여기에 써요.

![](./poster.jpg)
```

맛집 게시판처럼 분류가 있으면 `category: "한식"`, `categoryColor: "#F9A746"`을 추가해요.

GitHub에 올리면 Vercel이 자동으로 다시 배포해요.

## 직접 실행하기

Node.js 22 이상이 필요해요.

```
npm install
npm run dev      # http://localhost:4321 에서 미리보기
npm run build    # dist/ 에 배포용 파일 생성
```

## 배포

main에 올리면 두 곳에 자동으로 배포돼요.

- **Vercel**: 프로젝트 `my-website` (Astro 기본 설정). 나중에 the54km.com 도메인을 여기에 연결해요.
- **GitHub Pages (테스트용)**: https://baejungran-hash.github.io/my-website/  
  `.github/workflows/pages.yml`이 `BASE_PATH=/my-website`로 빌드해요.
