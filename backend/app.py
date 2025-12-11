# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import uuid
from datetime import date, timedelta
from werkzeug.security import generate_password_hash, check_password_hash

DB_PATH = "study_app.db"


# ---------- DB 유틸 ----------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    # SQLite 에서 ON DELETE CASCADE 등이 동작하려면 매 커넥션마다 설정 필요
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    # users 테이블: 이메일 기반 회원 관리
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL      -- ISO 'YYYY-MM-DD'
        )
        """
    )

    # exams 테이블: id 를 TEXT(프론트와 동일) 로 사용
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS exams (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            date TEXT NOT NULL,           -- 'YYYY-MM-DD'
            target_hours INTEGER NOT NULL,
            tags TEXT                     -- '자료구조,OS,네트워크' 이런 식
        )
        """
    )

    # tasks 테이블: exam_id 로 exams.id 와 연결
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            exam_id TEXT NOT NULL,
            title TEXT NOT NULL,
            est_hours REAL,
            due TEXT,                     -- 'YYYY-MM-DD'
            status TEXT NOT NULL,         -- 'todo' | 'doing' | 'done'
            FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE
        )
        """
    )

    # logs 테이블: exam_id 로 exams.id 와 연결
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS logs (
            id TEXT PRIMARY KEY,
            exam_id TEXT NOT NULL,
            date TEXT NOT NULL,           -- 'YYYY-MM-DD'
            minutes INTEGER NOT NULL,
            note TEXT,
            FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE
        )
        """
    )

    conn.commit()
    conn.close()



def make_id() -> str:
    """전역적으로 사용할 ID 생성기 (프론트 uuid 느낌과 맞추기 위해 TEXT)."""
    return str(uuid.uuid4())


# ---------- Row → dict 변환기 ----------

def row_to_user(row: sqlite3.Row):
    if row is None:
        return None
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
    }

def row_to_exam(row: sqlite3.Row):
    if row is None:
        return None
    tags = row["tags"].split(",") if row["tags"] else []
    return {
        "id": row["id"],
        "title": row["title"],
        "date": row["date"],
        "targetHours": row["target_hours"],
        "tags": tags,
    }


def row_to_task(row: sqlite3.Row):
    if row is None:
        return None
    return {
        "id": row["id"],
        "examId": row["exam_id"],
        "title": row["title"],
        "estHours": row["est_hours"],
        "due": row["due"],
        "status": row["status"],
    }


def row_to_log(row: sqlite3.Row):
    if row is None:
        return None
    return {
        "id": row["id"],
        "examId": row["exam_id"],
        "date": row["date"],
        "minutes": row["minutes"],
        "note": row["note"],
    }


# ---------- Flask 앱 ----------

app = Flask(__name__)
# Vite 기본 포트(5173) 기준 CORS 허용
CORS(app, resources={r"/api/*": {"origins": "*"}})

# 앱 시작 시 DB 초기화
init_db()


# ---------- 공통 헬스체크 & 커리큘럼 (기존 기능 유지) ----------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"ok": True, "service": "study-app-api"})


# ---------- Auth: 회원가입 & 로그인 ----------

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(force=True, silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    name = (data.get("name") or "").strip()
    password = data.get("password") or ""

    if not email or not name or not password:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "email, name, password 는 모두 필수입니다.",
                }
            ),
            400,
        )

    if len(password) < 6:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "비밀번호는 최소 6자 이상이어야 합니다.",
                }
            ),
            400,
        )

    conn = get_db()
    cur = conn.cursor()

    # 이메일 중복 확인
    cur.execute("SELECT id FROM users WHERE email = ?;", (email,))
    if cur.fetchone() is not None:
        conn.close()
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "이미 사용 중인 이메일입니다.",
                }
            ),
            400,
        )

    uid = make_id()
    pw_hash = generate_password_hash(password)
    created_at = date.today().isoformat()

    cur.execute(
        """
        INSERT INTO users (id, email, name, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (uid, email, name, pw_hash, created_at),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "user": {
                "id": uid,
                "email": email,
                "name": name,
            },
        }
    )


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(force=True, silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "email, password 는 모두 필수입니다.",
                }
            ),
            400,
        )

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE email = ?;", (email,))
    row = cur.fetchone()
    conn.close()

    if row is None:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "이메일 또는 비밀번호가 올바르지 않습니다.",
                }
            ),
            400,
        )

    if not check_password_hash(row["password_hash"], password):
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "이메일 또는 비밀번호가 올바르지 않습니다.",
                }
            ),
            400,
        )

    user = row_to_user(row)
    # 간단하게 user.id 를 토큰처럼 돌려줌 (나중에 진짜 JWT 로 교체 가능)
    token = row["id"]

    return jsonify(
        {
            "ok": True,
            "user": user,
            "token": token,
        }
    )


SUPPORTED_EXAMS = ["정보처리기사", "정보보안기사", "토익"]


def generate_simple_curriculum(exam: str, days: int):
    """아주 단순한 주차별 텍스트 커리큘럼 (기존 데모용)."""
    weeks = max(1, days // 7)
    plan = []
    for i in range(1, weeks + 1):
        plan.append(f"{i}주차: {exam} 핵심 이론 정리 및 기출풀이")
    return plan


@app.route("/api/curriculum", methods=["GET"])
def curriculum():
    exam = request.args.get("exam")
    days = request.args.get("days", type=int, default=90)

    if not exam:
        return jsonify({"ok": False, "message": "exam 파라미터가 필요합니다."}), 400

    if exam not in SUPPORTED_EXAMS:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": f"지원하지 않는 시험입니다. ({', '.join(SUPPORTED_EXAMS)})",
                }
            ),
            400,
        )

    today = date.today()
    end_date = today + timedelta(days=days)
    weekly_plan = generate_simple_curriculum(exam, days)

    return jsonify(
        {
            "ok": True,
            "exam": exam,
            "days": days,
            "start_date": today.isoformat(),
            "end_date": end_date.isoformat(),
            "weekly_plan": weekly_plan,
        }
    )


# ---------- Exams REST API ----------

@app.route("/api/exams", methods=["GET"])
def list_exams():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM exams ORDER BY date ASC;")
    rows = cur.fetchall()
    conn.close()
    return jsonify([row_to_exam(r) for r in rows])


@app.route("/api/exams", methods=["POST"])
def create_exam():
    data = request.get_json(force=True, silent=True) or {}
    title = data.get("title")
    date_str = data.get("date")
    target_hours = data.get("targetHours")
    tags = data.get("tags", [])

    if not title or not date_str or target_hours is None:
        return (
            jsonify(
                {
                    "ok": False,
                    "message": "title, date, targetHours 는 필수입니다.",
                }
            ),
            400,
        )

    tags_str = ",".join(tags) if isinstance(tags, list) else str(tags)
    eid = data.get("id") or make_id()

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO exams (id, title, date, target_hours, tags)
        VALUES (?, ?, ?, ?, ?)
        """,
        (eid, title, date_str, int(target_hours), tags_str),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "exam": {
                "id": eid,
                "title": title,
                "date": date_str,
                "targetHours": int(target_hours),
                "tags": tags if isinstance(tags, list) else [],
            },
        }
    )


@app.route("/api/exams/<exam_id>", methods=["GET"])
def get_exam(exam_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM exams WHERE id = ?;", (exam_id,))
    row = cur.fetchone()
    conn.close()

    if row is None:
        return jsonify({"ok": False, "message": "시험을 찾을 수 없습니다."}), 404

    return jsonify({"ok": True, "exam": row_to_exam(row)})


@app.route("/api/exams/<exam_id>", methods=["PUT"])
def update_exam(exam_id):
    data = request.get_json(force=True, silent=True) or {}
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM exams WHERE id = ?;", (exam_id,))
    row = cur.fetchone()
    if row is None:
        conn.close()
        return jsonify({"ok": False, "message": "시험을 찾을 수 없습니다."}), 404

    title = data.get("title", row["title"])
    date_str = data.get("date", row["date"])
    target_hours = data.get("targetHours", row["target_hours"])
    tags = data.get("tags")
    if tags is None:
        tags_str = row["tags"]
    else:
        tags_str = ",".join(tags) if isinstance(tags, list) else str(tags)

    cur.execute(
        """
        UPDATE exams
        SET title = ?, date = ?, target_hours = ?, tags = ?
        WHERE id = ?
        """,
        (title, date_str, int(target_hours), tags_str, exam_id),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "exam": {
                "id": exam_id,
                "title": title,
                "date": date_str,
                "targetHours": int(target_hours),
                "tags": tags if isinstance(tags, list) else (row["tags"] or "").split(","),
            },
        }
    )


@app.route("/api/exams/<exam_id>", methods=["DELETE"])
def delete_exam(exam_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM exams WHERE id = ?;", (exam_id,))
    deleted = cur.rowcount
    conn.commit()
    conn.close()

    if deleted == 0:
        return jsonify({"ok": False, "message": "삭제할 시험이 없습니다."}), 404

    # ON DELETE CASCADE 덕분에 관련 tasks, logs 도 함께 삭제됨
    return jsonify({"ok": True})


# ---------- Tasks REST API ----------

@app.route("/api/tasks", methods=["GET"])
def list_tasks():
    exam_id = request.args.get("examId")
    conn = get_db()
    cur = conn.cursor()
    if exam_id:
        cur.execute("SELECT * FROM tasks WHERE exam_id = ? ORDER BY due ASC;", (exam_id,))
    else:
        cur.execute("SELECT * FROM tasks ORDER BY due ASC;")
    rows = cur.fetchall()
    conn.close()
    return jsonify([row_to_task(r) for r in rows])


@app.route("/api/tasks", methods=["POST"])
def create_task():
    data = request.get_json(force=True, silent=True) or {}
    exam_id = data.get("examId")
    title = data.get("title")
    est_hours = data.get("estHours")
    due = data.get("due")
    status = data.get("status", "todo")

    if not exam_id or not title:
        return (
            jsonify({"ok": False, "message": "examId, title 은 필수입니다."}),
            400,
        )

    tid = data.get("id") or make_id()

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO tasks (id, exam_id, title, est_hours, due, status)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (tid, exam_id, title, est_hours, due, status),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "task": {
                "id": tid,
                "examId": exam_id,
                "title": title,
                "estHours": est_hours,
                "due": due,
                "status": status,
            },
        }
    )


@app.route("/api/tasks/<task_id>", methods=["GET"])
def get_task(task_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,))
    row = cur.fetchone()
    conn.close()
    if row is None:
        return jsonify({"ok": False, "message": "태스크를 찾을 수 없습니다."}), 404
    return jsonify({"ok": True, "task": row_to_task(row)})


@app.route("/api/tasks/<task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(force=True, silent=True) or {}
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,))
    row = cur.fetchone()
    if row is None:
        conn.close()
        return jsonify({"ok": False, "message": "태스크를 찾을 수 없습니다."}), 404

    title = data.get("title", row["title"])
    est_hours = data.get("estHours", row["est_hours"])
    due = data.get("due", row["due"])
    status = data.get("status", row["status"])

    cur.execute(
        """
        UPDATE tasks
        SET title = ?, est_hours = ?, due = ?, status = ?
        WHERE id = ?
        """,
        (title, est_hours, due, status, task_id),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "task": {
                "id": task_id,
                "examId": row["exam_id"],
                "title": title,
                "estHours": est_hours,
                "due": due,
                "status": status,
            },
        }
    )


@app.route("/api/tasks/<task_id>", methods=["DELETE"])
def delete_task(task_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM tasks WHERE id = ?;", (task_id,))
    deleted = cur.rowcount
    conn.commit()
    conn.close()

    if deleted == 0:
        return jsonify({"ok": False, "message": "삭제할 태스크가 없습니다."}), 404

    return jsonify({"ok": True})


# ---------- Logs REST API ----------

@app.route("/api/logs", methods=["GET"])
def list_logs():
    exam_id = request.args.get("examId")
    conn = get_db()
    cur = conn.cursor()
    if exam_id:
        cur.execute("SELECT * FROM logs WHERE exam_id = ? ORDER BY date DESC;", (exam_id,))
    else:
        cur.execute("SELECT * FROM logs ORDER BY date DESC;")
    rows = cur.fetchall()
    conn.close()
    return jsonify([row_to_log(r) for r in rows])


@app.route("/api/logs", methods=["POST"])
def create_log():
    data = request.get_json(force=True, silent=True) or {}
    exam_id = data.get("examId")
    date_str = data.get("date")
    minutes = data.get("minutes")
    note = data.get("note")

    if not exam_id or not date_str or minutes is None:
        return (
            jsonify({"ok": False, "message": "examId, date, minutes 는 필수입니다."}),
            400,
        )

    lid = data.get("id") or make_id()

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO logs (id, exam_id, date, minutes, note)
        VALUES (?, ?, ?, ?, ?)
        """,
        (lid, exam_id, date_str, int(minutes), note),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "log": {
                "id": lid,
                "examId": exam_id,
                "date": date_str,
                "minutes": int(minutes),
                "note": note,
            },
        }
    )


@app.route("/api/logs/<log_id>", methods=["GET"])
def get_log(log_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM logs WHERE id = ?;", (log_id,))
    row = cur.fetchone()
    conn.close()
    if row is None:
        return jsonify({"ok": False, "message": "로그를 찾을 수 없습니다."}), 404
    return jsonify({"ok": True, "log": row_to_log(row)})


@app.route("/api/logs/<log_id>", methods=["PUT"])
def update_log(log_id):
    data = request.get_json(force=True, silent=True) or {}
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM logs WHERE id = ?;", (log_id,))
    row = cur.fetchone()
    if row is None:
        conn.close()
        return jsonify({"ok": False, "message": "로그를 찾을 수 없습니다."}), 404

    date_str = data.get("date", row["date"])
    minutes = data.get("minutes", row["minutes"])
    note = data.get("note", row["note"])

    cur.execute(
        """
        UPDATE logs
        SET date = ?, minutes = ?, note = ?
        WHERE id = ?
        """,
        (date_str, int(minutes), note, log_id),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "ok": True,
            "log": {
                "id": log_id,
                "examId": row["exam_id"],
                "date": date_str,
                "minutes": int(minutes),
                "note": note,
            },
        }
    )


@app.route("/api/logs/<log_id>", methods=["DELETE"])
def delete_log(log_id):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM logs WHERE id = ?;", (log_id,))
    deleted = cur.rowcount
    conn.commit()
    conn.close()

    if deleted == 0:
        return jsonify({"ok": False, "message": "삭제할 로그가 없습니다."}), 404

    return jsonify({"ok": True})


if __name__ == "__main__":
    # 개발용 실행
    app.run(host="0.0.0.0", port=5000, debug=True)
