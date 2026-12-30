#!/usr/bin/env python3
"""리워드픽 저장소 개인정보·개인 응모 기록 검사기 (커밋 전 필수)

사용법:
  python3 check_pii.py                    # 저장소 작업 트리 검사 (pre-commit 훅이 호출)
  python3 check_pii.py --history          # git 전체 이력(패치·작성자·커밋 메시지) 검사
  python3 check_pii.py --message-file F   # 커밋 메시지 파일까지 검사 (pre-commit 훅이 호출)

검사 항목:
  1) 사용자 전화번호 변형·이름·개인 이메일
     - 정확한 값은 로컬 전용 `.pii_terms.local.json`(커밋 금지)의 terms 목록으로 검사
     - 일반 패턴: 휴대전화 번호, 무료 메일 주소
  2) 사용자 거주지 표기 — 거주·주소·성명 같은 개인 맥락 안의 서울 주요 지명
     (공모전 주최 지명은 그대로 둡니다)
  3) 개인 응모 상태·기록 — 응모 상태 태그·문구, 제출 날짜 스탬프, 응모 상태 JSON 필드
  4) 참고 정보: data.json에 남아 있는 주최 측 공식 이메일 목록을 출력 (보존 확인용)

통과(0건)면 exit 0, 하나라도 걸리면 exit 1.
이 스크립트 자신과 로컬 목록 파일은 검사 대상에서 뺍니다.
"""
from __future__ import annotations

import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
LOCAL_TERMS = ROOT / ".pii_terms.local.json"
SKIP_NAMES = {"check_pii.py", ".pii_terms.local.json"}
SKIP_DIRS = {".git", "__pycache__", "node_modules"}

# 주최 측 공식 문의·접수 이메일 (개인정보 검사 대상이 아님)
ALLOWED_HOST_EMAILS = {
    "prteam@tcs-asia.org",
    "mascot@seoul.mfa.gov.il",
    "stj1999@korea.kr",
    "management02@sjcu.ac.kr",
}
# 개인 이메일로 보는 무료 메일·회사 도메인 (ALLOWED_HOST_EMAILS 제외)
FREE_MAIL_DOMAINS = (
    "gmail.com", "naver.com", "hanmail.net", "daum.net", "nate.com",
    "kakao.com", "hotmail.com", "outlook.com", "icloud.com", "zoom" + "ansa.com",
)

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
MOBILE_RE = re.compile(r"(?<!\d)01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)")

# 개인 응모 상태·기록 (문자열을 쪼개 써서 이 스크립트가 자기 자신에 걸리지 않게 함)
STATE_PATTERNS = [
    "응모" + r"\s?" + "완료",
    "제출" + r"\s?" + "완료",
    "참여" + r"\s?" + "완료",
    "접수" + r"\s?" + "완료",
    "응" + "모일",
    "응모" + "했",
    "제출" + "했",
    "응모하지" + r"\s?" + "않았",
    "응모하지" + r"\s?" + "못했",
    "막" + "혔",
    "투표" + r"\s?" + "제출",
    "내" + r"\s?" + "메모",
    "확인" + r"\s?—",
    r"\d{1,2}/\d{1,2}\s*\d{1,2}:\d{2}",          # 12/30 18:05 같은 제출 시각 스탬프
    r"\d{1,2}/\d{1,2}\s*(확인|제출|응모|투표|응답)",
]
STATE_RE = re.compile("|".join(STATE_PATTERNS))
STATE_TAG_RE = re.compile("['\"]" + "막" + "힘" + "['\"]")

# 사용자 거주지 표기 (개인 맥락 안에서만)
PLACE = "(" + "|".join(["성" + "수", "노" + "원", "용" + "산", "성" + "동"]) + ")"
CONTEXT = "(거주|주소|성명|사는|거주지|자택)"
RESIDENCE_PATTERNS = [
    CONTEXT + r"[^.\n]{0,25}" + PLACE,
    PLACE + r"[^.\n]{0,25}" + CONTEXT,
]
RESIDENCE_RE = re.compile("|".join(RESIDENCE_PATTERNS))

JSON_FIELD_RE = re.compile(
    r'"(status|applied|appliedAt|submitted|submittedAt|defaultDone|myMemo|memo)\s*:'
)


def mask(text: str) -> str:
    s = text.strip()
    if len(s) <= 2:
        return "*" * len(s)
    return s[0] + "***" + s[-1] + f"(len={len(s)})"


def load_terms():
    if LOCAL_TERMS.exists():
        try:
            data = json.loads(LOCAL_TERMS.read_text(encoding="utf-8"))
            return [t for t in data.get("terms", []) if t]
        except Exception as exc:  # noqa: BLE001
            print(f"[warn] 로컬 목록 파일을 읽지 못했습니다: {exc}")
    return []


def scan_text(text: str, source: str, terms, is_json: bool, hits: list):
    for lineno, line in enumerate(text.splitlines(), 1):
        for term in terms:
            if term and term in line:
                hits.append((source, lineno, "term", mask(term)))
        for m in MOBILE_RE.finditer(line):
            hits.append((source, lineno, "mobile", mask(m.group(0))))
        for m in EMAIL_RE.finditer(line):
            addr = m.group(0)
            if addr in ALLOWED_HOST_EMAILS:
                continue
            domain = addr.rsplit("@", 1)[-1].lower()
            if domain in FREE_MAIL_DOMAINS:
                hits.append((source, lineno, "email", mask(addr)))
        for m in STATE_RE.finditer(line):
            hits.append((source, lineno, "state", mask(m.group(0))))
        for m in STATE_TAG_RE.finditer(line):
            hits.append((source, lineno, "state-tag", mask(m.group(0))))
        for m in RESIDENCE_RE.finditer(line):
            hits.append((source, lineno, "residence", mask(m.group(0))))
        if is_json:
            for m in JSON_FIELD_RE.finditer(line):
                hits.append((source, lineno, "state-field", m.group(1)))


def scan_tree(terms):
    hits = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        if path.name in SKIP_NAMES:
            continue
        rel = path.relative_to(ROOT).as_posix()
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        scan_text(text, rel, terms, path.suffix.lower() == ".json", hits)
    return hits


def _git(*args):
    return subprocess.run(
        ["git", "-C", str(ROOT), *args],
        capture_output=True, text=True,
    )


def scan_history(terms):
    hits = []
    # 작성자·커밋터·커밋 제목
    meta = _git("log", "--all", "--format=%h%x09%an%x09%ae%x09%cn%x09%ce%x09%s")
    if meta.returncode != 0:
        hits.append(("git", 0, "history-error", meta.stderr.strip()[:80]))
        return hits, 0
    meta_lines = meta.stdout.splitlines()
    if not meta_lines:
        hits.append(("git", 0, "history-empty", "no commits"))
        return hits, 0
    for line in meta_lines:
        sha = line.split("\t")[0]
        for term in terms:
            if term and term in line:
                hits.append((f"commit-meta:{sha}", 0, "term", mask(term)))
        for m in EMAIL_RE.finditer(line):
            addr = m.group(0)
            if addr in ALLOWED_HOST_EMAILS:
                continue
            domain = addr.rsplit("@", 1)[-1].lower()
            if domain in FREE_MAIL_DOMAINS:
                hits.append((f"commit-meta:{sha}", 0, "email", mask(addr)))
    # 전체 패치 (check_pii.py 자체는 제외)
    patch = _git("log", "--all", "-p", "--", ".", ":(exclude)check_pii.py")
    scan_text(patch.stdout, "git-history-patch", terms, False, hits)
    commits = len(meta_lines)
    return hits, commits


def preserved_host_emails():
    data_path = ROOT / "data.json"
    if not data_path.exists():
        return []
    text = data_path.read_text(encoding="utf-8")
    found = sorted({m.group(0) for m in EMAIL_RE.finditer(text) if m.group(0) in ALLOWED_HOST_EMAILS})
    return found


def main(argv):
    terms = load_terms()
    history = "--history" in argv
    msg_files = []
    for i, a in enumerate(argv):
        if a == "--message-file" and i + 1 < len(argv):
            msg_files.append(argv[i + 1])

    hits = scan_tree(terms)
    extra = ""
    if history:
        hist_hits, commits = scan_history(terms)
        hits.extend(hist_hits)
        extra = f" / 이력 커밋 {commits}개 검사"
    for mf in msg_files:
        p = pathlib.Path(mf)
        if not p.is_absolute():
            p = ROOT / mf
        if p.exists():
            before = len(hits)
            scan_text(p.read_text(encoding="utf-8", errors="ignore"), str(mf), terms, False, hits)
            if len(hits) > before:
                print(f"[hit] 커밋 메시지 {mf}")

    host = preserved_host_emails()
    print(f"[check_pii] 로컬 terms {len(terms)}개{extra}")
    print(f"[check_pii] data.json 보존 주최 이메일 {len(host)}건: {', '.join(host) if host else '(없음)'}")
    if hits:
        print(f"[check_pii] FAIL — {len(hits)}건 발견")
        for src, line, kind, preview in hits[:80]:
            print(f"  - {src}:{line} [{kind}] {preview}")
        if len(hits) > 80:
            print(f"  ... 외 {len(hits) - 80}건")
        return 1
    print("[check_pii] PASS — 개인정보·응모 기록 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
