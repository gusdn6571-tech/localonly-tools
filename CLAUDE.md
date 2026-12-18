# LocalOnly Tools

@AGENTS.md

브라우저에서만 동작하는 파일 유틸 모음(영문 사이트). 백엔드·API 라우트 없음, `output: "export"` 정적 사이트.

## Commands
```bash
npm run dev          # http://localhost:3000
npm test             # node --test, src/lib/*.test.ts (의존성 없음)
npm run build        # next build + scripts/fix-export-segments.mjs + scripts/drop-worker-source.mjs → out/
npm run preview      # out/ 정적 서빙 http://localhost:4173 (Cloudflare Pages처럼 clean URL)
npm run typecheck
node scripts/indexnow.mjs          # 배포 후: Bing·Yandex·Naver 등에 sitemap의 URL 전체를 알림
node scripts/make-share-image.mjs  # public/og.png 다시 그리기(이름·태그라인이 바뀔 때만)
```
프리뷰: `.claude/launch.json`의 `dev` / `preview`.

## Layout
- `src/lib/tools.ts` — 도구 레지스트리(카피·FAQ·메타). 랜딩·내비·푸터·sitemap이 여기서 파생됨
- `src/lib/tasks.ts` — 검색용 작업 페이지 레지스트리(`/heic-to-jpg`, `/merge-pdf` …). 기존 도구를 설정만 미리 골라 여는 페이지이고
  문구·FAQ는 페이지마다 따로 쓴다. 홈·푸터·도구 페이지의 링크와 sitemap이 여기서 파생됨
- `src/lib/site.ts` — 사이트 URL, AdSense, 후원 링크, 연락처 (전부 `NEXT_PUBLIC_*` 빌드타임 env)
- `src/lib/*.ts` — 프레임워크 무관 로직: `exif`(메타데이터 스캔), `strip`(바이트 단위 제거),
  `image`(캔버스 재인코딩), `csv`, `data-convert`, `page-ranges`, `redact`,
  `heic`(HEIC/HEIF 시그니처 판별·색공간 판독·오류 분류, 순수 로직)
- `src/lib/heic-decode.ts` + `src/lib/heic.worker.ts` — HEIC 디코딩(libheif-js WASM, 웹 워커). 이미지 변환기만 import 한다.
  `image.ts`는 `fallbackDecoder` 옵션으로만 받으므로 다른 라우트 번들에는 들어가지 않는다
- `src/components/ToolPage.tsx` — 모든 도구 라우트의 공통 틀(H1·배지·How-to·FAQ·JSON-LD·AdSlot)
- `src/components/tools/*` — 도구별 클라이언트 컴포넌트
- `src/app/<slug>/page.tsx` — 라우트. 메타데이터는 `toolMetadata(tool)`

## Conventions
- 파일은 절대 서버로 보내지 않는다. `fetch`/API 라우트/서버 액션/외부 CDN 스크립트 추가 금지(광고 스크립트 제외).
  유일한 `fetch`는 `heic.worker.ts`가 이 사이트의 정적 자산(`/_next/static/media/libheif.*.wasm`)을 받는 GET 하나다.
- 도구가 쓰는 라이브러리는 동적 import 하지 말고 정적 import: 페이지 로드 후 오프라인에서도 동작해야 함.
  HEIC 디코더(WASM 1.4MB)만 예외적으로 워커 + 별도 자산이다: `/image-converter`가 마운트되면 `preloadHeicDecoder()`가
  백그라운드로 미리 받아 두므로 오프라인 규칙은 지켜지고 렌더 경로 JS는 늘지 않는다. HEIC를 직접 여는 브라우저에서는 받지 않는다.
- `src/lib`에서 테스트 대상 모듈의 상대 import는 `.ts` 확장자를 붙인다(Node가 타입 스트리핑으로 직접 실행).
  enum·parameter property 등 지울 수 없는 TS 문법 금지(`erasableSyntaxOnly`).
- UI 문구는 영어, sentence case. 색은 `globals.css`의 CSS 변수(`bg-paper`, `text-muted`, `border-line` …)만 사용.
- 새 도구 = `tools.ts` 항목 + `components/tools/X.tsx` + `app/<slug>/page.tsx`.
- 새 작업 페이지 = `tasks.ts` 항목 + `app/<slug>/page.tsx`(도구 컴포넌트에 `initial*` 프롭으로 시작 설정 전달).
  키워드만 바꾼 복제 페이지는 만들지 않는다(도어웨이 페이지로 검색·광고 심사에 불리). `tasks.test.ts`가 제목·설명 길이와
  페이지 간 제목·소개·FAQ 질문 중복을 막는다. 문구에 적는 동작은 실제 도구 동작과 맞아야 한다.

## Deploy
- Repo / branch: `gusdn6571-tech/micro_util` (private, Cloudflare가 빌드하는 저장소) / `main`
- 공개 소스: `gusdn6571-tech/localonly-tools` (public, AGPL-3.0). `main`만 내보내는 미러이고 사이트의 소스 링크(`site.ts`의 `SOURCE_URL`)가 여기를 가리킨다.
  이 PC의 `origin`은 push URL이 두 개라 `git push origin main` 한 번에 두 저장소로 간다. 새로 클론하면
  `git remote set-url --add --push origin <주소>`를 두 저장소에 대해 다시 걸고, 커밋 작성자를 GitHub noreply 주소로 맞춘다
  (`.git/hooks/pre-push`가 다른 주소가 든 푸시를 막는다). `micro_util`은 공개로 바꾸지 않는다.
- Target: Cloudflare Pages 프로젝트 `localonly-tools` → https://localonly-tools.pages.dev (production).
  **Git 연동**(Cloudflare가 직접 빌드). 사용자 결정으로 이 프로젝트는 GitHub Actions 배포를 쓰지 않는다.
  Cloudflare GitHub 앱은 이 저장소 하나에만 설치돼 있다.
- Trigger: `main` push → production, 그 외 브랜치 → preview 배포
- Build: `npm test && npm run build`, output `out`, Node는 `.nvmrc`(Cloudflare가 읽음). 빌드 설정은 Cloudflare 대시보드에만 있다.
- Verify: 배포 주소에서 `/`, `/exif-remover`, `/sitemap.xml` 200, 없는 경로 404
- Rollback: Cloudflare 대시보드 Deployments에서 이전 배포를 골라 Rollback
- Search Console: `https://localonly-tools.pages.dev/` URL 접두어 속성, `sitemap.xml` 제출됨(2026-12-18).
  소유권은 루트 레이아웃의 `google-site-verification` 메타태그(`site.ts`의 `GOOGLE_SITE_VERIFICATION`)로 확인한다.
  이 태그를 지우면 확인이 풀린다. 도메인을 붙이면 새 주소로 속성을 추가하고 sitemap을 다시 제출한다.
- IndexNow: 키는 `public/<32자리 hex>.txt`(비밀 아님, 파일 이름과 내용이 같다). 페이지를 추가·변경해 배포한 뒤
  `node scripts/indexnow.mjs`를 손으로 돌린다. Google은 IndexNow를 쓰지 않으므로 Search Console의 sitemap이 따로 필요하다.
- 공유 미리보기: 모든 페이지의 `og:image`는 `public/og.png` 하나(`site.ts`의 `SHARE_IMAGE`).
- AdSense: 게시자 ID는 Cloudflare **Production** 빌드 변수 `NEXT_PUBLIC_ADSENSE_CLIENT`에만 있다(레포·로컬·preview 배포에는 없음).
  설정되면 `google-adsense-account` 메타태그, `/ads.txt`, 광고 스크립트가 켜진다. 광고 단위 ID
  (`NEXT_PUBLIC_ADSENSE_SLOT_*`)를 넣기 전에는 `AdSlot`이 비어 있다. 변수를 바꾸면 재배포해야 반영된다.
- 공개 연락처(`/about`, `/privacy`)도 같은 방식: Cloudflare Production 변수 `NEXT_PUBLIC_CONTACT_EMAIL`.
  커밋 없이 변수만 바꿨을 때는 대시보드 Deployments의 최신 배포에서 Retry deployment로 재배포한다.
- `NEXT_PUBLIC_SITE_URL`은 Cloudflare에 아직 설정하지 않았다: 코드 기본값이 pages.dev 주소와 같아서다.
  도메인을 붙이면 Cloudflare 빌드 변수로 넣고 재배포한다(canonical·sitemap·robots에 박힘).

## Gotchas
- Next 16.5 정적 익스포트는 `cacheComponents`/`partialPrefetching`과 함께 쓸 수 없다(`next.config.ts`에서 뺌).
  `sitemap.ts`·`robots.ts`·라우트 핸들러에는 `export const dynamic = "force-static"` 필요.
- Windows에서 빌드하면 세그먼트 프리페치 파일이 `out/<route>/__next.<route>/__PAGE__.txt`로 중첩 생성되어
  404가 난다(Next 내부에서 `\`를 `.`으로 못 바꿈). `scripts/fix-export-segments.mjs`가 빌드 뒤에 펴 준다.
- Chromium은 캔버스 JPEG/WebP 출력에 ICC 프로파일을 직접 넣는다. 그래서 재인코딩 후 `stripAncillaryData`로
  한 번 더 걷어낸다. "메타데이터 0" 검증은 이 단계에 의존한다.
- `tools.ts`·`tasks.ts`는 `tasks.test.ts`가 Node로 직접 읽는다. 그래서 `tools.ts`도 `./site.ts`처럼 확장자를 붙여 import 하고,
  `next`에서는 타입만 가져온다.
- YAML은 `parseAllDocuments` + `merge: true`로 읽는다: `---`로 나뉜 여러 문서는 문서별 목록이 되고 `<<` 병합 키는 펼쳐진다.
- 최신 V8의 `JSON.parse` 오류에는 위치가 없는 경우가 있어 `findJsonError`로 줄·열을 직접 계산한다.
- 실기기(iOS Safari 등) 동작은 미검증: Safari는 캔버스 WebP 인코딩을 못 할 수 있어 PNG 폴백 경로가 있다.
- HEIC: 브라우저 자체 디코딩을 먼저 시도하고(Safari 17+), 실패하면 libheif 워커로 넘어간다. Chromium에서만 검증했고
  Safari 네이티브 경로와 Firefox는 미검증이다. `libheif-js`의 wasm 빌드는 동기식으로 초기화되므로 워커 밖에서는 쓸 수 없다.
- libheif는 디코딩 못 한 타일을 빈 채로 두고 경고만 남긴다(잘린 파일이 초록 타일로 "성공"함). 그래서 워커가
  `_heif_image_get_decoding_warnings`를 확인해 손상 파일로 처리한다. 비트가 깨진 HEVC 데이터는 디코더가 감춰서 오류 없이 변환된다.
- libheif 로더가 Node 분기에서 `fs`·`path`·`crypto`를 참조해 `next.config.ts`의 `turbopack.resolveAlias`로 `src/lib/empty.ts`에 연결했다.
- Turbopack은 `new Worker(new URL("./x.worker.ts", import.meta.url))`의 원본 소스를 `out/_next/static/media/`에도 복사한다.
  `scripts/drop-worker-source.mjs`가 빌드 뒤에 지우고, `tsconfig.json`은 `out`을 제외한다. Turbopack은 워커 옵션의 `type`을 버린다(항상 classic).
- libheif·libde265는 LGPL-3.0이다. `/about`의 고지와 `public/licenses/libheif.txt`를 지우지 않는다.
