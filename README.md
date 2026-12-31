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
| `news.html` | **공지·사업공고** (21건 · 기존 공지사항/사업공고 통합, 분류 필터·검색) |
| `notices.html` | 이전 '사업공고' 주소 → `news.html`로 자동 이동(안내 페이지, 검색엔진 noindex) |
| `orgnews.html` | 유관기관 소식 (86건 · 이관 81건 + 유관기관 원문 공고 5건 · 최신순 · 기관 선택·검색) |
| `press.html` | **언론보도** — 기업과공동체 보도 7건 + 분야별 언론보도 18건 (분야 필터·검색, 원문 새 창 아웃링크) |
| `post.html?t=…&id=…` | 게시물 상세 |
| `donate.html` | 기부·후원 문의 |
| `admin/` | 관리자 페이지 (공지·사업공고 / 유관기관 소식 / 언론보도 글 작성·수정·삭제, 통계·문구·연락처 수정, GitHub 커밋 배포) |
| `data/posts.json` | 게시글 데이터 (공지·사업공고 21 · 유관기관 소식 86 = 107건) |
| `data/press.json` | 언론보도 데이터 (id·title·outlet·date·category·summary·url / 기업과공동체 7 · 사회연대금융 4 · 사회적기업 3 · 협동조합 2 · 마을기업 2 · 사회연대경제 7 = 25건) |
| `data/site.json` | 사이트 설정 (히어로 문구, 연락처, 누적 성과, 연혁, 함께한 기업) |
| `assets/` | CSS · JS · 이미지 (기존 bsen.co.kr 게시글 포스터 이미지 · 함께한 기업 로고 포함) |

## 데이터 출처 · 원칙

- 기존 `bsen.co.kr` 공개 게시판(`/review` 공지사항 21건, `/25` 유관기관공고 81건)과 홈페이지 공개 자료를 그대로 이관했습니다.
- 공지사항과 사업공고에 같은 글이 두 번 올라와 있던 18건(`type: bid`)은 2026-12-31 통합 정리하며 제거했습니다(고유 21건 유지).
- 유관기관 소식 5건(2026-12-31 승인분)은 유관기관 원문 공고 주소로 새로 연결했습니다(`origin: 유관기관 원문 공고 (관리자 등록)`).
- **언론보도 원칙**: 기사 본문 전체를 옮기지 않고 `제목 + 언론사 + 발행일 + 1~2줄 자체 요약 + 원문 링크(target="_blank" rel="noopener")`만 수록합니다. 수록 전 원문 URL을 실제로 열어 확인하고, 없는 날짜·수치를 지어내지 않습니다.
- 게시글의 첨부파일 링크는 아임웹 CDN(`cdn.imweb.me`)의 원문 파일 주소로 연결됩니다(첨부 157개). 아임웹 계약이 끝나면 별도 보관·재연결이 필요합니다.
- 지어낸 글이나 수치는 넣지 않았습니다.

## 관리자(/admin/) 사용

1. GitHub 토큰(fine-grained, `bsen-site` 레포의 Contents: Read and write)을 입력해 저장합니다. 토큰은 브라우저 localStorage에만 보관됩니다.
2. **공지·사업공고** / **유관기관 소식** 탭에서 글을 작성·수정·삭제하거나 상단 고정을 바꿉니다. **언론보도** 탭에서 언론보도를 추가·수정·삭제합니다(제목·언론사·발행일·분야·요약·원문 링크). 사이트 설정 탭에서 대표 문구·연락처·통계 숫자를 고칩니다.
3. **[저장 & 배포]** → GitHub Contents API로 `data/posts.json` · `data/site.json` · `data/press.json`에 커밋되고 1~2분 뒤 GitHub Pages에 반영됩니다.
4. 토큰 없이도 미리보기 모드로 편집(브라우저 저장)과 JSON 내보내기/불러오기가 됩니다.

## 언론보도 자동 수집(제안)

- 후보 수집 도우미: `work/bsen-site/collect_press.py` (Bing News RSS에서 사회적기업·사회연대금융·사회연대경제·협동조합·마을기업·사회적금융 관련 최신 기사를 모아 `press_candidates.json`에 저장 — 사이트 데이터는 건드리지 않음).
- 매일 1회 실행하는 정기 작업(에이전트): ① `python3 collect_press.py --days 7` 실행 → ② 후보 중 2~5건을 골라 원문 URL을 열어 제목·언론사·발행일 확인 → ③ 1~2줄 자체 요약을 써서 `site/data/press.json`의 `items`에 추가(중복 URL 제외, `updatedAt` 갱신) → ④ `python3 build_site.py` → ⑤ `site/`에서 커밋·푸시 → ⑥ GitHub Pages 배포 확인.

## 디자인

- 폰트는 **Pretendard Variable**(jsDelivr CDN, `pretendardvariable-dynamic-subset.min.css`)로 통일했습니다. 명조체(Noto Serif KR 등)는 사용하지 않습니다. CDN을 못 불러오면 `Pretendard` → `Noto Sans KR` → `Apple SD Gothic Neo` → `Malgun Gothic` 순으로 대체합니다.
- 색상: 딥그린 · 크림 · 버건디, 공식 로고 `assets/img/bsen-logo.png`, 4장 히어로 캐러셀.

## 도메인 연결

- `CNAME` 파일(`bsen.co.kr`)로 GitHub Pages 사용자 도메인을 연결했고, 가비아 DNS에서 루트 `@` A 레코드 4개(`185.199.108.153`~`111.153`)와 `www` CNAME(`limjinwoo89-ui.github.io`)만 변경했습니다.
- `robots.txt`는 `Allow: /` · `Disallow: /admin/`이며, 공개 페이지의 `noindex`는 제거했습니다(`/admin/`, `notices.html` 안내 페이지는 `noindex` 유지).
- 홈 히어로는 기존 `bsen.co.kr` 4장 슬라이드(MISSION · VISION · 경영이념 · 경영방침)를 4.5초 자동 회전 캐러셀로 보여줍니다.
