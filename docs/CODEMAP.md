# OBJECT 코드 지도 (다른 AI/사람이 빨리 파악하기 위한 문서)

> 먼저 읽을 것: 이 문서 → `README.md`(기능 소개) → 바꾸려는 파일의 맨 윗줄 주석.
> 사용자는 한국어 사용 초보 취미 개발자. 답변은 **한국어·짧게·쉬운 말**로, 코드는 **최소 변경**(ponytail)으로.

## 1. 한 줄 요약
굿즈 쇼핑몰 **OBJECT**를 운영하는 **경영 시뮬레이션 게임**. 정적 웹사이트(GitHub Pages)이고 빌드 도구가 없다.
- 주소: https://cnstkal.github.io/Shoppingmall-test/  (저장소 `cnstkal/Shoppingmall-test`)
- 구조: 순수 HTML + ES 모듈 JS + CSS. 번들러/프레임워크 없음. 파일을 고치고 push하면 끝.
- 데이터: **Firestore**(프로젝트 `shopingmall-f3573`, 무료 한도라 자주 **429 RESOURCE_EXHAUSTED**, 한국시간 17시 리셋) + **localStorage**(게임 상태 대부분).
- 로그인은 Firebase Auth가 아니라 **로컬 가짜 로그인**(`js/localauth.js`, `object_local_session`).
- 이미지 업로드: Cloudinary. 결제는 전부 가상(실제 결제 없음).

## 2. 화면 구조 (중요)
`phone.html` = **폰 셸**(PC에선 아이폰 프레임, 모바일에선 전체화면). 홈 화면의 앱 아이콘을 누르면 아래 페이지가 **iframe**으로 열린다(`js/phone.js`의 `APPS`).

| 앱 | 파일 | 하는 일 |
|---|---|---|
| 쇼핑몰(shop) | `index.html` (+ product/cart/checkout/orders/mypage/kuji/…) | 손님이 보는 상점 |
| 관리자(admin) | `admin.html` | 상품·주문·매입·현금·AI 시뮬레이터 등 **게임의 심장** |
| 메신저(messenger) | `messenger.html` | 도매처와 채팅하며 매입 협상 (`nego.js`가 로직) |
| 알바모아(jobs) | `jobs.html` | 직원 채용(규모가 커지면 설치) |
| 세무회계(tax) | `tax.html` | 부가세·종합소득세 |
| 창고관리(wh) | `wh.html` | 창고 임대/확장/이전 |
| 은행(bank) | `bank.html` | 통장·대출·송금 |
| 통계(stats) | `stats.html` | 매출·순이익·전환율 |
| CS(cs) | `cs.html` | 실시간 채팅 문의 응대 (채팅만 남김) |
| 줍줍마켓(used) | `used.html` | 중고 희귀 매물을 흥정/경매로 사서 웃돈 붙여 판매 |
| X(x) | `x.html` | 트위터식 홍보·장르 트렌드·인플루언서 DM |

앱끼리는 **같은 출처**라 localStorage를 공유하고, 알림은 `object_notif_queue`에 넣으면 폰 셸(`phone.js`)이 배너로 띄운다.

## 3. HTML 페이지 전체 (27개, 루트)
`account`(로그인) `admin` `bank` `campaigns`(기획전) `cart` `categories` `checkout` `collection`(내 컬렉션: 쿠지/가챠 보관함) `coupons` `cs` `index`(메인) `jobs` `kuji` `messenger` `mypage` `order-complete` `orders` `phone` `points` `product` `settings` `stats` `support`(고객센터) `tax` `used` `wh` `x`
- 모든 html 맨 앞에 `gameclock.js`, `alertfix.js` 가 들어간다. 입력 확대 방지용 `<style id="nozoom">`와 viewport `maximum-scale=1`도 전부 있음(새 html 만들 때 복사할 것).

## 4. JS 파일 지도 (`js/`)
### 공통 기반
- `firebase.js` Firestore 연결 / `live.js` 컬렉션 리스너 공유 + 5분 localStorage 캐시(`live_<이름>`; admin/messenger/phone은 TTL 0) / `localauth.js` 가짜 로그인
- `gameclock.js` **게임 시계**: `window.Date`를 가상 시간으로 바꿔친다. 항상 올해 1월 1일(D+1)에서 시작·초기화. **현실 날짜와 절대 동기화 금지.** 저장 키 `object_gameclock_v2`. 진짜 시간이 필요하면 `window.realNow()`. UI는 `gameclock-ui.js`.
- `icons.js` 손으로 그린 SVG 아이콘 `ic(이름,크기)` — **사이트 UI에 이모지 금지**(예외: AI 활동 기록의 결제 표시 💳, 사용자 요청).
- `dlg.js` 자체 확인창 `ask()`, `alertfix.js` 기본 alert/prompt 대체(`window.__dlg`). 브라우저 기본 confirm/alert/prompt 쓰지 말 것.
- `site.js`, `pc-header.js`, `testbar.js` 공용 헤더/테스트 바

### 쇼핑몰(손님 쪽)
`app.js`(메인 상점 + **관리자 전체 로직, 780줄 거대 파일**) `catalog.js`(카테고리/기획전 목록, 상품 캐시 `cat_products_cache`) `product.js`(상품 상세) `cart.js` `checkout.js` `orders.js` `mypage.js` `mypage-extra.js` `subpages.js`(쿠폰/포인트) `support.js` `account.js` `hero.js`(메인 배너/가챠 머신) `features.js`(공지·팝업·상시 기능) `tier.js`(멤버십 등급·배송비 `shipFee`·쿠지 가치 `prizeVal`) `wishcount.js`
### 쿠지 (일번쿠지)
- `kuji.js`+`kuji.html`+`css/kuji.css`: 손님용 뽑기(티켓 고르기/랜덤 선택/일괄열기/S·A·B·라스트원 연출). 티켓별 **고정 자리**(`kuji_state_<id>.slots`), 기록 `object_kuji_draws`.
- `product-types.js`: 관리자의 쿠지/가챠 **라인업 등록 폼**. 저장 시 경품 원가 합계 ÷ 총 티켓 = 티켓당 원가를 `#pCost`에 자동 입력.
- 설정 문서 `shoppingmall_kuji_config/<상품id>`, 상품 문서는 `type:"kuji"`.
### 관리자·게임 로직
- `ai-simulator.js`(781줄) **AI(가상) 손님 시뮬레이터**: 방문→구경→구매/이탈, 문의, 후기, 쿠지 뽑기, 경매 입찰, 특가·바이럴. 관리자 화면이 **열려 있고 영업 중일 때만** 돈다(`shoppingmall_ai_simulator_enabled`). Gemini 키 없어도 규칙 기반으로 동작.
  - 손님 수 = `openFactor()`: **누적 판매량·평판에 비례, 상한 없음**(시간·상품 수와 무관). 간격 `nextDelay()`.
- `ops.js` 직원/팝업스토어 + `cash(type,amount,note)` 장부 기록, `notify(title,text,app,hash)` 알림 / `cash.js` 현금 패널·마진 계산 / `biz.js` 해외판매·광고 / `events.js` `surprise.js`(비밀 이벤트, **내용 설명 금지**) `season.js` `rival.js` `yearend.js` 사건·시즌·경쟁사·연말결산
- `works.js` 작품 이름 약 290개(드라마 제외)(문의·상품 요청용). `cslib.js`+`cs.js`: CS 채팅. 손님 성격 normal/chatty(질문 폭탄)/jerk(진상). 손님 말은 Gemini 키 있으면 AI, 없으면 `textgen.js` 문장. 자동응답 버튼(배송/재입고/소재/제안검토).
- `xlib.js`+`x.js`: X 홍보. 홍보글을 AI가 채점(`gradePost`), 3일마다 AI에게 인기 장르를 물어 수요 반영(`aiTrend`), 결과는 게시 후 1분. 수요 배수 `xMult`, 추가 방문 `xHot`.
- `nego.js`+`messenger.js`+`talkpool.js` 도매 협상, `talk.js` 직원 면담, `jobs.js` `taxlib.js`+`tax.js` `whlib.js`+`wh.js` `bank.js` `stats.js` `lucky.js`(럭키백)
- `used.js`+`used-items.js`+`usedend.js`(경매 마감·알림, 폰 셸이 5초마다 정리): 줍줍마켓. 경매는 2분 안에 마감. **매물은 실제 판매 중인 굿즈만**(사용자가 목록 제공, 임의로 만들지 말 것). 경매는 봉인 입찰(시작가만 공개).
- 문장 풀: `textgen.js`(조합 생성기) `talkpool.js` `reviews-pool.js` `tweets.js`
- 관리자 보조: `admin-bundle.js`(붙여넣기 등록) `admin-extras.js`(임시저장)

## 5. CSS (`css/`)
`styles.css`(기본) `patch.css`(덮어쓰기 패치) `phone.css`(폰 셸) `appui.css`(앱 공통 UI, CS 채팅 포함) `papp.css`(구형 앱 스타일) `jobs.css` `bank.css` `kuji.css` `messenger.css` `mypage.css` `checkout.css` `category.css` `subpages.css` `used.css` `x.css`
- 폰트 Pretendard, 자간 -0.02em, 유리 질감(liquid glass) 디자인.

## 6. 데이터
**Firestore 컬렉션(`shoppingmall_*`)**: products, orders, reviews(문의/제안/후기), coupons, notices, auctions, restock, procurement(매입처), claims, kuji_config, kuji_draws, gacha_config, flash(특가), ai_customers, ai_activity, ai_clock, viral …
**localStorage(`object_*`)**: 게임 상태 대부분 — `cash_ledger_v1`(장부) `staff_v1` `bank_v1` `tax_v1` `wh_v1` `x_v1` `cs_v1` `used_v2` `season_v1` `rival_v1` `ev_v1` `surprise_v1` `yearend_v1` `open_v1`(오픈 시각) `local_session` `notif_queue` `kuji_draws` 등. 전체 초기화 버튼은 `app.js`의 전체 초기화 처리(`resetHistory`, 약 588줄 `for(const k of [...])` 키 목록)에서 지움 → **새 localStorage 키를 만들면 여기에도 추가**.
- 평판 `shoppingmall_reputation`(localStorage), Gemini 키 `shoppingmall_gemini_api_keys`.

## 7. AI(Gemini) 사용 범위 — 의도적으로 좁게
쓰는 곳: ① 내가 쓴 CS 답변 평가(`reputationTick`) ② X 홍보글 채점 ③ 3일마다 인기 장르 확인 ④ CS 채팅 손님 대사. **키가 없어도 모든 기능이 돌아가야 한다**(규칙/문장풀로 대체). 손님 구매 결정·후기·문의 글은 AI 없이 생성.

## 8. 작업 규칙 (사용자 선호)
- **끝낸 작업은 항상 `main`에 병합.** 직접 push가 막혀 있어서:
  `git fetch -q && git checkout -q -B <브랜치> origin/main` → (파일 수정은 브랜치 만든 뒤!) → commit → `git push -q -u origin <브랜치>` → `git update-ref refs/remotes/origin/<브랜치> HEAD` → `gh api repos/cnstkal/Shoppingmall-test/pulls -f title=… -f head=<브랜치> -f base=main -f body=… --jq .number` → `sleep 2` → `gh api -X PUT repos/cnstkal/Shoppingmall-test/pulls/$PR/merge -f merge_method=merge --jq .merged` (405면 재시도). `git reset --hard` 금지, **항상 fetch 먼저**.
- JS/CSS를 고치면 모든 html의 `?v=숫자`를 올린다: `for h in *.html; do sed -i -E "s#js/X\.js\?v=[0-9]+#js/X.js?v=$(date +%s)#g" $h; done` (CSS도 동일).
- 혼자 하는 게임이라 보안 강화는 일부러 안 함. 오류는 **에러 코드를 화면에 표시**.
- 이모지 금지(위 예외 제외) / 한국어 UI / 사용자 개인정보를 외부 요청에 넣지 말 것.
- 커밋 꼬리말: `Co-Authored-By: …` + `Claude-Session: …` (세션 시스템 안내를 따를 것).
- 답변 끝에는 "안 한 것/확인 못 한 것/위험" 1~2줄(ponytail).

## 9. 테스트하는 법 (서버·빌드 없음)
1. `python3 -m http.server 8778` (저장소 폴더에서)
2. Playwright로 열기. **가짜 Firestore**(`tools/test/fs-stub.js`, 메모리 DB)로 `**/firebase-*.js` 요청을 가로채 대체 → 실제 서버/한도 없이 전체 흐름 테스트.
   - `tools/test/all-pages.js` 27개 페이지 에러 점검 (`REPO=$(pwd) node tools/test/all-pages.js`)
   - `tools/test/simulate.js` 관리자 열고 AI 손님 영업 → 주문/쿠지 기록 확인
   - `tools/test/cs-chat.js` CS 채팅 성격별 진행
   - 로그인은 `localStorage.object_local_session={uid,email,displayName}`을 addInitScript로 주입. Cloudinary·gstatic·jsdelivr는 샌드박스에서 막히니 route로 대체/무시.
3. JS 문법 검사: 파일을 `/tmp/t.mjs`로 복사 후 `node --check`.
- 못 해 본 것: 실제 Firestore 데이터, 진짜 Gemini 응답, iPhone Safari 실기기, 소리/진동.

## 10. 알려진 한계 / 하지 않은 것
- Firestore 429가 가장 큰 병목. 읽기 절약 장치: `live.js` 캐시, 시뮬레이터의 서버 필터(`where`)·스로틀·통계 캐시(`object_ai_statscache`).
- `apps/` 폴더로 앱 페이지를 옮기는 정리 작업은 **보류**(사용자 승인 전엔 시작 금지).
- 쿠지 G상·H상 포인트 교환 금액 미정(임시 500P).

## 상품 원가 계산 규칙 (사장님 지정)
새 상품을 넣을 때 원가(cost)는 아래 공식으로 계산한다. 상품은 반드시 **실존 상품 + 실제 사진**만 쓴다(가짜 일러스트 금지).
- 일반 소매 상품(피규어·인형·아크릴·카드 등): 공식 정가(엔) × 0.40(공급율 38~42% 중앙값) × 원/엔 환율(약 8.23). 예: 3,900엔 → 약 13,000원
- 가샤폰·온라인 쿠지(정가가 1회 가격): 1회 정가(엔) × 0.40 × 환율. 예: 300엔 → 약 1,000~1,100원, 800엔 → 약 2,800원
- 어뮤즈먼트 경품 피규어(정가 없음): 중화권 도매 평균가 25~30위안 × 위안 환율(약 198원) ≈ 5,500원(8cm급)
- 관부가세·국제배송비를 넣은 착지 원가나 공급율 변경(45·50% 등)은 사장님이 요청할 때만 적용
