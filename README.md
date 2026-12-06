# 초등 1~6학년 수학·사회 수준별 학습지 아카이브

초등학교 1학년부터 6학년까지의 **수학·사회 수준별 A4 학습지**를 차곡차곡 누적하여 보관하고, 웹에서 바로 미리 보기 및 인쇄할 수 있는 정적 웹 아카이브입니다.

---

## 📁 폴더 구조

```text
elementary-worksheets/
├── index.html                          # 메인 학습지 포털 (학년/과목 필터, 검색, 누적 통계)
├── assets/
│   ├── css/portal.css                  # 메인 포털 스타일시트
│   └── js/portal.js                    # 목록 불러오기, 필터링, 미리보기 모달 스크립트
├── data/
│   └── worksheets.json                 # 전체 학습지 메타데이터 목록 (새 학습지 추가 시 등록)
├── worksheets/                         # 학년·과목별 학습지 HTML 누적 폴더
│   ├── grade-1/ (math, social)
│   ├── grade-2/ (math, social)
│   ├── grade-3/ (math, social)
│   ├── grade-4/ (math, social)
│   ├── grade-5/ (math, social)
│   └── grade-6/ (math, social)
├── scripts/
│   └── validate-catalog.mjs            # 카탈로그 및 학습지 파일 무결성 자동 검증 스크립트
└── vercel.json                         # Vercel 정적 호스팅 및 보안 헤더 설정
```

---

## ➕ 새 학습지 누적 추가 방법 (3단계)

1. **HTML 파일 저장**: 해당하는 학년·과목 폴더에 새 학습지 HTML 파일을 넣습니다.
   - 예: `worksheets/grade-3/social/001-our-town-map.html`
   - 툴바(`.toolbar.no-print`)에 `<a href="../../../index.html" class="back-btn">← 학습지 목록으로</a>` 링크를 넣으면 메인 포털로 쉽게 돌아올 수 있습니다.
2. **목록 등록**: `data/worksheets.json`의 `"worksheets"` 배열에 새 학습지 정보를 추가합니다.
3. **검증 및 배포**:
   ```bash
   node scripts/validate-catalog.mjs
   git add .
   git commit -m "feat: 3학년 사회 우리 고장 학습지 추가"
   git push
   ```
   GitHub에 푸시하면 연결된 Vercel 사이트에 자동으로 반영됩니다.
