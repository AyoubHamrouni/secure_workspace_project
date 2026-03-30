import subprocess
import os
import sys
import threading
import signal

def run_command(command, cwd, prefix):
    process = subprocess.Popen(
        command,
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        shell=True,
        text=True,
        bufsize=1,
        universal_newlines=True
    )
    
    for line in iter(process.stdout.readline, ''):
        print(f"[{prefix}] {line.strip()}")
    
    process.stdout.close()
    return process.wait()

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(root_dir, "backend")
    frontend_dir = os.path.join(root_dir, "frontend")
    
    # Path detection for Virtual Environment
    venv_python = os.path.join(root_dir, ".venv", "bin", "python")
    if not os.path.exists(venv_python):
        # Fallback for Windows or common venv names
        venv_python = os.path.join(root_dir, "venv", "bin", "python")
        if not os.path.exists(venv_python):
            venv_python = sys.executable # Use current python if no venv found

    # Command for backend
    backend_cmd = f"{venv_python} -m uvicorn app.main:app --reload --port 8000"
    
    # Command for frontend
    frontend_cmd = "npm run dev"

    print("🚀 Initializing SecureWS Node Terminal...")
    print(f"📡 Backend starting on http://localhost:8000")
    print(f"🖥️  Frontend starting...")

    threads = []
    
    # Thread for backend
    t1 = threading.Thread(target=run_command, args=(backend_cmd, backend_dir, "BACKEND"))
    t1.daemon = True
    threads.append(t1)
    
    # Thread for frontend
    t2 = threading.Thread(target=run_command, args=(frontend_cmd, frontend_dir, "FRONTEND"))
    t2.daemon = True
    threads.append(t2)

    for t in threads:
        t.start()

    try:
        while True:
            t1.join(0.1)
            t2.join(0.1)
            if not t1.is_alive() or not t2.is_alive():
                break
    except KeyboardInterrupt:
        print("\n\n🛑 Terminating Node services...")
        sys.exit(0)

if __name__ == "__main__":
    main()
