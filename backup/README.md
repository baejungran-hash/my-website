# 아임웹 백업 (welcome-cd.imweb.me)

2026-12-19에 `scripts/migrate-imweb.mjs`로 받은 아임웹 사이트 전체 백업입니다.
아임웹 구독이 끝나도 새 사이트를 만들 수 있도록 글, 이미지, 페이지를 모두 저장소 안에 보관합니다.

> 게시글은 새 사이트에서 바로 쓰도록 `src/content/posts/`로 옮겼어요. 이 폴더에는 고정 페이지와 약관 원본이 남아 있어요.

## 들어 있는 것

| 폴더 | 내용 |
|---|---|
| `../src/content/posts/<게시판>/<글번호>/index.md` | 제목, 작성일, 썸네일, 원래 주소 + 본문(Markdown) |
| `../src/content/posts/<게시판>/<글번호>/original.html` | 아임웹 원본 본문 HTML (이미지는 같은 폴더 파일을 가리킴) |
| `../src/content/posts/<게시판>/<글번호>/*.png, *.jpg` | 본문과 썸네일 이미지 원본 |
| `pages/<페이지>/page.html` | 고정 페이지 전체 화면 (디자인 참고용, 아임웹 없이 열림) |
| `pages/<페이지>/text.txt` | 고정 페이지 글자만 |
| `pages/legal/` | 이용약관, 개인정보처리방침 |
| `pages/_css/` | 아임웹 화면 스타일 (page.html용) |
| `manifest.json` | 게시판별 글 목록과 개수, 실패 목록 |

## 게시판별 글 수

| 게시판 | 주소 | 글 |
|---|---|---|
| 문화 / 행사 | /event | 41 |
| 교육 / 포럼 | /education | 14 |
| 청도 살이 뉴스 | /CheongdoNews | 14 |
| 청도 살이 꿀팁 | /tips | 5 |
| 주민 추천 맛집 | /CheongdoEats | 19 |
| 청도 일해보기 | /work | 25 |
| 청도 살아보기 | /Stay | 6 |
| 청도 체험후기 | /41 | 2 |
| 청도 사람들 | /cd_people | 8 |
| 행사 등록 신청 | /Registerevent | 0 (공개 글 없음) |
| **합계** | | **134** |

고정 페이지 13개: 메인, 청도 소개, 54킬로미터 소개, 행사 달력, 링크 모음, 오픈채팅방, 30km·54km 메뉴 페이지, 행사 등록 신청, 쇼핑 목록, 상품 상세 3개.

## 다시 받기

아임웹 구독 중에 글이 더 올라오면 다시 실행하면 됩니다. 이미 받은 이미지는 건너뜁니다.

```
npm install
node scripts/migrate-imweb.mjs            # 전체
node scripts/migrate-imweb.mjs event tips # 특정 게시판만
node scripts/migrate-imweb.mjs pages      # 고정 페이지와 약관만
```

## 알아 둘 점

- 로그인해야 보이는 비공개 글, 비밀글, 댓글, 회원 정보, 주문 내역은 백업되지 않았습니다.
- `pages/*/page.html`은 디자인 참고용이라서 메뉴 드롭다운 같은 동작은 하지 않습니다. 원래 사이트에서 숨겨져 있던 영역이 보일 수도 있습니다.
