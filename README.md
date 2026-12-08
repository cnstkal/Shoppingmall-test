# OBJECT — 가상 쇼핑몰 데모

고객용 쇼핑몰과 운영자용 관리자 페이지를 분리한 정적 프론트엔드 데모입니다.

## 페이지
- `index.html`: 쇼핑몰 메인, 상품 카테고리/검색/정렬, 장바구니, 데모 주문
- `admin.html`: 관리자 대시보드, 상품 등록·수정·삭제, 주문 상태 관리, 스토어 정보
- `styles.css`: 반응형 디자인
- `app.js`: 화면 동작 및 데모 데이터 관리

## 실행
GitHub Pages를 활성화하면 별도 빌드 없이 정적 페이지로 실행할 수 있습니다.
- 쇼핑몰: `https://cnstkal.github.io/Shoppingmall-test/`
- 관리자: `https://cnstkal.github.io/Shoppingmall-test/admin.html`

## 참고
현재 데이터는 브라우저 Local Storage에 저장됩니다. 따라서 같은 브라우저에서만 데이터가 공유되며, 실제 회원 로그인·서버 데이터베이스·결제·실제 주문 연동은 포함하지 않은 UI 프로토타입입니다.
