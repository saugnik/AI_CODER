import sys
import os
import subprocess
import tempfile

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="AI Coder Backend", version="1.0.0")

# Allow requests from the frontend (dev + production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Tighten this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExecuteRequest(BaseModel):
    code: str
    language: str


# ── Language configuration ──────────────────────────────────────────────
# "cmd"          → interpreted: just run the file
# "cmd_compile"  → compiled: compile first, then run with "cmd_run"
LANGUAGE_CONFIG = {
    "python": {
        "ext": ".py",
        "cmd": [sys.executable, "{file}"],
    },
    "javascript": {
        "ext": ".js",
        "cmd": ["node", "{file}"],
    },
    "typescript": {
        "ext": ".ts",
        "cmd": ["npx", "--yes", "ts-node", "{file}"],
    },
    "cpp": {
        "ext": ".cpp",
        "cmd_compile": ["g++", "-o", "{output}", "{file}"],
        "cmd_run": ["{output}"],
    },
    "c": {
        "ext": ".c",
        "cmd_compile": ["gcc", "-o", "{output}", "{file}"],
        "cmd_run": ["{output}"],
    },
    "java": {
        "ext": ".java",
        "filename": "Main",           # Java class name must match filename
        "cmd_compile": ["javac", "{file}"],
        "cmd_run": ["java", "-cp", "{dir}", "Main"],
    },
    "go": {
        "ext": ".go",
        "cmd": ["go", "run", "{file}"],
    },
    "rust": {
        "ext": ".rs",
        "cmd_compile": ["rustc", "-o", "{output}", "{file}"],
        "cmd_run": ["{output}"],
    },
    "ruby": {
        "ext": ".rb",
        "cmd": ["ruby", "{file}"],
    },
    "php": {
        "ext": ".php",
        "cmd": ["php", "{file}"],
    },
    "swift": {
        "ext": ".swift",
        "cmd": ["swift", "{file}"],
    },
    "kotlin": {
        "ext": ".kt",
        "cmd_compile": ["kotlinc", "{file}", "-include-runtime", "-d", "{output}.jar"],
        "cmd_run": ["java", "-jar", "{output}.jar"],
    },
    "bash": {
        "ext": ".sh",
        "cmd": ["bash", "{file}"],
    },
    "shell": {
        "ext": ".sh",
        "cmd": ["bash", "{file}"],
    },
}


def sub(template: str, file="", output="", dir=""):
    """Replace {file}, {output}, {dir} placeholders."""
    return template.replace("{file}", file).replace("{output}", output).replace("{dir}", dir)


def run_cmd(cmd, cwd, timeout=30):
    """Run a subprocess and return (stdout, stderr, returncode)."""
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=cwd,
        )
        return result.stdout, result.stderr, result.returncode
    except subprocess.TimeoutExpired:
        return "", f"⏱️ Execution timed out ({timeout}s limit).", 1
    except FileNotFoundError as e:
        fname = getattr(e, "filename", str(e))
        return "", f"❌ Runtime not found: '{fname}'\nMake sure it's installed and in your PATH.", 1


# ── Health check ────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "message": "AI Coder Backend is running 🚀"}


# ── Code execution endpoint ─────────────────────────────────────────────
@app.post("/api/execute")
def execute_code(req: ExecuteRequest):
    config = LANGUAGE_CONFIG.get(req.language.lower())
    if not config:
        return {
            "output": "",
            "error": f"Language '{req.language}' is not supported by this backend.",
        }

    with tempfile.TemporaryDirectory() as tmpdir:
        # Use a fixed filename for Java (class name must match)
        base_name = config.get("filename", "code")
        filepath = os.path.join(tmpdir, base_name + config["ext"])
        output_path = os.path.join(tmpdir, "output")

        with open(filepath, "w", encoding="utf-8") as f:
            f.write(req.code)

        if "cmd_compile" in config:
            # ── Compiled language: compile then run ────────────────────
            compile_cmd = [sub(c, file=filepath, output=output_path, dir=tmpdir) for c in config["cmd_compile"]]
            stdout, stderr, code = run_cmd(compile_cmd, cwd=tmpdir, timeout=60)
            if code != 0:
                return {"output": stdout, "error": stderr or f"Compilation failed (exit {code})"}

            run_cmd_tpl = config["cmd_run"]
            run_command = [sub(c, file=filepath, output=output_path, dir=tmpdir) for c in run_cmd_tpl]
            stdout, stderr, code = run_cmd(run_command, cwd=tmpdir)
            return {"output": stdout, "error": stderr}

        else:
            # ── Interpreted language: run directly ─────────────────────
            cmd = [sub(c, file=filepath, output=output_path, dir=tmpdir) for c in config["cmd"]]
            stdout, stderr, code = run_cmd(cmd, cwd=tmpdir)
            return {"output": stdout, "error": stderr}
