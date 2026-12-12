#!/bin/sh
# parts/*.js 를 이어 붙여 lab.js 를 만들고 _labkit 으로 index.html 을 조립한다
cd "$(dirname "$0")" && cat parts/01_phys.js parts/02_common.js parts/02b_real.js parts/03_wave.js parts/04_ps_locate.js > lab.js && py -3.12 "D:\python_projects\_labkit\mklab.py" .
