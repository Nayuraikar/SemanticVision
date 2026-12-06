"""Load gate: wait until 1-min load average < LIMIT; give up after TIMEOUT s and list the top CPU users. usage: loadgate.py [limit=1.5] [timeout=600] -> exit 0 ok, 3 not reached."""
import os, sys, time, subprocess
def wait(limit=1.5, timeout=600, poll=10, log=None, getload=lambda: os.getloadavg()[0], sleep=time.sleep, now=time.time):
    t0 = now()
    while True:
        l = getload()
        if l < limit: return True, l
        if now() - t0 >= timeout: return False, l
        sleep(poll)
def cpu_users(n=12):
    return subprocess.run(["ps", "-Ao", "pcpu,pid,comm", "-r"], capture_output=True, text=True).stdout.splitlines()[:n + 1]
if __name__ == "__main__":
    lim = float(sys.argv[1]) if len(sys.argv) > 1 else 1.5; to = float(sys.argv[2]) if len(sys.argv) > 2 else 600
    ok, l = wait(lim, to)
    if ok: print(f"load {l:.2f} < {lim}"); sys.exit(0)
    print(f"LOAD GATE FAILED: 1-min load {l:.2f} >= {lim} after {to:.0f}s. Top CPU users:"); print("\n".join(cpu_users())); sys.exit(3)
