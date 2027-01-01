#!/bin/bash
# 올리기 직전에 실행: 버전 시각을 한꺼번에 바꿉니다.
cd "$(dirname "$0")" && V=$(TZ=Asia/Seoul date +%Y%m%d%H%M)
sed -i -E "s/^const VER = \"[0-9]*\"/const VER = \"$V\"/" main.js
sed -i -E "s/\?v=[0-9]+\"/?v=$V\"/g" index.html
echo $V > ver.txt; echo "버전 $V"
