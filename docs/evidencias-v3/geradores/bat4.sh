cd "./novo"
cat ../lista.txt | xargs -P 4 -I{} sh -c 'b=$(basename {}); node {} > ../bat/$b.txt 2>&1; echo "saida $?" >> ../bat/$b.txt'
