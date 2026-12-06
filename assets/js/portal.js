/**
 * 초등 1~6학년 수학·사회 수준별 학습지 아카이브 메인 스크립트
 * - data/worksheets.json 파일을 읽어 학년/과목/검색어 필터링과 누적 통계 표시를 담당합니다.
 * - 보안상 위험한 HTML 삽입(innerHTML)을 피하고 안전한 DOM 요소 생성(textContent)을 사용합니다.
 */

(function () {
  "use strict";

  // 현재 화면의 필터 상태와 전체 학습지 목록을 보관하는 객체
  const state = {
    allWorksheets: [],
    selectedGrade: "all",   // "all" 또는 "1" ~ "6"
    selectedSubject: "all", // "all", "math", "social"
    searchQuery: ""
  };

  // HTML 요소 참조
  const els = {
    statTotal: document.getElementById("statTotal"),
    statMath: document.getElementById("statMath"),
    statSocial: document.getElementById("statSocial"),
    statActiveGrades: document.getElementById("statActiveGrades"),
    gradeTabs: document.getElementById("gradeTabs"),
    subjectPills: document.getElementById("subjectPills"),
    searchInput: document.getElementById("searchInput"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    resultSummary: document.getElementById("resultSummary"),
    worksheetGrid: document.getElementById("worksheetGrid"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    showAllBtn: document.getElementById("showAllBtn"),
    previewModal: document.getElementById("previewModal"),
    modalBadge: document.getElementById("modalBadge"),
    modalTitle: document.getElementById("modalTitle"),
    modalPrintBtn: document.getElementById("modalPrintBtn"),
    modalOpenTabBtn: document.getElementById("modalOpenTabBtn"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    previewFrame: document.getElementById("previewFrame")
  };

  /**
   * 보안 검증 함수: 학습지 경로가 반드시 'worksheets/' 폴더 내부의 .html 파일인지 확인합니다.
   * 외부 사이트 URL이나 상위 폴더 접근(..)을 차단하여 안전을 보장합니다.
   */
  function isSafeWorksheetPath(filePath) {
    if (typeof filePath !== "string") return false;
    const trimmed = filePath.trim();
    if (!trimmed.startsWith("worksheets/")) return false;
    if (trimmed.includes("..") || trimmed.includes("://")) return false;
    return trimmed.endsWith(".html");
  }

  /**
   * URL 주소창의 쿼리 파라미터(?grade=1&subject=math)를 읽어 초기 필터 상태에 반영합니다.
   */
  function readInitialFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const grade = params.get("grade");
    const subject = params.get("subject");
    const q = params.get("q");

    if (grade && (grade === "all" || ["1", "2", "3", "4", "5", "6"].includes(grade))) {
      state.selectedGrade = grade;
    }
    if (subject && ["all", "math", "social"].includes(subject)) {
      state.selectedSubject = subject;
    }
    if (typeof q === "string" && q.trim().length > 0) {
      state.searchQuery = q.trim();
      els.searchInput.value = state.searchQuery;
    }
  }

  /**
   * 현재 선택된 학년·과목·검색어를 URL 주소창에 반영합니다. (새로고침이나 링크 공유 시 유지됨)
   */
  function syncUrlWithFilters() {
    const params = new URLSearchParams();
    if (state.selectedGrade !== "all") params.set("grade", state.selectedGrade);
    if (state.selectedSubject !== "all") params.set("subject", state.selectedSubject);
    if (state.searchQuery) params.set("q", state.searchQuery);

    const queryStr = params.toString();
    const nextUrl = queryStr ? `${window.location.pathname}?${queryStr}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }

  /**
   * 상단 누적 통계 카드(전체, 수학, 사회, 활성 학년 수)를 계산해서 화면에 표시합니다.
   */
  function renderStats() {
    const list = state.allWorksheets;
    const mathCount = list.filter((item) => item.subject === "math").length;
    const socialCount = list.filter((item) => item.subject === "social").length;
    const activeGradeSet = new Set(list.map((item) => item.grade));

    els.statTotal.textContent = `${list.length}종`;
    els.statMath.textContent = `${mathCount}종`;
    els.statSocial.textContent = `${socialCount}종`;
    els.statActiveGrades.textContent = `${activeGradeSet.size} / 6학년`;
  }

  /**
   * 1~6학년 필터 탭을 만들고 각 학년에 누적된 학습지 개수를 배지로 표시합니다.
   */
  function renderGradeTabs() {
    els.gradeTabs.textContent = "";

    const tabDefinitions = [{ value: "all", label: "전체 학년" }];
    for (let g = 1; g <= 6; g += 1) {
      tabDefinitions.push({ value: String(g), label: `${g}학년` });
    }

    tabDefinitions.forEach((tab) => {
      const count =
        tab.value === "all"
          ? state.allWorksheets.length
          : state.allWorksheets.filter((item) => String(item.grade) === tab.value).length;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `grade-tab${state.selectedGrade === tab.value ? " active" : ""}`;
      btn.dataset.grade = tab.value;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", state.selectedGrade === tab.value ? "true" : "false");

      const labelSpan = document.createElement("span");
      labelSpan.textContent = tab.label;

      const countSpan = document.createElement("span");
      countSpan.className = "tab-count";
      countSpan.textContent = String(count);

      btn.appendChild(labelSpan);
      btn.appendChild(countSpan);

      btn.addEventListener("click", () => {
        state.selectedGrade = tab.value;
        renderAll();
      });

      els.gradeTabs.appendChild(btn);
    });
  }

  /**
   * 과목 필터 버튼의 선택 표시(active 클래스)를 현재 상태에 맞게 갱신합니다.
   */
  function syncSubjectButtons() {
    const buttons = els.subjectPills.querySelectorAll(".subject-pill");
    buttons.forEach((btn) => {
      const isSelected = btn.dataset.subject === state.selectedSubject;
      btn.classList.toggle("active", isSelected);
    });
  }

  /**
   * 현재 필터(학년 + 과목 + 검색어)에 맞는 학습지 목록을 추려 반환합니다.
   */
  function getFilteredWorksheets() {
    const keyword = state.searchQuery.toLowerCase();

    return state.allWorksheets.filter((item) => {
      if (state.selectedGrade !== "all" && String(item.grade) !== state.selectedGrade) {
        return false;
      }
      if (state.selectedSubject !== "all" && item.subject !== state.selectedSubject) {
        return false;
      }
      if (keyword) {
        const searchTarget = [
          item.title,
          item.unit,
          item.theme,
          item.description,
          item.subjectLabel,
          `${item.grade}학년`,
          ...(Array.isArray(item.tags) ? item.tags : []),
          ...(Array.isArray(item.levels) ? item.levels : [])
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchTarget.includes(keyword)) {
          return false;
        }
      }
      return true;
    });
  }

  /**
   * 학습지 1개를 나타내는 HTML 카드 요소를 안전하게 생성합니다.
   */
  function createWorksheetCard(item) {
    const card = document.createElement("article");
    card.className = "ws-card";

    // 상단 배지 줄 (학년, 과목, 일련번호)
    const top = document.createElement("div");
    top.className = "ws-card-top";

    const badges = document.createElement("div");
    badges.className = "ws-badges";

    const gradeBadge = document.createElement("span");
    gradeBadge.className = "badge-grade";
    gradeBadge.textContent = `${item.grade}학년`;

    const subjectBadge = document.createElement("span");
    const isMath = item.subject === "math";
    subjectBadge.className = `badge-subject ${isMath ? "badge-math" : "badge-social"}`;
    subjectBadge.textContent = isMath ? "📐 수학" : "🗺️ 사회";

    badges.appendChild(gradeBadge);
    badges.appendChild(subjectBadge);

    const codeSpan = document.createElement("span");
    codeSpan.className = "ws-code";
    codeSpan.textContent = `No.${item.code || "001"}`;

    top.appendChild(badges);
    top.appendChild(codeSpan);

    // 제목
    const title = document.createElement("h3");
    title.className = "ws-title";
    title.textContent = item.title;

    // 단원 & 소재 요약
    const meta = document.createElement("div");
    meta.className = "ws-meta";
    meta.textContent = `단원: ${item.unit || "-"} · 소재: ${item.theme || "-"}`;

    // 설명
    const desc = document.createElement("p");
    desc.className = "ws-desc";
    desc.textContent = item.description || "";

    // 수준 칩 목록
    const levelsWrap = document.createElement("div");
    levelsWrap.className = "ws-levels";
    if (Array.isArray(item.levels)) {
      item.levels.forEach((lvl) => {
        const chip = document.createElement("span");
        chip.className = "level-chip";
        chip.textContent = lvl;
        levelsWrap.appendChild(chip);
      });
    }

    // 하단 정보 & 버튼 영역
    const footer = document.createElement("div");
    footer.className = "ws-footer";

    const infoLine = document.createElement("div");
    infoLine.className = "ws-info-line";

    const specSpan = document.createElement("span");
    const answerText = item.hasAnswerKey ? "정답지 포함" : "문제지";
    specSpan.textContent = `A4 ${item.pages || 1}쪽 · 총 ${item.problemCount || 0}문제 · ${answerText}`;

    const dateSpan = document.createElement("span");
    dateSpan.textContent = item.createdAt || "";

    infoLine.appendChild(specSpan);
    infoLine.appendChild(dateSpan);

    const actions = document.createElement("div");
    actions.className = "ws-actions";

    const safeHref = isSafeWorksheetPath(item.path) ? `./${item.path}` : "#";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "btn-outline";
    previewBtn.textContent = "👀 미리보기";
    previewBtn.addEventListener("click", () => openPreviewModal(item, safeHref));

    const openLink = document.createElement("a");
    openLink.className = "btn-primary";
    openLink.href = safeHref;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.textContent = "🖨️ 열기 / A4 인쇄";

    actions.appendChild(previewBtn);
    actions.appendChild(openLink);

    footer.appendChild(infoLine);
    footer.appendChild(actions);

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(desc);
    card.appendChild(levelsWrap);
    card.appendChild(footer);

    return card;
  }

  /**
   * 필터링된 학습지 목록을 화면에 그리거나, 비어 있으면 안내 화면을 보여줍니다.
   */
  function renderWorksheetList() {
    const filtered = getFilteredWorksheets();
    els.worksheetGrid.textContent = "";

    const gradeText = state.selectedGrade === "all" ? "전체 학년" : `${state.selectedGrade}학년`;
    const subjectText =
      state.selectedSubject === "all"
        ? "전체 과목"
        : state.selectedSubject === "math"
        ? "수학"
        : "사회";

    els.resultSummary.textContent = `${gradeText} · ${subjectText} 학습지 ${filtered.length}종`;

    if (filtered.length === 0) {
      els.worksheetGrid.classList.add("hidden");
      els.emptyState.classList.remove("hidden");

      if (state.searchQuery) {
        els.emptyTitle.textContent = `'${state.searchQuery}' 검색 결과가 없습니다`;
        els.emptyDesc.textContent = "다른 검색어를 입력하거나 필터를 초기화해 보세요.";
      } else {
        els.emptyTitle.textContent = `${gradeText} ${subjectText} 학습지는 준비 중입니다`;
        els.emptyDesc.textContent = "새 학습지가 제작되면 이 자리에 자동으로 누적되어 나타납니다.";
      }
      return;
    }

    els.emptyState.classList.add("hidden");
    els.worksheetGrid.classList.remove("hidden");

    filtered.forEach((item) => {
      els.worksheetGrid.appendChild(createWorksheetCard(item));
    });
  }

  /**
   * 빠른 미리보기 모달 열기
   */
  function openPreviewModal(item, safeHref) {
    if (safeHref === "#") return;
    els.modalBadge.textContent = `${item.grade}학년 · ${item.subjectLabel}`;
    els.modalTitle.textContent = item.title;
    els.modalOpenTabBtn.href = safeHref;
    els.previewFrame.src = safeHref;
    els.previewModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  /**
   * 빠른 미리보기 모달 닫기
   */
  function closePreviewModal() {
    els.previewModal.classList.add("hidden");
    els.previewFrame.src = "about:blank";
    document.body.style.overflow = "";
  }

  /**
   * 화면 전체 다시 그리기
   */
  function renderAll() {
    renderStats();
    renderGradeTabs();
    syncSubjectButtons();
    renderWorksheetList();
    syncUrlWithFilters();
  }

  /**
   * 필터 초기화
   */
  function resetFilters() {
    state.selectedGrade = "all";
    state.selectedSubject = "all";
    state.searchQuery = "";
    els.searchInput.value = "";
    renderAll();
  }

  /**
   * 버튼과 입력창 이벤트 연결
   */
  function bindEvents() {
    // 과목 버튼 클릭
    els.subjectPills.addEventListener("click", (event) => {
      const btn = event.target.closest(".subject-pill");
      if (!btn) return;
      state.selectedSubject = btn.dataset.subject || "all";
      renderAll();
    });

    // 검색어 입력
    els.searchInput.addEventListener("input", (event) => {
      state.searchQuery = event.target.value.trim();
      renderWorksheetList();
      syncUrlWithFilters();
    });

    // 필터 초기화 버튼 & 전체 보기 버튼
    els.resetFilterBtn.addEventListener("click", resetFilters);
    els.showAllBtn.addEventListener("click", resetFilters);

    // 모달 닫기 및 인쇄 버튼
    els.modalCloseBtn.addEventListener("click", closePreviewModal);
    els.previewModal.addEventListener("click", (event) => {
      if (event.target === els.previewModal) {
        closePreviewModal();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !els.previewModal.classList.contains("hidden")) {
        closePreviewModal();
      }
    });

    els.modalPrintBtn.addEventListener("click", () => {
      const frameWindow = els.previewFrame.contentWindow;
      if (frameWindow) {
        frameWindow.focus();
        frameWindow.print();
      }
    });
  }

  /**
   * 최초 실행: data/worksheets.json을 불러와 화면을 구성합니다.
   */
  async function init() {
    readInitialFiltersFromUrl();
    bindEvents();

    try {
      const response = await fetch("./data/worksheets.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const rawList = Array.isArray(data.worksheets) ? data.worksheets : [];

      // 최신 번호 또는 등록일 순으로 정렬해 누적 관리하기 쉽게 합니다.
      state.allWorksheets = rawList.sort((a, b) => {
        if (a.grade !== b.grade) return a.grade - b.grade;
        return String(b.code || "").localeCompare(String(a.code || ""));
      });

      renderAll();
    } catch (error) {
      els.resultSummary.textContent = "학습지 목록을 불러오지 못했습니다.";
      els.emptyState.classList.remove("hidden");
      els.emptyTitle.textContent = "데이터를 불러오는 중 오류가 발생했습니다";
      els.emptyDesc.textContent =
        "로컬 서버 또는 배포된 웹 주소에서 열어 주세요. (파일 직접 열기에서는 브라우저 보안 정책으로 JSON 로드가 제한될 수 있습니다.)";
      console.error("Failed to load worksheets.json:", error);
    }
  }

  init();
})();
