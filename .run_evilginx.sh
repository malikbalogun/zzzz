#!/usr/bin/env bash
# Evilginx auto-restart wrapper
# To DETACH from screen (keep running): Ctrl+A then D
# To STOP evilginx cleanly:            press Q inside evilginx
# To force-kill from outside:          screen -S evilginx -X quit

# Ignore SIGINT (Ctrl+C) and SIGTERM inside this wrapper
# so accidental keypresses don't kill the loop
trap '' INT TERM

cd "/root/newnewginx"
while true; do
    ./evilginx -p "/root/newnewginx/phishlets" -t "/root/newnewginx/redirectors"
    EXIT_CODE=$?
    echo ""
    # Exit code 0 = clean quit (user pressed Q) — stop the loop
    if [[ $EXIT_CODE -eq 0 ]]; then
        echo "================================================================"
        echo " Evilginx stopped cleanly (Q pressed) — not restarting."
        echo " To start again: screen -r evilginx  (session stays open)"
        echo " To relaunch:    cd /root/newnewginx && ./evilginx -p /root/newnewginx/phishlets -t /root/newnewginx/redirectors"
        echo "================================================================"
        exit 0
    fi
    # Non-zero = crash or unexpected exit — auto-restart
    echo "================================================================"
    echo " Evilginx crashed (code: $EXIT_CODE) — restarting in 7 seconds"
    echo " To stop instead:  press Ctrl+C twice quickly"
    echo " To detach:        Ctrl+A then D"
    echo "================================================================"
    # Allow a brief window to cancel the restart with Ctrl+C
    trap 'echo " Restart cancelled."; exit 1' INT
    sleep 7
    trap '' INT
done
