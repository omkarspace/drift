
import os
import time
from evidently_job import run_once

interval = int(os.getenv('MONITOR_LOOP_SECS', '300'))

while True:
    try:
        run_once()
    except Exception as e:
        print('Monitor iteration failed:', e)
    time.sleep(interval)
