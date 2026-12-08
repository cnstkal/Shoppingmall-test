# OBJECT GOODS — 쇼핑몰 테스트 데모

고객용 굿즈 쇼핑몰과 관리자 페이지입니다. Firebase Firestore와 Cloudinary를 연결하는 정적 웹앱이며, 실제 결제는 연결하지 않은 테스트 모드입니다.

## 페이지
- 쇼핑몰: https://cnstkal.github.io/Shoppingmall-test/
- 관리자: https://cnstkal.github.io/Shoppingmall-test/admin.html

## 주요 기능
- 상품 목록, 상세 페이지, 옵션 선택, 검색 및 카테고리/가격/인기 정렬
- 찜하기, 장바구니, 구매 수량 제한, 품절 및 판매 종료 처리
- 예약 판매, 랜덤박스, 세트 상품, 공동구매 상품 유형
- 테스트 주문서, 쿠폰 할인, 주문번호와 연락처를 통한 주문 조회
- 주문 상태 변경, 택배사/운송장 번호 입력 및 배송 조회
- 공지사항, 메인 이벤트 배너, 후기 및 상품 문의
- 관리자 상품/재고/주문/쿠폰/공지/후기 관리
- 상품 이미지 Cloudinary 업로드

## 최초 설정
1. Firebase Console에서 프로젝트 `fanfic-228b7`의 Firestore Database를 생성합니다.
2. Firestore Rules 메뉴에 저장소의 `firestore.rules` 내용을 붙여넣고 게시합니다.
3. Cloudinary Upload Presets에서 `Everything`이 Unsigned 업로드를 허용하는지 확인합니다.
4. GitHub Pages 배포 후 위 주소로 접속합니다.

## Firestore 컬렉션
- `shoppingmall_products`: 상품 및 재고
- `shoppingmall_orders`: 테스트 주문, 주문자/배송 정보, 배송 상태
- `shoppingmall_reviews`: 구매 후기 및 상품 문의
- `shoppingmall_notices`: 공지사항 및 이벤트 배너
- `shoppingmall_coupons`: 할인 쿠폰

장바구니와 찜 목록은 현재 접속한 브라우저의 Local Storage에 저장됩니다.

## 테스트 모드 보안 주의
로그인과 실제 결제를 생략했습니다. 현재 `firestore.rules`는 위 쇼핑몰 컬렉션에 누구나 읽기/쓰기 할 수 있도록 허용합니다. 주문자 연락처와 배송지도 테스트용으로만 입력하고, 실제 고객 개인정보나 결제 운영에는 절대 사용하지 마세요. 실서비스 전에는 관리자 인증, 고객별 데이터 접근 제한, 서버 측 주문 검증 및 결제 연동이 필요합니다.

## 브랜치 사용 안내
- 작업 및 커밋은 **main 브랜치만** 사용합니다.
- main 이외의 브랜치는 생성하거나 사용하지 마세요.
- 변경 사항은 main 브랜치에 직접 반영합니다.
