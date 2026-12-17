"""GFA 소재 검수상태를 읽어 시트에 넘긴다 — 바뀐 것만 슬랙으로 간다.

브랜드검색은 공개 API 가 있어 Apps Script 가 직접 검수상태를 읽는다(bsInspectRun).
GFA 는 공개 API 가 없어서, 적재와 같이 **띄워 둔 크롬**이 관리 화면의 내부 API 로 소재 목록을 읽고
웹앱(gfaInspectPush)에 넘긴다. 지난번과 비교해 슬랙에 보내는 일은 Apps Script 가 한다.

    py gfa_inspect.py            한 시간이 안 지났으면 그냥 끝난다
    py gfa_inspect.py --now      시간과 상관없이 지금 한 번

gfa_watch.py(3분마다)가 끝에 이걸 부른다. 그래서 따로 예약 작업을 걸 필요가 없다.

크롬을 **새로 띄우지 않는다.** gfa_login.bat 으로 띄워 둔 크롬(포트 9222)에 붙기만 한다.
없거나 로그인이 풀렸으면 한 줄 남기고 다음 시간에 다시 해 본다 — 아무도 안 보는 때에
로그인 창을 띄워 놓고 기다리면 3분마다 크롬이 쌓인다.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(errors="replace", line_buffering=True)

sys.path.insert(0, str(Path(__file__).resolve().parent))
from get_gfa_report import (ADSET_LIST_PATH, CAMPAIGN_LIST_PATH, CREATIVE_INSPECTION, CREATIVE_LIST_PATH,  # noqa: E402
                            DEFAULT_ACCOUNT, MAX_PAGES, ORIGIN, SHEET_ENDPOINT,
                            api, attach_driver, list_all, logged_in_cookie, note,
                            push_key, rows_of)

HERE = Path(__file__).resolve().parent
STAMP = HERE / "gfa-inspect-last.txt"
LOG = str(HERE / "gfa-inspect.log")
EVERY_MINUTES = 60
PORT = 9222
WATCH_ADSET = {"RUNNABLE", "BEFORE_STARTING", "LEARNING", "LEARNING_LIMITED"}


def due() -> bool:
    """지난번 확인에서 한 시간이 지났는가. 확인을 시도한 시각을 남긴다 (성공이든 아니든)."""
    try:
        last = float(STAMP.read_text(encoding="utf-8").strip() or 0)
    except (OSError, ValueError):
        last = 0
    return time.time() - last >= EVERY_MINUTES * 60 - 30


def stamp() -> None:
    try:
        STAMP.write_text(str(time.time()), encoding="utf-8")
    except OSError:
        pass


def load_running() -> bool:
    """성과 적재(get_gfa_report.py)가 지금 같은 크롬을 쓰고 있는가.

    둘이 한 크롬에 동시에 붙으면 한쪽이 페이지를 옮길 때 다른 쪽의 fetch 가 끊긴다.
    적재가 도는 중이면 이번 시간은 건너뛴다 (다음 3분 뒤에 다시 본다).
    """
    try:
        out = subprocess.run(
            ["powershell", "-NoProfile", "-Command",
             "(Get-CimInstance Win32_Process -Filter \"Name like 'py%'\" "
             "| Where-Object { $_.CommandLine -like '*get_gfa_report*' } | Measure-Object).Count"],
            capture_output=True, text=True, timeout=30)
        return out.stdout.strip() not in ("", "0")
    except Exception:
        return False


FRESH_HOURS = 3


def fresh(row: dict) -> bool:
    """방금(3시간 안) 만든 소재인가. 처음 보는데 이미 승인 · 반려면, 확인 사이에 검수중을 거친 새 소재일 때만 알린다
    (12/17 — 범위를 넓히자 예전에 승인된 소재 97건이 한꺼번에 나감). 만든 시각을 못 읽으면 알리지 않는다."""
    stamp_text = (row.get("profile") or {}).get("createdAt") or ""
    if not stamp_text:
        for media in row.get("medias") or []:
            stamp_text = (media or {}).get("createdAt") or ""
            if stamp_text:
                break
    try:
        from datetime import datetime, timezone
        made = datetime.fromisoformat(str(stamp_text).replace("Z", "+00:00"))
        return (datetime.now(timezone.utc) - made).total_seconds() < FRESH_HOURS * 3600
    except (TypeError, ValueError):
        return False


def creatives(driver, account: str) -> list:
    """켜져 있는 캠페인 아래, 상태가 운영가능 · 시작전 · 학습중 · 학습제한인 광고그룹의 소재와 검수상태.

    소재 목록은 광고그룹 단위로만 물을 수 있다. 시작전 · 학습중 · 종료 · 타겟 비활성 같은
    종료 · 타겟 비활성 광고그룹은 보지 않는다 (12/16 운영가능만 → 12/17 새 소재가 올라가는 시작전과
    학습중 · 학습제한도 본다 — 시작전만 빼면 오픈 전 검수 결과를 놓친다).
    키는 초안 번호(no)다. realCreativeNo 는 승인 전에는 비어 있다가 생겨서, 그걸 쓰면
    검수중 → 승인 이 '새 소재' 로 보여 '검수중 → 승인' 대신 '승인' 만 나간다.
    """
    live = {str(row.get("no")) for row in list_all(driver, CAMPAIGN_LIST_PATH.format(account=account))
            if row.get("activated") and not row.get("deleted")}
    adsets = [row for row in list_all(driver, ADSET_LIST_PATH.format(account=account))
              if row.get("no") is not None and not row.get("deleted")
              and str(row.get("campaignNo")) in live and row.get("status") in WATCH_ADSET]
    out, failed = [], 0
    for adset in adsets:
        for page in range(MAX_PAGES):
            try:
                body = api(driver, CREATIVE_LIST_PATH.format(account=account), {
                    "adSetNo": adset["no"], "page": page, "size": 100,
                    "inspectionStatus": CREATIVE_INSPECTION,
                })
            except RuntimeError:
                failed += 1
                break
            rows = rows_of(body)
            for row in rows:
                status = row.get("status") or ""
                if not row.get("no") or status == "DELETED":
                    continue
                out.append({
                    "id": str(row["no"]),
                    "campaign": row.get("campaignName") or "",
                    "adset": row.get("adSetName") or adset.get("name") or "",
                    "name": row.get("name") or "",
                    "status": status,
                    "fresh": fresh(row),
                })
            if not rows or not isinstance(body, dict) or body.get("last", True):
                break
    print(f"  켜진 캠페인 {len(live)}개 · 볼 광고그룹 {len(adsets)}개 · 소재 {len(out)}건" + (f" · 못 읽은 광고그룹 {failed}개" if failed else ""))
    return out


DRY_BUILD = (12, 17, 1)  # 미리보기(dry)를 아는 서버 판 — 이보다 옛 서버는 dry 를 모르고 슬랙에 보내 버린다


def server_build() -> tuple:
    with urllib.request.urlopen(SHEET_ENDPOINT, timeout=60) as response:
        build = str(json.loads(response.read().decode("utf-8", "replace") or "{}").get("build") or "")
    try:
        day, n = build.split("-")
        month, date = day.split("/")
        return (int(month), int(date), int(n))
    except ValueError:
        return (0, 0, 0)


def push(rows: list, dry: bool = False) -> dict:
    body = {"action": "gfaInspectPush", "key": push_key(), "rows": rows}
    if dry:
        body["dry"] = True
    request = urllib.request.Request(
        SHEET_ENDPOINT,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "text/plain;charset=utf-8"})
    with urllib.request.urlopen(request, timeout=120) as response:
        text = response.read().decode("utf-8", "replace")
    try:
        return json.loads(text or "{}")
    except ValueError:
        raise RuntimeError("구글이 JSON 이 아닌 답을 보냈습니다")


def run(force: bool = False, account: str = DEFAULT_ACCOUNT, dry: bool = False) -> int:
    """dry: 시트도 슬랙도 건드리지 않고 무엇이 나갈지만 보여 준다 (시험용 — 로그 · 시각도 안 남김)."""
    if dry and server_build() < DRY_BUILD:
        print("배포된 서버가 미리보기를 모릅니다 (12/17-1 이전) — 슬랙에 나갈 수 있어 멈춥니다. Apps Script 를 배포해 주세요.")
        return 1
    if not dry and not force and not due():
        return 0
    if load_running():
        print("성과 적재가 도는 중이라 검수 확인은 다음에 합니다.")
        return 0
    if not dry:
        stamp()
    if not push_key():
        note(LOG, "실패 · 적재 열쇠가 없습니다")
        return 1

    driver = attach_driver(PORT)
    if not driver:
        note(LOG, "건너뜀 · 띄워 둔 크롬이 없습니다 (gfa_login.bat 을 실행해 두세요)")
        return 1
    # 붙은 크롬은 닫지 않는다 — 닫으면 로그인이 사라진다.
    try:
        if not driver.current_url.startswith(ORIGIN):
            driver.get(ORIGIN + "/")
        if not logged_in_cookie(driver):
            note(LOG, "건너뜀 · 로그인이 풀렸습니다 — 띄워 둔 크롬에서 네이버에 다시 로그인해 주세요")
            return 1
        rows = creatives(driver, account)
    except Exception as error:
        note(LOG, f"실패 · {type(error).__name__}: {str(error)[:300]}")
        return 1

    if not rows:
        note(LOG, "건너뜀 · 볼 소재가 없습니다 (켜진 캠페인에 볼 광고그룹이 없거나 못 읽음)")
        return 1
    try:
        answer = push(rows, dry=dry)
    except Exception as error:
        note(LOG, f"실패 · 시트에 못 넘김 — {error}")
        return 1
    if not answer.get("ok"):
        why = answer.get("error") or "까닭을 안 알려 줍니다"
        if "모르는 요청" in str(why):
            why += " (Apps Script 를 새 버전으로 다시 배포해 주세요)"
        note(LOG, f"실패 · 시트가 거절 — {why}")
        return 1
    if dry:
        if not answer.get("dry"):
            print("서버가 미리보기로 답하지 않았습니다 — 확인 필요")
            return 1
        for one in answer.get("changes") or []:
            print(f"  {one.get('campaign')} / {one.get('group')} / {one.get('ad')} : {one.get('from') or '(처음)'} → {one.get('to')}")
        print(answer.get("message"))
        return 0
    note(LOG, "성공 · " + str(answer.get("message") or f"소재 {len(rows)}건"))
    print(answer.get("message") or "끝났습니다.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="GFA 소재 검수상태를 시트에 넘긴다")
    parser.add_argument("--now", action="store_true", help="한 시간이 안 지났어도 지금 한 번")
    parser.add_argument("--dry", action="store_true", help="미리보기 — 시트 · 슬랙 안 건드리고 나갈 것만 보여 줌")
    parser.add_argument("--account", default=DEFAULT_ACCOUNT, help="광고계정 번호")
    args = parser.parse_args()
    return run(force=args.now, account=args.account, dry=args.dry)


if __name__ == "__main__":
    raise SystemExit(main())
