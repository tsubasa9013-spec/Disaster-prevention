# 地震モデルの仕様と限界

## 1. 位置・距離

震源と評価地点の水平距離は球面上の大円距離（Haversine）で求めます。震源深さを加えた簡易震源距離は次のとおりです。

`R = sqrt(horizontalDistance^2 + depth^2)`

断層長さを考慮した距離は `X = max(3 km, R - L/2)` とします。

## 2. 最大地動速度（PGV）の推定

入力するマグニチュードは気象庁マグニチュード相当（Mjma）として扱います。

- `Mw = Mjma - 0.171`
- `L = 10^(0.5 * Mw - 1.85)`
- `log10(PGV600) = 0.58*Mw + 0.0038*D - 1.29 - log10(X + 0.0028*10^(0.5*Mw)) - 0.002*X`
- `PGV = 0.9 * PGV600 * ARV`

初期版では地盤増幅係数 `ARV = 1.0` とし、Vs30がおよそ600m/sの硬質な基準地盤を仮定します。地域ごとの地盤増幅データはまだ適用していません。

この距離減衰式はSi・翠川（1999）の研究および日本の地震動予測に使われる式を参考にしています。地震のタイプ、断層形状、震源特性によって実際の揺れは変わります。

## 3. 震度相当値

PGVからの目安として、次の経験式を使用します。

`I = 2.68 + 1.72 * log10(PGV)`

計算値を気象庁震度階級の計測震度境界に対応させて、0、1、2、3、4、5弱、5強、6弱、6強、7の10階級に分類します。

これは推定されたPGVから震度相当値を得る簡略手順であり、気象庁の公式計測震度計算ではありません。公式計測震度は、3成分の加速度時系列を周波数フィルター処理し、揺れの大きさ・周期・継続時間を反映して算出します。

## 4. 波の伝播表示

初期版では平均速度の固定値を仮定します。

- P波：6.0 km/s
- S波：3.5 km/s

震源深さを持つ球面波が地表と交差する位置を、地図上の円として表示します。

`surfaceRadius = sqrt((velocity * elapsedTime)^2 - depth^2)`

この表示は地球内部の速度構造を使った地震波線追跡ではありません。地殻・マントルの速度変化、屈折、反射、異常震域などは再現しません。

## 5. 時間変化と複数震源

PGVは最大値の推定なので、画面上で波が到達した瞬間に最大値へ切り替わらないよう、上昇・継続・減衰の滑らかな表示用エンベロープを重ねています。この時間変化は実波形の再現ではありません。

複数震源の現在PGVは二乗和平方根で合成します。位相・方向・波形を使った完全な波形合成ではないため、複数地震の厳密な重ね合わせを表しません。

## 6. 警戒パネル

警戒パネルは、現在表示している地図範囲にある推定震度相当値が、利用者が設定したしきい値を超えた場合に表示を変えます。気象庁の緊急地震速報や実際の警報を発表・再現するものではありません。

## 7. 参考資料

- 気象庁「地震動の震度の予想の手順」：https://www.jma.go.jp/jma/kishou/minkan/tebiki/jishin_tebiki.pdf
- 気象庁「計測震度の算出方法」：https://www.jma.go.jp/jma/kishou/know/jishin/kyoshin/kaisetsu/calc_sindo.html
- 気象庁「震度と加速度」：https://www.jma.go.jp/jma/kishou/know/jishin/kyoshin/kaisetsu/comp.html
- Si, H. & Midorikawa, S. (1999), “New Attenuation Relationships for Peak Ground Acceleration and Velocity Considering Effects of Fault Type and Site Condition”, Journal of Structural and Construction Engineering, 64(523), 63–70. https://doi.org/10.3130/aijs.64.63_2
- OpenQuakeによるSi & Midorikawa (1999) 実装例：https://docs.openquake.org/oq-engine/master/manual/_modules/openquake/hazardlib/gsim/si_midorikawa_1999.html
