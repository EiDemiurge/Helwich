```lesson Light
board first
look ribbon "I must fill this with Radiance before Dawn."
  ru "Я должен заполнить это Сиянием до Рассвета."
look dawn "Dawn comes after {dawn} turns. I keep count here."
  ru "Рассвет придёт через {dawn} ходов. Я веду счёт здесь."
look heart "Only the Heart of my Machine gives Radiance."
  ru "Сияние даёт лишь Сердце моей Машины."
look share:north > share:east > share:south > share:west "Each Ring holds a piece of it."
  ru "Каждое Кольцо держит его часть."
```
```lesson Colour
look golem "My Golem. She helps me work the Machine."
  ru "Мой Голем. Она помогает мне с Машиной."
look golem ring:east "I can only reach the Ring she stands on."
  ru "Мне подвластно лишь то Кольцо, где она стоит."
you cycle 3 "I Spill a lapis, and its colours run in here." "or drag it onto the Ring"
  ru "Я Разливаю лапис, и его цвета стекают сюда." "или перетащить его на Кольцо"
look cells:10,11 "Two of them have reached the Heart."
  ru "Два из них дошли до Сердца."
you move south "I send her on. One action a turn is free." "or drag her there"
  ru "Я посылаю её дальше. Одно действие за ход — даром." "или перетащить её"
you rotate cw "She Rotates the Ring. This one costs me a Flame." "or drag the Ring round"
  ru "Она Вращает Кольцо. Это уже стоит мне Огня." "или потянуть Кольцо по кругу"
expect seal=chain machine=0
look seal "Three in a row: a Chain. My first Seal."
  ru "Три подряд: Цепь. Моя первая Печать."
```
```lesson Cold
you pass "I Pass. The turn ends, and the Heart cools." "or pull the lapis down"
  ru "Я Пропускаю ход, и Сердце остывает." "или потянуть лапис вниз"
expect warmth=0
look warmth "At {freeze} I may Freeze it. Below {stop} it stops."
  ru "При {freeze} я могу Заморозить. Ниже {stop} Сердце встанет."
you move heart "To the Heart with her." "or drag her there"
  ru "Теперь пусть идёт к Сердцу." "или перетащить её"
you freeze sacrifice "I Freeze the Seal and Sacrifice what is in it."
  ru "Я Замораживаю Печать и приношу её в Жертву."
expect gain=60
look ribbon "{gain} Radiance. The night asks for {bar}."
  ru "Сияние: {gain}. Ночь требует {bar}."
```
```lesson Metal
board metal
look seal "The same Chain again: {light} Radiance."
  ru "Снова та же Цепь. Сияние: {light}."
you burn 3 "This time I Burn a lapis. Its metal stays." "or drop it on the Golem"
  ru "Теперь я Сжигаю лапис. Его металл останется." "или бросить его на Голема"
look cells:6,7,8 "A Chain hides a Vein: {fell} more metals fell in."
  ru "В Цепи скрыта Жила: упало ещё металлов: {fell}."
look deck "That lapis is gone for good."
  ru "Этот лапис потерян навсегда."
look seal "Now {light}. Does Lead love Purple? I can't tell yet."
  ru "Теперь {light}. Любит ли Свинец пурпурный? Пока не знаю."
auto move heart
you freeze sacrifice "The Freeze will show me."
  ru "Заморозка мне покажет."
expect gain=100 lead-red=high
look notes "It does. I keep Notes of that."
  ru "Любит. Я занесу это в Записи."
board six-1
look heart "Six of one colour make a Corona: {light}."
  ru "Шесть одного цвета — это Корона: {light}."
board six-2
look heart "Two colours, alternating, a Hexalpha: {light}."
  ru "Два цвета через один — это Гексальфа: {light}."
board six-3
look heart "Three colours, each facing itself, a Trivium: {light}."
  ru "Три цвета, каждый напротив себя, — Тривиум: {light}."
```
```lesson Heat
board match
show cycle 3 "Laid like this, the lapis only Spills."
  ru "Если положить так, лапис просто Разольётся."
you turn 0 "I turn it until it lies like the Ring." "the wheel, or its two arrows"
  ru "Я поворачиваю его, пока не ляжет как на Кольце." "колесом или стрелками"
you cycle 0 "Same shape, same colour: now it Dissolves."
  ru "Та же форма, тот же цвет: он Растворяет узор."
look machine "That gives my Machine {heat} Heat."
  ru "Это даёт моей Машине Жар: {heat}."
look offers "The fluid Boils. I look for a lapis that fits."
  ru "Жидкость Кипит. Я ищу лапис, который подойдёт."
you pick 3 "This one fits the east Ring."
  ru "Этот подходит к восточному Кольцу."
expect machine=5 warmth=5 turn=8
look machine "Heat is my Flames: it pays for her actions."
  ru "Жар — это мои Огни: ими оплачены её действия."
look machine warmth "The Heart sinks toward the Machine. Heat buys me turns."
  ru "Сердце остывает вслед за Машиной. Жар даёт мне ходы."
```
```lesson Glow
board hot
look seal warmth "The Heart is ready: {light} Radiance."
  ru "Сердце готово. Сияние: {light}."
look machine "But my Machine is still hot."
  ru "Но моя Машина ещё горяча."
you purge "While it is, a Purge stores Glow for me."
  ru "Пока это так, Очищение копит для меня Свечение."
expect glow=27
look seal glow "{glow} Glow. The Heart is worth {light} now."
  ru "Свечение {glow}. Теперь Сердце стоит {light}."
you pick 2 "{offers} lapides. Each Boil brings up fewer."
  ru "Лаписов: {offers}. С каждым Кипением их меньше."
auto move south
you purge "I Purge again."
  ru "Ещё одно Очищение."
expect glow=39
look seal glow "{glow} Glow, {light} Radiance."
  ru "Свечение {glow}, Сияние {light}."
you pick 2 "Only {offers} now."
  ru "Теперь лишь {offers}."
auto move east
mark
show purge "Once more? {odds}% that it is a Miss."
  ru "Ещё раз? Вероятность Промаха: {odds}%."
you purge "I try it all the same."
  ru "Я всё же попробую."
expect glow=27
look glow "A Miss. {lost} Glow boils away."
  ru "Промах. Выкипело Свечения: {lost}."
back
look seal glow "Had I stopped one earlier, with {glow} Glow..."
  ru "Остановись я раньше, Свечение было бы {glow}..."
you move heart "To the Heart, then."
  ru "Тогда к Сердцу."
you freeze sacrifice "I take what I have: {light} Radiance."
  ru "Беру то, что есть. Сияние: {light}."
expect gain=522 light=682
```
```lesson Daimon
look walker "My Freeze cost a Sleeper. A Daimon woke in its place."
  ru "Заморозка стоила мне Спящего. Проснулся Даймон."
look eye "This eye tells me whose Ring it is."
  ru "Этот глаз говорит мне, чьё это Кольцо."
look next "Next, it strips the metal from here."
  ru "Следующим ходом он сорвёт металл отсюда."
you move east "But not where my Golem stands."
  ru "Но не там, где стоит мой Голем."
you pass "I Pass. Let it come."
  ru "Я Пропускаю ход. Пусть приходит."
look pips dawn "{resets} Sleepers left to me, {left} turns until Dawn."
  ru "Мне осталось Спящих: {resets}. Ходов до Рассвета: {left}."
# when the Grimoire exists: look grimoire "All my Seals are in the Grimoire."
```
```set lexicon
Radiance Сияние
Glow Свечение
Heart Сердце
Ring Кольцо
Golem Голем
Machine Машина
lapis лапис
lapides лаписы
Seal Печать
Chain Цепь
Triad Триада
Opposite Оппозиция
Corona Корона
Hexalpha Гексальфа
Trivium Тривиум
Spill Разлив
Dissolve Растворение
Burn Сожжение
Pass Пропуск
Rotate Вращение
Purge Очищение
Boil Кипение
Miss Промах
Freeze Заморозка
Sacrifice Жертва
Heat Жар
Flame Огонь
Sleeper Спящий
Daimon Даймон
Dawn Рассвет
Notes Записи
Refraction Преломление
Kindle Розжиг
Vein Жила
Gleam Отблеск
```
```set events_ru
MOVED "Голем переходит: {zone}."
ROTATED "Поворачивается {zone}."
ROTATED.locked "{metal}: застревает в Сердце."
OPENED "Сердце открыто."
SPILLED "Разлив. Цвет: {colour}."
DISSOLVED "Растворение. Исчезло сот: {count}."
GOLD "Совпали и цвет, и металл: рождается Золото!"
BURNED "Лапис сожжён навсегда."
VEINED "Жила. Падает металл: {metals}."
HEAT.kindle "Розжиг. Жар: +{heat}."
GLOW "Свечение: +{amount}. Всего в Сердце: {glow}."
PASSED "Ход пропущен."
PURGED "Очищение: сгорает {seal}."
BOILED "Жидкость кипит. Всплыло лаписов: {count}."
MISSED "Промах! Выкипело Свечения: −{lost}."
REVEALED "{metal} и {colour}: {mood}."
DRIFTED.cold "Сердце остыло: его можно заморозить."
INSTILLED.stripped "Даймон срывает металл: {metal}."
INSTILLED.guarded "Голем защищает металл: {metal}."
FROZE "Заморозка: {seal}."
LIGHT "Сияние: +{gain}."
KEPT "Лапис уходит в колоду."
WOKE "Спящий разорван. Просыпается Даймон."
WALKERS_MOVED "Все переходят на следующее кольцо."
NIGHT_ENDED "Ночь окончена."
```
```set names_ru
zones "северное кольцо, восточное кольцо, южное кольцо, западное кольцо, сердце"
colours "пурпурный, голубой, жёлтый"
metals "свинец, железо, медь, золото"
moods "не ладят, терпят друг друга, любят друг друга"
seals "оппозиция, цепь, триада, корона, гексальфа, тривиум"
```
```board all
stone 1 opposite red lead
stone 2 chain blue lead
stone 3 triad green lead
stone 4 chain red lead
stone 5 opposite blue iron
stone 6 triad red iron
stone 7 opposite green copper
stone 8 chain green copper
table lead high mid low
table iron low mid high
table copper mid low high
table gold mid high mid
```
```board first
machine 3
warmth 6
stands east
front 4
draw 5 1 3 8 2
discard 6 7
north g. .. .. .. b. ..
east  g. b. .. .. .. ..
south .. .. b. g. .. r.
west  b. .. .. .. .. r.
```
```board metal from first
light 60
turn 4
machine 1
warmth 3
east  g. b. .. r. r. r.
south r. .. .. b. g. ..
rng 3
```
```board six-1
stands heart
light 160
turn 6
machine 1
known lead-red
warmth 0
front 4
draw 1 2 3
north .. .. .. b. .. ..
east  .. .. .. .. b. b.
south b. .. .. .. .. ..
west  .. b. b. .. .. ..
```
```board six-2 from six-1
north .. .. .. r. .. ..
east  .. .. .. .. r. b.
west  .. b. r. .. .. ..
```
```board six-3 from six-1
north .. .. .. r. .. ..
east  .. .. .. .. g. b.
south r. .. .. .. .. ..
west  .. g. b. .. .. ..
```
```board match
known lead-red
light 160
turn 7
machine 0
warmth 6
stands north
front 4
draw 5 1 3 8 2
discard 6 7
north r. r. r. .. b. ..
east  g. g. g. .. b. ..
south .. b. .. g. b. ..
west  r. .. .. r. .. g.
rng 13
```
```board hot
light 160
turn 13
machine 6
warmth 0
glow 18
boils 1
sinceFreeze 6
stands west
front 7
draw 5 1 3 8 2
discard 4 6
north .. b. .. bL b. ..
east  rL rI rC .L bI bL
south b. .. g. g. g. ..
west  .. bI b. r. r. r.
known lead-red lead-blue iron-blue
sleeper green north 0 1 cw
rng 17
```
