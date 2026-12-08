# OBJECT GOODS — 굿즈 쇼핑몰 데모

고객용 굿즈 쇼핑몰과 관리자 페이지입니다. Firebase Firestore와 Cloudinary를 연결한 정적 웹앱이며, 실제 결제는 연결하지 않은 테스트 모드입니다.

## 페이지
- 쇼핑몰: https://cnstkal.github.io/Shoppingmall-test/
- 관리자: https://cnstkal.github.io/Shoppingmall-test/admin.html

## 고객 기능
- 상품 목록/상세, 옵션, 검색, 카테고리, 정렬
- 찜하기, 장바구니, 최근 본 상품, 품절 임박 표시
- 예약 판매, 랜덤박스, 세트, 공동구매 상품 유형
- 테스트 주문, 쿠폰, 적립금(동일 브라우저·연락처 기준), 주문 조회 및 배송 단계
- 주문 취소 요청, 재입고 알림 신청
- 후기 및 상품 문의, 공지·이벤트 배너·접속 팝업

## 관리자 기능
- 상품/옵션/재고 관리 및 이미지 업로드
- 주문 상태, 택배사/운송장, 취소 요청 확인
- 주문 고객 요약 및 매출/상품별 판매량 분석
- 주문·고객 CSV 내보내기
- 재입고 알림 신청 관리
- 공지/배너/팝업 등록, 쿠폰, 후기/문의 관리
- 주문 메모는 기존 주문 관리 화면에서 상태 변경 시 입력 가능

## 최초 설정
1. Firebase 프로젝트 `shopingmall-f3573`에서 Firestore Database를 생성합니다.
2. Firestore Rules 메뉴에 저장소의 `firestore.rules` 내용을 붙여넣고 게시합니다.
3. Cloudinary Upload Presets에서 `Everything`이 Unsigned 업로드를 허용하는지 확인합니다.
4. GitHub Pages 배포 후 접속합니다.

## Firestore 컬렉션
- `shoppingmall_products`: 상품 및 재고
- `shoppingmall_orders`: 테스트 주문 및 배송 정보
- `shoppingmall_reviews`: 후기 및 문의
- `shoppingmall_notices`: 공지/이벤트/팝업
- `shoppingmall_coupons`: 쿠폰
- `shoppingmall_restock`: 재입고 알림 신청

최근 본 상품과 장바구니/찜 목록은 브라우저 Local Storage에 저장됩니다. 고객 요약은 회원가입 기반이 아니라 주문 정보에서 집계하는 게스트 고객 요약입니다. 적립금은 브라우저 Local Storage에 연락처별로 저장되는 데모 기능이며, 다른 기기와 동기화되지 않습니다.

## 보안 주의
현재 Firestore 규칙은 테스트용 공개 권한입니다. 누구나 컬렉션의 데이터를 읽고 쓸 수 있으므로 실제 고객 개인정보, 실제 결제, 운영 주문에 사용하면 안 됩니다. 실서비스 전에는 Firebase Authentication, 관리자 권한, 사용자별 데이터 접근 제한, 서버 측 주문·재고 검증, 실제 결제 시스템이 필요합니다.

## 브랜치 정책
작업과 커밋은 `main` 브랜치만 사용합니다. 다른 브랜치를 생성하거나 사용하지 않습니다.
