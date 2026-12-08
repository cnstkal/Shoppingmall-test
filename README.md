# OBJECT — 쇼핑몰 테스트 데모

고객용 쇼핑몰과 관리자 페이지가 Firebase Firestore 및 Cloudinary에 연결된 정적 웹앱입니다.

## 페이지
- 쇼핑몰: https://cnstkal.github.io/Shoppingmall-test/
- 관리자: https://cnstkal.github.io/Shoppingmall-test/admin.html

## 최초 설정 (필수)
1. Firebase Console에서 프로젝트 `fanfic-228b7`의 **Firestore Database**를 생성합니다.
2. Firestore의 Rules 메뉴에서 저장소의 `firestore.rules` 내용을 붙여넣고 게시합니다.
3. Cloudinary의 Upload Presets에서 `Everything`이 **Unsigned** 업로드를 허용하는지 확인합니다.
4. GitHub Pages 배포가 완료되면 위 주소로 접속합니다.

## 주요 기능\n- 상품 상세 페이지, 옵션 선택, 찜하기, 검색/정렬\n- 장바구니, 테스트 주문서, 주문번호+연락처로 주문 조회\n- 상품별 재고/품절/구매 제한/예약 판매/랜덤박스/세트/공동구매 유형\n- 쿠폰 할인, 공지사항/이벤트 배너, 후기 및 상품 문의\n- 관리자: 상품/재고, 주문 상태/운송장, 공지, 쿠폰, 후기/문의 관리\n- 실제 결제는 연결하지 않은 테스트 모드\n\n## 저장 구조
- `shoppingmall_products`: 상품 데이터
- `shoppingmall_orders`: 테스트 주문 데이터
- 상품 이미지는 Cloudinary에 업로드되고 이미지 URL이 Firestore 상품 문서에 저장됩니다.
- 상품/주문 데이터는 Firestore 실시간 구독으로 고객 페이지와 관리자 페이지에 반영됩니다.
- 장바구니는 각 브라우저의 Local Storage에 저장됩니다.

## 주의
현재는 로그인과 실제 결제를 생략한 테스트용 설정입니다. `firestore.rules`는 누구나 상품과 주문을 읽고 쓰도록 허용하므로 실제 운영/개인정보/실결제에 사용하면 안 됩니다. Firebase 프로젝트의 다른 데이터와 분리하기 위해 쇼핑몰 전용 컬렉션만 사용합니다.


## 브랜치 사용 안내
- 작업 및 커밋은 **main 브랜치만** 사용합니다.
- main 이외의 브랜치는 생성하거나 사용하지 마세요.
- 변경 사항은 main 브랜치에 직접 반영합니다.
