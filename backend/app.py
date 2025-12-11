import sqlite3
import uuid
from datetime import date
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

DB_PATH = "study_app.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def make_id() -> str:
    return str(uuid.uuid4())


def row_to_user(row: sqlite3.Row | None):
    if row is None:
        return None
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
    }


def row_to_exam(row: sqlite3.Row):
    tags = row["tags"] or ""
    tags_list = [t for t in tags.split(",") if t.strip()]
    return {
        "id": row["id"],
        "title": row["title"],
        "date": row["date"],
        "targetHours": row["target_hours"],
        "tags": tags_list,
    }


def row_to_task(row: sqlite3.Row):
    return {
        "id": row["id"],
        "examId": row["exam_id"],
        "title": row["title"],
        "estHours": row["est_hours"],
        "due": row["due"],
        "status": row["status"],
    }


def row_to_log(row: sqlite3.Row):
    return {
        "id": row["id"],
        "examId": row["exam_id"],
        "date": row["date"],
        "minutes": row["minutes"],
        "note": row["note"],
    }


def init_db():
    """SQLite 테이블 생성 (user별 데이터 분리)."""
    conn = get_db()
    cur = conn.cursor()

    # 사용자
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )

    # 시험 (user_id 로 소유자 구분)
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS exams (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            date TEXT NOT NULL,
            target_hours INTEGER NOT NULL,
            tags TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )

    # 할 일 (exams 에 종속)
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            exam_id TEXT NOT NULL,
            title TEXT NOT NULL,
            est_hours REAL,
            due TEXT,
            status TEXT NOT NULL,
            FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE
        )
        """
    )

    # 공부 로그 (exams 에 종속)
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS logs (
            id TEXT PRIMARY KEY,
            exam_id TEXT NOT NULL,
            date TEXT NOT NULL,
            minutes INTEGER NOT NULL,
            note TEXT,
            FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE
        )
        """
    )

    conn.commit()
    conn.close()


def get_current_user_id() -> str | None:
    """
    프론트에서 보내는 X-User-Id 헤더를 읽는다.
    로그인하지 않았으면 None.
    """
    uid = (request.headers.get("X-User-Id") or "").strip()
    return uid or None


app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

init_db()


# -------------------------------------------------------------------
# 공통 응답 헬퍼
# -------------------------------------------------------------------
def unauthorized():
    return jsonify({"ok": False, "message": "로그인이 필요합니다."}), 401


def not_found(msg="리소스를 찾을 수 없습니다."):
    return jsonify({"ok": False, "message": msg}), 404


# -------------------------------------------------------------------
# Health
# -------------------------------------------------------------------
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"ok": True, "service": "study-app-api"})


# -------------------------------------------------------------------
# Auth: 회원가입 / 로그인
# -------------------------------------------------------------------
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
                {"ok": False, "message": "비밀번호는 최소 6자 이상이어야 합니다."}
            ),
            400,
        )

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE email = ?;", (email,))
    if cur.fetchone() is not None:
        conn.close()
        return (
            jsonify({"ok": False, "message": "이미 사용 중인 이메일입니다."}),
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

    return jsonify({"ok": True, "user": {"id": uid, "email": email, "name": name}})


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(force=True, silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return (
            jsonify({"ok": False, "message": "email, password 는 모두 필수입니다."}),
            400,
        )

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE email = ?;", (email,))
    row = cur.fetchone()
    conn.close()

    if row is None or not check_password_hash(row["password_hash"], password):
        return (
            jsonify(
                {"ok": False, "message": "이메일 또는 비밀번호가 올바르지 않습니다."}
            ),
            400,
        )

    user = row_to_user(row)
    token = row["id"]  # 간단하게 user.id 를 토큰처럼 사용

    return jsonify({"ok": True, "user": user, "token": token})


# -------------------------------------------------------------------
# Exams (user별)
# -------------------------------------------------------------------
@app.route("/api/exams", methods=["GET"])
def list_exams():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM exams WHERE user_id = ? ORDER BY date ASC;", (user_id,)
    )
    rows = cur.fetchall()
    conn.close()

    return jsonify([row_to_exam(r) for r in rows])


@app.route("/api/exams", methods=["POST"])
def create_exam():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    data = request.get_json(force=True, silent=True) or {}
    title = (data.get("title") or "").strip()
    date_str = (data.get("date") or "").strip()
    target_hours = data.get("targetHours")
    tags = data.get("tags") or []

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

    eid = make_id()
    tags_str = ",".join(tags) if isinstance(tags, list) else str(tags)

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO exams (id, user_id, title, date, target_hours, tags)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (eid, user_id, title, date_str, int(target_hours), tags_str),
    )
    conn.commit()
    conn.close()

    return jsonify(row_to_exam({"id": eid, "title": title, "date": date_str,
                                "target_hours": int(target_hours), "tags": tags_str}))


def get_exam_owned(exam_id: str, user_id: str):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM exams WHERE id = ? AND user_id = ?;", (exam_id, user_id)
    )
    row = cur.fetchone()
    conn.close()
    return row


@app.route("/api/exams/<exam_id>", methods=["GET"])
def get_exam_detail(exam_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    row = get_exam_owned(exam_id, user_id)
    if row is None:
        return not_found("시험을 찾을 수 없습니다.")

    return jsonify(row_to_exam(row))


@app.route("/api/exams/<exam_id>", methods=["PUT"])
def update_exam(exam_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    row = get_exam_owned(exam_id, user_id)
    if row is None:
        return not_found("시험을 찾을 수 없습니다.")

    data = request.get_json(force=True, silent=True) or {}
    title = (data.get("title") or row["title"]).strip()
    date_str = (data.get("date") or row["date"]).strip()
    target_hours = data.get("targetHours") or row["target_hours"]
    tags = data.get("tags")
    if tags is None:
        tags_str = row["tags"]
    else:
        tags_str = ",".join(tags) if isinstance(tags, list) else str(tags)

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE exams
        SET title = ?, date = ?, target_hours = ?, tags = ?
        WHERE id = ? AND user_id = ?
        """,
        (title, date_str, int(target_hours), tags_str, exam_id, user_id),
    )
    conn.commit()
    conn.close()

    return jsonify(
        row_to_exam(
            {
                "id": exam_id,
                "title": title,
                "date": date_str,
                "target_hours": int(target_hours),
                "tags": tags_str,
            }
        )
    )


@app.route("/api/exams/<exam_id>", methods=["DELETE"])
def delete_exam(exam_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "DELETE FROM exams WHERE id = ? AND user_id = ?;", (exam_id, user_id)
    )
    deleted = cur.rowcount
    conn.commit()
    conn.close()

    if deleted == 0:
        return not_found("시험을 찾을 수 없습니다.")

    return jsonify({"ok": True})


# -------------------------------------------------------------------
# Tasks (시험 + user join)
# -------------------------------------------------------------------
@app.route("/api/tasks", methods=["GET"])
def list_tasks():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    exam_id = request.args.get("examId", "").strip() or None

    conn = get_db()
    cur = conn.cursor()

    if exam_id:
        cur.execute(
            """
            SELECT t.*
            FROM tasks t
            JOIN exams e ON t.exam_id = e.id
            WHERE e.user_id = ? AND t.exam_id = ?
            ORDER BY t.due IS NULL, t.due ASC;
            """,
            (user_id, exam_id),
        )
    else:
        cur.execute(
            """
            SELECT t.*
            FROM tasks t
            JOIN exams e ON t.exam_id = e.id
            WHERE e.user_id = ?
            ORDER BY t.due IS NULL, t.due ASC;
            """,
            (user_id,),
        )

    rows = cur.fetchall()
    conn.close()

    return jsonify([row_to_task(r) for r in rows])


@app.route("/api/tasks", methods=["POST"])
def create_task():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    data = request.get_json(force=True, silent=True) or {}
    exam_id = (data.get("examId") or "").strip()
    title = (data.get("title") or "").strip()
    est_hours = data.get("estHours")
    due = (data.get("due") or "").strip() or None
    status = (data.get("status") or "todo").strip() or "todo"

    if not exam_id or not title:
        return (
            jsonify(
                {"ok": False, "message": "examId, title 은 필수입니다."}
            ),
            400,
        )

    # exam 이 해당 user 의 것인지 확인
    if get_exam_owned(exam_id, user_id) is None:
        return not_found("해당 시험을 찾을 수 없습니다.")

    tid = make_id()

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
            "id": tid,
            "examId": exam_id,
            "title": title,
            "estHours": est_hours,
            "due": due,
            "status": status,
        }
    )


def get_task_owned(task_id: str, user_id: str):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT t.*
        FROM tasks t
        JOIN exams e ON t.exam_id = e.id
        WHERE t.id = ? AND e.user_id = ?;
        """,
        (task_id, user_id),
    )
    row = cur.fetchone()
    conn.close()
    return row


@app.route("/api/tasks/<task_id>", methods=["PUT"])
def update_task(task_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    row = get_task_owned(task_id, user_id)
    if row is None:
        return not_found("할 일을 찾을 수 없습니다.")

    data = request.get_json(force=True, silent=True) or {}
    title = (data.get("title") or row["title"]).strip()
    est_hours = data.get("estHours")
    if est_hours is None:
        est_hours = row["est_hours"]
    due = (data.get("due") or row["due"] or "").strip() or None
    status = (data.get("status") or row["status"]).strip()

    conn = get_db()
    cur = conn.cursor()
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
            "id": task_id,
            "examId": row["exam_id"],
            "title": title,
            "estHours": est_hours,
            "due": due,
            "status": status,
        }
    )


@app.route("/api/tasks/<task_id>", methods=["DELETE"])
def delete_task(task_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    # user 소유인지 확인
    row = get_task_owned(task_id, user_id)
    if row is None:
        return not_found("할 일을 찾을 수 없습니다.")

    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM tasks WHERE id = ?;", (task_id,))
    conn.commit()
    conn.close()

    return jsonify({"ok": True})


# -------------------------------------------------------------------
# Logs (user별, exam join)
# -------------------------------------------------------------------
@app.route("/api/logs", methods=["GET"])
def list_logs():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    exam_id = request.args.get("examId", "").strip() or None

    conn = get_db()
    cur = conn.cursor()

    if exam_id:
        cur.execute(
            """
            SELECT l.*
            FROM logs l
            JOIN exams e ON l.exam_id = e.id
            WHERE e.user_id = ? AND l.exam_id = ?
            ORDER BY l.date DESC, l.id DESC;
            """,
            (user_id, exam_id),
        )
    else:
        cur.execute(
            """
            SELECT l.*
            FROM logs l
            JOIN exams e ON l.exam_id = e.id
            WHERE e.user_id = ?
            ORDER BY l.date DESC, l.id DESC;
            """,
            (user_id,),
        )

    rows = cur.fetchall()
    conn.close()

    return jsonify([row_to_log(r) for r in rows])


@app.route("/api/logs", methods=["POST"])
def create_log():
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    data = request.get_json(force=True, silent=True) or {}
    exam_id = (data.get("examId") or "").strip()
    minutes = data.get("minutes")
    date_str = (data.get("date") or "").strip() or date.today().isoformat()
    note = (data.get("note") or "").strip() or None

    if not exam_id or minutes is None:
        return (
            jsonify(
                {"ok": False, "message": "examId, minutes 는 필수입니다."}
            ),
            400,
        )

    if get_exam_owned(exam_id, user_id) is None:
        return not_found("해당 시험을 찾을 수 없습니다.")

    lid = make_id()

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
            "id": lid,
            "examId": exam_id,
            "date": date_str,
            "minutes": int(minutes),
            "note": note,
        }
    )


def get_log_owned(log_id: str, user_id: str):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT l.*
        FROM logs l
        JOIN exams e ON l.exam_id = e.id
        WHERE l.id = ? AND e.user_id = ?
        """,
        (log_id, user_id),
    )
    row = cur.fetchone()
    conn.close()
    return row


@app.route("/api/logs/<log_id>", methods=["DELETE"])
def delete_log(log_id: str):
    user_id = get_current_user_id()
    if not user_id:
        return unauthorized()

    row = get_log_owned(log_id, user_id)
    if row is None:
        return not_found("공부 로그를 찾을 수 없습니다.")

    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM logs WHERE id = ?;", (log_id,))
    conn.commit()
    conn.close()

    return jsonify({"ok": True})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
