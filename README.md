# OBJECT GOODS — 굿즈 쇼핑몰 데모

고객용 굿즈 쇼핑몰과 관리자 페이지입니다. Firebase Firestore와 Cloudinary를 연결한 정적 웹앱이며, 실제 결제는 연결하지 않은 테스트 모드입니다.

## 페이지
- 쇼핑몰: https://cnstkal.github.io/Shoppingmall-test/ (가챠 메인)
- 관리자: https://cnstkal.github.io/Shoppingmall-test/admin.html

## 회원 기능
- Firebase Authentication 이메일/비밀번호 회원가입 및 로그인
- 회원 마이페이지, 프로필 기본 정보, 주문 내역, 찜 목록
- 로그인 회원의 캡슐 컬렉션 및 티켓 Firestore 동기화
- 주문 생성 시 로그인 회원 UID 연결 (비회원 주문도 데모로 가능)
- 상품 카드 선택 시 팝업 대신 독립 상품 상세 페이지로 이동

## 가챠 메인 기능
- 첫 화면의 메인 콘텐츠를 캡슐 가챠 머신으로 변경
- CSS 3D 원근/그라데이션을 활용한 머신 외형과 캡슐 돔
- 손잡이 회전, 내부 캡슐 흔들림, 캡슐 배출 및 오픈 연출
- SSR/SR/R/N 등급별 랜덤 추첨과 결과 공개
- 1회/5회/10회 연속 뽑기 및 중복 캡슐의 티켓 교환
- 마이 컬렉션에서 당첨 캡슐을 공용 장바구니에 담기
- 체험용 티켓 5장, 획득 캡슐 컬렉션 및 중복 획득 기록
- 관리자 페이지에서 가챠 상품명, 등급, 모양, 색상, 설명, 추첨 가중치 편집
- 가챠 당첨 캡슐을 일반 굿즈와 함께 테스트 주문서에 담을 수 있음
- 현재 가챠는 무료 체험 데모이며 실제 결제·실물 배송은 연결되지 않음

## 고객 기능
- 상품 목록/상세, 다중 이미지 갤러리, 옵션, 검색, 카테고리, 정렬
- 정가/할인가 설정, 할인 가격 표시 및 할인 가격 기준 장바구니 반영
- 상품별 구매 후기 및 Q&A
- 찜하기, 장바구니, 최근 본 상품, 품절 임박 표시
- 예약 판매, 랜덤박스, 세트, 공동구매 상품 유형
- 가상 결제 시뮬레이터(가상 카드/가상 계좌/무통장, 성공·실패 선택, 실제 결제 없음)
- 5만원 이상 무료배송, 미만 배송비 3,000원 계산
- 주문 취소·교환·반품 요청 및 관리자 처리 상태 관리
- 마이페이지 배송지 저장(현재 브라우저 로컬 저장)
- 테스트 주문, 쿠폰, 적립금(동일 브라우저·연락처 기준), 주문 조회 및 배송 단계
- 주문 취소 요청, 재입고 알림 신청
- 상품별 포토 리뷰(선택 사진 Cloudinary 업로드), 후기 및 상품 문의
- 입고 예정일 등록 및 메인 입고 예정 상품 일정 표시
- 공지·이벤트 배너·접속 팝업

## 관리자 기능
- 상품/옵션/재고 관리 및 이미지 업로드
- 주문 상태, 택배사/운송장, 취소 요청 확인
- 주문 고객 요약 및 매출/상품별 판매량 분석
- 주문·고객 CSV 내보내기
- 재입고 알림 신청 관리
- 공지/배너/팝업 등록, 쿠폰, 후기/문의 관리
- 가챠 라인업 및 추첨 가중치 관리
- 주문 메모는 기존 주문 관리 화면에서 상태 변경 시 입력 가능

## 최초 설정
1. Firebase Authentication에서 로그인 방법 > 이메일/비밀번호 제공업체를 활성화합니다.\n2. Authentication 설정의 승인된 도메인에 `cnstkal.github.io`를 추가합니다.
2. Firebase 프로젝트 `shopingmall-f3573`에서 Firestore Database를 생성합니다.
3. Firestore Rules 메뉴에 저장소의 `firestore.rules` 내용을 붙여넣고 게시합니다.
4. Cloudinary Upload Presets에서 `Everything`이 Unsigned 업로드를 허용하는지 확인합니다.
5. GitHub Pages 배포 후 접속합니다.

## 가챠 구현 안내
가챠 머신의 상품 일러스트와 UI 아이콘은 이모지 대신 SVG 벡터로 구성합니다. 가챠 머신은 CSS 3D 스타일로 제작되어 원근감, 캡슐 돔, 손잡이 회전, 캡슐 배출/오픈 애니메이션을 표현합니다. 기본 라인업은 `gacha.js`에 포함되며, 관리자 페이지의 가챠 라인업 관리에서 변경한 설정은 `shoppingmall_gacha_config/current`에 저장되고 가챠 화면에 실시간 반영됩니다. 비회원 컬렉션은 브라우저 Local Storage에 저장하고 로그인 회원은 Firestore에도 동기화합니다. 실제 판매용 가챠로 운영하려면 상품 실물 재고, 확률 공개, 결제, 당첨 기록 서버 검증, 환불/배송 정책 등을 별도로 연결해야 합니다.

## Firestore 컬렉션
- `shoppingmall_products`: 상품 및 재고
- `shoppingmall_orders`: 테스트 주문 및 배송 정보
- `shoppingmall_reviews`: 후기 및 문의
- `shoppingmall_notices`: 공지/이벤트/팝업
- `shoppingmall_coupons`: 쿠폰
- `shoppingmall_restock`: 재입고 알림 신청
- `shoppingmall_claims`: 주문 취소·교환·반품 요청
- `shoppingmall_users`: 회원 프로필
- `shoppingmall_gacha`: 회원별 캡슐 컬렉션 및 티켓
- `shoppingmall_gacha_config`: 가챠 라인업 설정\n- `shoppingmall_ai_customers`: AI 가상 고객 프로필 및 장기 기억\n- `shoppingmall_ai_activity`: AI 고객의 방문·탐색·장바구니·구매·후기 활동 기록

최근 본 상품과 장바구니/찜 목록은 브라우저 Local Storage에 저장됩니다. 고객 요약은 회원가입 기반이 아니라 주문 정보에서 집계하는 게스트 고객 요약입니다. 적립금은 브라우저 Local Storage에 연락처별로 저장되는 데모 기능이며, 다른 기기와 동기화되지 않습니다.

## 보안 주의
현재 Firestore 규칙은 테스트용 공개 권한입니다. 누구나 컬렉션의 데이터를 읽고 쓸 수 있으므로 실제 고객 개인정보, 실제 결제, 운영 주문에 사용하면 안 됩니다. 실서비스 전에는 Firebase Authentication, 관리자 권한, 사용자별 데이터 접근 제한, 서버 측 주문·재고 검증, 실제 결제 시스템이 필요합니다.

## 브랜치 정책
작업과 커밋은 `main` 브랜치만 사용합니다. 다른 브랜치를 생성하거나 사용하지 않습니다.


## 쿠지 (Ichiban Kuji 스타일)
- `kuji.html`에서 A상~하위상 경품 라인업, 경품 이미지, 남은 수량, 티켓 가격을 확인할 수 있습니다.
- 매 회 추첨은 남은 경품 수량에 비례해 진행되며, 꽝 없이 경품을 지급하는 데모 구조입니다.
- 마지막 티켓을 구매하면 해당 회차 경품과 라스트원상을 추가로 획득합니다.
- 관리자 페이지의 `쿠지 관리` 메뉴에서 티켓 가격, 전체 티켓 수, 등급별 경품명·설명·이미지 URL·총 수량·남은 수량을 관리합니다.
- Firestore 컬렉션: `shoppingmall_kuji_config/current`, `shoppingmall_kuji_draws`.
- 현재 결제는 가상 시뮬레이션이며 실결제·실물 배송은 연결되어 있지 않습니다.
- 쿠지 컬렉션 권한을 추가한 `firestore.rules`를 Firebase Console에 별도로 게시해야 합니다.


## 자율형 AI 고객 시뮬레이터
- 관리자 페이지에 자율형 AI 고객 패널을 추가했습니다.
- 영업일마다 50~100명의 가상 고객이 방문하도록 시뮬레이션합니다.
- 고객별 성격, 직업, 예산, 관심 카테고리, 구매 이력, 최근 기억을 Firestore에 저장합니다.
- Gemini API가 연결되면 고객 프로필과 기억, 상품 정보를 바탕으로 구매·장바구니·이탈·문의·후기 행동을 결정합니다.
- Gemini API가 연결되지 않으면 로컬 의사결정 로직으로 동작합니다.
- AI 주문은 `simulated: true`, `aiCustomer: true`로 구분되며 가상 배송지와 가상 결제만 사용합니다.
- AI 고객 주문은 기존 상품 재고와 판매량을 변경하므로 테스트용 상품 데이터로만 실행하세요.

### Gemini 연결 및 배포
GitHub Pages는 서버 API를 실행할 수 없으므로 Gemini API를 사용하려면 저장소를 Vercel에 연결해 배포해야 합니다. Vercel 프로젝트 Settings → Environment Variables에 다음 값을 등록하세요.
- `GEMINI_API_KEY`: Google AI Studio에서 발급한 Gemini API 키
- `AI_SIM_ACCESS_TOKEN`: 관리자 패널에 입력할 임의의 긴 비밀 토큰
- `GEMINI_MODEL` (선택): 기본값은 `gemini-2.5-flash`

배포 후 Vercel 도메인의 `/admin.html`에 접속해 AI 시뮬레이터 토큰을 입력하고 시작하세요. Gemini API 키는 프런트엔드나 GitHub 저장소에 입력하지 마세요. 현재 GitHub Pages 주소에서는 API 경로가 실행되지 않으므로 Gemini 연결 없이 로컬 의사결정 방식으로만 동작합니다. 실제 서비스가 아닌 테스트 시뮬레이션 전용입니다.
