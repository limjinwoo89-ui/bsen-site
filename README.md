# bsen-site — 사단법인 기업과공동체 홈페이지

`bsen.co.kr` 정식 홈페이지(신나는조합 스타일)를 GitHub Pages 무료 호스팅으로 운영합니다.

- 사이트: https://bsen.co.kr/
- 관리자: https://bsen.co.kr/admin/
- 임시 주소: https://limjinwoo89-ui.github.io/bsen-site/

## 구조

| 경로 | 내용 |
| --- | --- |
| `index.html` | 홈 (히어로 · 추진사업 · 누적 성과 · 현장 이야기 · 법인소개 · 소식 · 언론보도 · 투명경영) |
| `about.html` | 법인소개 — 인사말 · 연혁 · 오시는 길 · 정관·투명경영 |
| `projects.html` | 추진사업 — 사회적금융 · 생활안정 신용대출 · 성장혁신 대출 · 금융교육 · 사회적기업 육성 · 일자리 · 지역협력 · 함께한 기업 |
| `notices.html` | 사업공고 (대출 공고 18건 · 공지사항에서 자동 분류) |
| `news.html` | 공지사항 (21건) |
| `orgnews.html` | 유관기관 소식 (81건 · 최신순) |
| `post.html?t=…&id=…` | 게시물 상세 |
| `donate.html` | 기부·후원 문의 |
| `admin/` | 관리자 페이지 (글 작성·수정·삭제·고정, 통계·문구·연락처 수정, GitHub 커밋 배포) |
| `data/posts.json` | 게시글 데이터 (공지사항 21 · 사업공고 18 · 유관기관 소식 81 = 120건) |
| `data/site.json` | 사이트 설정 (히어로 문구, 연락처, 누적 성과, 연혁, 언론보도, 함께한 기업) |
| `assets/` | CSS · JS · 이미지 (기존 bsen.co.kr 게시글 포스터 이미지 · 함께한 기업 로고 포함) |

## 데이터 출처

- 기존 `bsen.co.kr` 공개 게시판(`/review` 공지사항 21건, `/25` 유관기관공고 81건)과 홈페이지 공개 자료를 그대로 이관했습니다.
- 게시글의 첨부파일 링크는 아임웹 CDN(`cdn.imweb.me`)의 원문 파일 주소로 연결됩니다(첨부 157개). 아임웹 계약이 끝나면 별도 보관·재연결이 필요합니다.
- 지어낸 글이나 수치는 넣지 않았습니다.

## 관리자(/admin/) 사용

1. GitHub 토큰(fine-grained, `bsen-site` 레포의 Contents: Read and write)을 입력해 저장합니다. 토큰은 브라우저 localStorage에만 보관됩니다.
2. 공지사항 / 사업공고 / 유관기관 소식 탭에서 글을 작성·수정·삭제하거나 상단 고정을 바꿉니다. 사이트 설정 탭에서 대표 문구·연락처·통계 숫자를 고칩니다.
3. **[저장 & 배포]** → GitHub Contents API로 `data/posts.json` · `data/site.json`에 커밋되고 1~2분 뒤 GitHub Pages에 반영됩니다.
4. 토큰 없이도 미리보기 모드로 편집(브라우저 저장)과 JSON 내보내기/불러오기가 됩니다.

## 도메인 연결

- `CNAME` 파일(`bsen.co.kr`)로 GitHub Pages 사용자 도메인을 연결했고, 가비아 DNS에서 루트 `@` A 레코드 4개(`185.199.108.153`~`111.153`)와 `www` CNAME(`limjinwoo89-ui.github.io`)만 변경했습니다.
- `robots.txt`는 `Allow: /` · `Disallow: /admin/`이며, 공개 페이지의 `noindex`는 제거했습니다(`/admin/`만 `noindex,nofollow` 유지).
- 홈 히어로는 기존 `bsen.co.kr` 4장 슬라이드(MISSION · VISION · 경영이념 · 경영방침)를 4.5초 자동 회전 캐러셀로 보여줍니다.
