/**
 * 학습지 아카이브 카탈로그(data/worksheets.json) 자동 검증 스크립트
 * 실행 방법: node scripts/validate-catalog.mjs
 *
 * 검증 항목:
 * 1. data/worksheets.json 문법이 올바른지 확인
 * 2. 중복된 id가 없는지 확인
 * 3. 학년(1~6)과 과목(math 또는 social)이 올바른지 확인
 * 4. path가 안전한 상대 경로('worksheets/...')이며 실제 HTML 파일이 존재하는지 확인
 * 5. 각 HTML 파일 안에 A4 페이지(.page)가 1개 이상 있는지 확인
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT_DIR, "data", "worksheets.json");

function main() {
  if (!fs.existsSync(CATALOG_PATH)) {
    console.error("[오류] data/worksheets.json 파일이 없습니다.");
    process.exit(1);
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf-8"));
  } catch (err) {
    console.error("[오류] data/worksheets.json JSON 파싱 실패:", err.message);
    process.exit(1);
  }

  if (!Array.isArray(parsed.worksheets)) {
    console.error("[오류] data/worksheets.json의 worksheets 항목은 배열이어야 합니다.");
    process.exit(1);
  }

  const seenIds = new Set();
  let errorCount = 0;

  for (const [index, item] of parsed.worksheets.entries()) {
    const label = `[${index + 1}번째 항목: ${item.id || "ID 없음"}]`;

    if (!item.id || typeof item.id !== "string") {
      console.error(`${label} id가 누락되었습니다.`);
      errorCount += 1;
    } else if (seenIds.has(item.id)) {
      console.error(`${label} 중복된 id입니다: ${item.id}`);
      errorCount += 1;
    } else {
      seenIds.add(item.id);
    }

    if (!Number.isInteger(item.grade) || item.grade < 1 || item.grade > 6) {
      console.error(`${label} grade는 1~6 사이의 정수여야 합니다: ${item.grade}`);
      errorCount += 1;
    }

    if (!["math", "social"].includes(item.subject)) {
      console.error(`${label} subject는 'math' 또는 'social'이어야 합니다: ${item.subject}`);
      errorCount += 1;
    }

    if (
      typeof item.path !== "string" ||
      !item.path.startsWith("worksheets/") ||
      item.path.includes("..") ||
      !item.path.endsWith(".html")
    ) {
      console.error(`${label} path가 안전하지 않거나 형식이 잘못되었습니다: ${item.path}`);
      errorCount += 1;
      continue;
    }

    const absFilePath = path.join(ROOT_DIR, item.path);
    if (!fs.existsSync(absFilePath)) {
      console.error(`${label} 실제 HTML 파일이 존재하지 않습니다: ${item.path}`);
      errorCount += 1;
      continue;
    }

    const html = fs.readFileSync(absFilePath, "utf-8");
    const pageMatches = html.match(/class="page(?:\s|")/g) || [];
    if (pageMatches.length === 0) {
      console.error(`${label} HTML 파일 안에 .page 컨테이너가 없습니다: ${item.path}`);
      errorCount += 1;
    }

    if (typeof item.pages === "number" && pageMatches.length !== item.pages) {
      console.error(
        `${label} 메타데이터 pages(${item.pages})와 실제 .page 개수(${pageMatches.length})가 다릅니다.`
      );
      errorCount += 1;
    }

    console.log(
      `[통과] ${item.id} | ${item.grade}학년 ${item.subjectLabel || item.subject} | ${item.title} (${pageMatches.length}쪽)`
    );
  }

  if (errorCount > 0) {
    console.error(`\n검증 실패: 총 ${errorCount}건의 오류가 발견되었습니다.`);
    process.exit(1);
  }

  console.log(`\n카탈로그 검증 완료: 총 ${parsed.worksheets.length}종의 학습지가 모두 정상입니다.`);
}

main();
