// The words. LIST[theme][level] has one "word|reading|English|note" per line; the note is optional, and a word
// written in kana leaves the reading empty. tests/hanko.test.js checks every word against JMdict.
// Levels, easiest first: 1 anime words and loanwords, 2 N5, 3 N4, 4 N3, 5 N2, 6 N1, 7 obscure. Which decks get which: questions.js.
// The JLPT publishes no lists. Most of these follow Jonathan Waller's (docs/DESIGN.md, Credits), and the rest were placed by hand.
export const LIST = {
  food: {
    1: `
ラーメン||ramen
アイスクリーム||ice cream
チーズ||cheese
ビール||beer
ハンバーガー||hamburger
チョコレート||chocolate
オレンジジュース||orange juice
サンドイッチ||sandwich
ケーキ||cake
コーヒー||coffee
パン||bread
バナナ||banana
ピザ||pizza
カレー||curry
すし||sushi
サラダ||salad
スープ||soup
プリン||custard pudding
メロン||melon
おにぎり||rice ball
とうふ||tofu
わさび||wasabi
てんぷら||tempura
べんとう||boxed lunch
まっちゃ||powdered green tea
うどん||thick noodles
たこやき||octopus balls
ギョーザ||dumplings
たまご||egg
みず||water
おちゃ||tea
えだまめ||green soybeans
もち||rice cake
てりやき||grilled in sweet soy sauce
みそ||soybean paste
さけ||alcohol`,
    2: `
水|みず|water
お茶|おちゃ|tea
肉|にく|meat
魚|さかな|fish
卵|たまご|egg
牛乳|ぎゅうにゅう|milk
野菜|やさい|vegetable
果物|くだもの|fruit
朝ご飯|あさごはん|breakfast
お酒|おさけ|alcohol
ご飯|ごはん|cooked rice, a meal
昼ご飯|ひるごはん|lunch
料理|りょうり|cooking, cuisine
お菓子|おかし|sweets
お弁当|おべんとう|boxed lunch
鶏肉|とりにく|chicken (meat)
砂糖|さとう|sugar
塩|しお|salt
辛い|からい|spicy
甘い|あまい|sweet
飲み物|のみもの|a drink
食べ物|たべもの|food
冷たい|つめたい|cold (to the touch)
牛肉|ぎゅうにく|beef
豚肉|ぶたにく|pork
夕飯|ゆうはん|dinner
吸う|すう|to breathe in, to smoke`,
    3: `
味|あじ|flavour
米|こめ|uncooked rice
食料品|しょくりょうひん|groceries
夕食|ゆうしょく|dinner
苦い|にがい|bitter
焼く|やく|to grill
小麦粉|こむぎこ|wheat flour
玉ねぎ|たまねぎ|onion
沸かす|わかす|to bring to a boil
味噌|みそ|fermented soybean paste
噛む|かむ|to chew
漬ける|つける|to pickle, to soak
召し上がる|めしあがる|to eat (polite)
喉|のど|throat`,
    4: `
豆|まめ|beans
油|あぶら|oil
昼食|ちゅうしょく|lunch
弁当|べんとう|boxed lunch
皿|さら|plate
酔う|よう|to get drunk
注文|ちゅうもん|order (at a restaurant)
材料|ざいりょう|ingredients
栄養|えいよう|nutrition
濃い|こい|strong (taste)
食欲|しょくよく|appetite
腐る|くさる|to rot
鍋|なべ|cooking pot
穀物|こくもつ|grain
食卓|しょくたく|dining table
収穫|しゅうかく|harvest
凍る|こおる|to freeze
注ぐ|つぐ|to pour
氷|こおり|ice
酒|さけ|alcohol
芽|め|sprout
稲|いね|rice plant
小麦|こむぎ|wheat
粉|こな|powder, flour
煙|けむり|smoke
香り|かおり|aroma
臭い|くさい|smelly
新鮮|しんせん|fresh
食品|しょくひん|food product
田|た|rice field
畑|はたけ|field
天然|てんねん|natural, wild
吐く|はく|to throw up, to breathe out
食う|くう|to eat (rough)
梅|うめ|plum
餌|えさ|feed
泡|あわ|bubble
腹|はら|abdomen
霜|しも|frost`,
    5: `
食器|しょっき|tableware
茶碗|ちゃわん|rice bowl
混ぜる|まぜる|to mix
炊飯器|すいはんき|rice cooker
献立|こんだて|menu plan
酢|す|vinegar
煮る|にる|to simmer
揚げる|あげる|to deep-fry
蒸す|むす|to steam
刻む|きざむ|to chop finely
焦げる|こげる|to get burnt
麺|めん|noodles
醤油|しょうゆ|soy sauce
納豆|なっとう|fermented soybeans
包丁|ほうちょう|kitchen knife
餅|もち|rice cake
梅干し|うめぼし|pickled plum
飢える|うえる|to starve
果実|かじつ|fruit
味わう|あじわう|to taste
溶ける|とける|to melt
溶かす|とかす|to melt something
冷める|さめる|to get cold
冷やす|ひやす|to cool
絞る|しぼる|to squeeze
湯気|ゆげ|steam
蒸気|じょうき|vapour
乾杯|かんぱい|a toast, cheers
冷凍|れいとう|freezing
缶詰|かんづめ|canned food
飢饉|ききん|famine
殻|から|shell
粒|つぶ|grain
炊く|たく|to cook (rice)
煙い|けむい|smoky
御馳走|ごちそう|feast
塩辛い|しおからい|salty
煮える|にえる|to be cooked, to boil
焦がす|こがす|to scorch
剥く|むく|to peel
削る|けずる|to shave, to whittle
潰す|つぶす|to crush
混ざる|まざる|to be mixed
焚く|たく|to burn (firewood)
貝|かい|shellfish
椀|わん|Japanese soup bowl
釜|かま|iron cooking pot
匙|さじ|spoon
膨らむ|ふくらむ|to expand
蓄える|たくわえる|to store up
貯蔵|ちょぞう|storage
湿る|しめる|to be wet
香水|こうすい|perfume
渇く|かわく|to be thirsty
漁業|ぎょぎょう|fishing industry
漁師|りょうし|fisherman
鉢|はち|bowl, plant pot`,
    6: `
定食|ていしょく|set meal
空腹|くうふく|hunger
賞味期限|しょうみきげん|best-before date
酸っぱい|すっぱい|sour
漬物|つけもの|pickles
茹でる|ゆでる|to boil (food)
炒める|いためる|to stir-fry
海苔|のり|edible seaweed
香辛料|こうしんりょう|spices
渋い|しぶい|astringent
主食|しゅしょく|staple food
酪農|らくのう|dairy
栽培|さいばい|cultivation
乳|ちち|milk (from an animal)
茎|くき|stalk
粉末|ふんまつ|fine powder
熱湯|ねっとう|boiling water
沸騰|ふっとう|boiling
田園|でんえん|countryside
水田|すいでん|rice paddy
味覚|みかく|taste
添える|そえる|to garnish, to attach
浸す|ひたす|to soak
剥ぐ|はぐ|to tear off
絡む|からむ|to get tangled
飽和|ほうわ|saturation
苗|なえ|seedling
膳|ぜん|small dining tray
炭素|たんそ|carbon
酸|さん|acid
膨れる|ふくれる|to swell up
茶の間|ちゃのま|living room
肥料|ひりょう|manure
農耕|のうこう|farming
蜜|みつ|nectar
品種|ひんしゅ|variety, breed
産物|さんぶつ|product
特産|とくさん|local specialty
漁船|ぎょせん|fishing boat
配給|はいきゅう|rationing
品質|ひんしつ|quality`,
    7: `
秋刀魚|さんま|Pacific saury|autumn + sword + fish
河豚|ふぐ|pufferfish|river + pig
海胆|うに|sea urchin|sea + gall bladder
雲呑|わんたん|wonton|swallowing clouds
心太|ところてん|seaweed jelly noodles|heart + fat
蒟蒻|こんにゃく|konjac
玉蜀黍|とうもろこし|corn
南瓜|かぼちゃ|pumpkin|southern melon
饂飩|うどん|udon noodles
牡蠣|かき|oyster
海鼠|なまこ|sea cucumber|sea + mouse
無花果|いちじく|fig|fruit without a flower
柘榴|ざくろ|pomegranate
山葵|わさび|wasabi
牛蒡|ごぼう|burdock root
筍|たけのこ|bamboo shoot
椎茸|しいたけ|shiitake mushroom
胡瓜|きゅうり|cucumber
胡桃|くるみ|walnut
生姜|しょうが|ginger
大蒜|にんにく|garlic
山椒|さんしょう|Japanese pepper
鰻|うなぎ|eel
鮪|まぐろ|tuna
鰹|かつお|bonito
烏賊|いか|squid|crow + thief
章魚|たこ|octopus
海老|えび|shrimp|sea + old person
蛤|はまぐり|clam
善哉|ぜんざい|sweet red bean soup
啜る|すする|to slurp
炙る|あぶる|to sear over a flame
頬張る|ほおばる|to stuff your cheeks
蜜柑|みかん|mandarin orange
葡萄|ぶどう|grapes`,
  },
  thing: {
    1: `
テレビ||television
カメラ||camera
パソコン||computer
ゲーム||game
ドア||door
ギター||guitar
ネクタイ||necktie
スマホ||smartphone
エアコン||air conditioner
ペン||pen
テーブル||table
ベッド||bed
ナイフ||knife
ボール||ball
ピアノ||piano
カード||card
シャツ||shirt
バッグ||bag
ロボット||robot
アニメ||anime
まんが||comics
かたな||sword
きもの||kimono
おりがみ||paper folding
しゅりけん||throwing star
ぬいぐるみ||stuffed toy
ふとん||Japanese bedding
おかね||money
くるま||car
ほん||book
マスク||mask
はし||chopsticks
ノート||notebook
ラジオ||radio
かがみ||mirror`,
    2: `
本|ほん|book
車|くるま|car
傘|かさ|umbrella
時計|とけい|clock
電話|でんわ|telephone
靴|くつ|shoes
机|つくえ|desk
鉛筆|えんぴつ|pencil
新聞|しんぶん|newspaper
自転車|じてんしゃ|bicycle
帽子|ぼうし|hat
手紙|てがみ|letter
服|ふく|clothes
切手|きって|postage stamp
お金|おかね|money
紙|かみ|paper
荷物|にもつ|luggage
財布|さいふ|wallet
切符|きっぷ|ticket
鍵|かぎ|key
封筒|ふうとう|envelope
窓|まど|window
箱|はこ|box
絵|え|picture
写真|しゃしん|photograph
辞書|じしょ|dictionary
雑誌|ざっし|magazine
眼鏡|めがね|eyeglasses
冷蔵庫|れいぞうこ|refrigerator
花瓶|かびん|vase
靴下|くつした|socks
上着|うわぎ|jacket
葉書|はがき|postcard
地図|ちず|map
戸|と|sliding door
門|もん|gate
掃除|そうじ|cleaning
電車|でんしゃ|electric train
飛行機|ひこうき|aeroplane`,
    3: `
鏡|かがみ|mirror
指輪|ゆびわ|ring
人形|にんぎょう|doll
手袋|てぶくろ|gloves
道具|どうぐ|tool
壁|かべ|wall
糸|いと|thread
石鹸|せっけん|soap
贈り物|おくりもの|gift
着物|きもの|kimono
化粧品|けしょうひん|cosmetics
布団|ふとん|futon
棚|たな|shelf
引き出し|ひきだし|drawer
押し入れ|おしいれ|closet
下着|したぎ|underwear
絹|きぬ|silk
辞典|じてん|dictionary
日記|にっき|diary
冷房|れいぼう|air conditioning
暖房|だんぼう|heating
畳|たたみ|straw floor mat
消しゴム|けしゴム|eraser
汽車|きしゃ|steam train`,
    4: `
椅子|いす|chair
機械|きかい|machine
床|ゆか|floor
袋|ふくろ|bag
針|はり|needle
毛布|もうふ|blanket
書類|しょるい|documents
宝石|ほうせき|jewel
武器|ぶき|weapon
鎖|くさり|chain
縄|なわ|rope
帯|おび|kimono sash
布|ぬの|cloth
綿|わた|cotton
紐|ひも|string
笛|ふえ|flute
筆|ふで|writing brush
広告|こうこく|advertisement
券|けん|ticket
旗|はた|flag
宝|たから|treasure
金庫|きんこ|safe
硬貨|こうか|coin
財産|ざいさん|property
刀|かたな|sword
銃|じゅう|gun
石油|せきゆ|oil
石炭|せきたん|coal
鉄|てつ|iron
金属|きんぞく|metal
袖|そで|sleeve
生地|きじ|fabric, dough
化粧|けしょう|make-up
装置|そうち|device
設備|せつび|facilities, equipment
瓶|びん|bottle
缶|かん|can
籠|かご|basket
屋根|やね|roof
小包|こづつみ|parcel
鋏|はさみ|scissors
船|ふね|ship
列車|れっしゃ|long-distance train
模様|もよう|pattern
皮|かわ|skin, peel
革|かわ|leather
棒|ぼう|pole`,
    5: `
楽器|がっき|musical instrument
電池|でんち|battery
掃除機|そうじき|vacuum cleaner
蛇口|じゃぐち|tap
看板|かんばん|signboard
剣|けん|sword
扇風機|せんぷうき|electric fan
洗濯機|せんたくき|washing machine
枕|まくら|pillow
鐘|かね|large bell
太鼓|たいこ|drum
名刺|めいし|business card
彫刻|ちょうこく|sculpture
鈴|すず|small bell
琴|こと|Japanese harp
瓦|かわら|roof tile
煉瓦|れんが|brick
便箋|びんせん|letter paper
書籍|しょせき|books, publications
手帳|てちょう|pocket notebook
原稿|げんこう|manuscript
紙幣|しへい|paper money
釘|くぎ|nail
顕微鏡|けんびきょう|microscope
望遠鏡|ぼうえんきょう|telescope
磁石|じしゃく|magnet
電球|でんきゅう|light bulb
蛍光灯|けいこうとう|fluorescent light
灯油|とうゆ|kerosene
銅|どう|copper
鉱物|こうぶつ|mineral
浴衣|ゆかた|summer kimono
風船|ふうせん|balloon
歯車|はぐるま|gear
車輪|しゃりん|wheel
器具|きぐ|tool, utensil
乾電池|かんでんち|dry cell
録音|ろくおん|recording
貨物|かもつ|cargo
栓|せん|plug, cork
蓋|ふた|cover
容器|ようき|container
襖|ふすま|sliding screen
障子|しょうじ|paper sliding door
定規|じょうぎ|ruler
物差し|ものさし|measuring stick
将棋|しょうぎ|Japanese chess
碁|ご|Go (board game)
雑巾|ぞうきん|cleaning rag
縞|しま|stripe
墨|すみ|ink
毛皮|けがわ|fur
毛糸|けいと|knitting wool
破片|はへん|fragment
液体|えきたい|liquid
気体|きたい|vapour`,
    6: `
印鑑|いんかん|personal seal
懐中電灯|かいちゅうでんとう|flashlight
拳銃|けんじゅう|handgun
盾|たて|shield
網|あみ|net
杖|つえ|walking stick
履歴書|りれきしょ|resume
爆弾|ばくだん|bomb
矢|や|arrow
首飾り|くびかざり|necklace
筒|つつ|tube
百科事典|ひゃっかじてん|encyclopedia
名簿|めいぼ|register of names
仏像|ぶつぞう|Buddha statue
模型|もけい|scale model
貨幣|かへい|currency
小銭|こぜに|coins
遺跡|いせき|ruins
弓|ゆみ|bow
刃|は|blade
燃料|ねんりょう|fuel
鉛|なまり|lead
繊維|せんい|fibre
織物|おりもの|woven fabric
衣装|いしょう|costume
制服|せいふく|uniform
襟|えり|collar
裾|すそ|hem
荷造り|にづくり|packing
戦闘|せんとう|combat
軍艦|ぐんかん|warship
軍服|ぐんぷく|military uniform
軌道|きどう|orbit
軸|じく|axis
扉|とびら|door
柱|はしら|pillar
目盛|めもり|markings on a scale
碁盤|ごばん|Go board
小切手|こぎって|cheque
証拠|しょうこ|evidence
塵取り|ちりとり|dustpan
花粉|かふん|pollen
結晶|けっしょう|crystal
固体|こたい|solid
真珠|しんじゅ|pearl`,
    7: `
蝋燭|ろうそく|candle
煙管|きせる|long smoking pipe|smoke + tube
剃刀|かみそり|razor
箪笥|たんす|chest of drawers
提灯|ちょうちん|paper lantern
独楽|こま|spinning top|alone + enjoyment
案山子|かかし|scarecrow
絨毯|じゅうたん|carpet
算盤|そろばん|abacus|calculation + board
梯子|はしご|ladder
松明|たいまつ|flaming torch|pine + bright
鎧|よろい|suit of armour
卒塔婆|そとば|wooden grave marker
束子|たわし|scrubbing brush
簪|かんざし|ornamental hairpin
櫛|くし|comb
箒|ほうき|broom
暖簾|のれん|shop doorway curtain
団扇|うちわ|round hand fan
賽子|さいころ|dice
玩具|おもちゃ|toy
硯|すずり|inkstone
鍬|くわ|hoe
鉈|なた|hatchet
褌|ふんどし|loincloth
草履|ぞうり|traditional sandals
足袋|たび|split-toe socks|foot + bag
風呂敷|ふろしき|wrapping cloth|bath + spread
煙草|たばこ|tobacco|smoke + grass
手裏剣|しゅりけん|throwing star
三味線|しゃみせん|three-stringed lute
数珠|じゅず|prayer beads`,
  },
  place: {
    1: `
ホテル||hotel
レストラン||restaurant
トイレ||toilet
コンビニ||convenience store
スーパー||supermarket
デパート||department store
アパート||apartment
アメリカ||America
カナダ||Canada
プール||swimming pool
カフェ||café
フランス||France
ドイツ||Germany
イギリス||United Kingdom
ジム||gym
タイ||Thailand
インド||India
オフィス||office
スタジオ||studio
がっこう||school
じんじゃ||shrine
おんせん||hot spring
にほん||Japan
うみ||sea
やま||mountain
せかい||world
いえ||house
どうじょう||martial arts hall
しろ||castle
えき||train station
いざかや||Japanese pub
まち||town
そら||sky
じごく||hell`,
    2: `
学校|がっこう|school
駅|えき|station
病院|びょういん|hospital
銀行|ぎんこう|bank
図書館|としょかん|library
公園|こうえん|park
部屋|へや|room
台所|だいどころ|kitchen
店|みせ|shop
国|くに|country
郵便局|ゆうびんきょく|post office
家|いえ|house
大学|だいがく|university
教室|きょうしつ|classroom
会社|かいしゃ|company
道|みち|road
町|まち|town
庭|にわ|garden
映画館|えいがかん|movie theater
大使館|たいしかん|embassy
外国|がいこく|foreign country
交差点|こうさてん|intersection
出口|でぐち|exit
入口|いりぐち|entrance
橋|はし|bridge
喫茶店|きっさてん|coffee shop
地下鉄|ちかてつ|subway
玄関|げんかん|front hall of a home
廊下|ろうか|hallway
階段|かいだん|stairs
食堂|しょくどう|cafeteria
村|むら|village
交番|こうばん|police box
八百屋|やおや|vegetable shop`,
    3: `
空港|くうこう|airport
神社|じんじゃ|shrine
工場|こうじょう|factory
美術館|びじゅつかん|art museum
港|みなと|harbour
教会|きょうかい|church
田舎|いなか|countryside
屋上|おくじょう|rooftop
市役所|しやくしょ|city hall
会議室|かいぎしつ|meeting room
寺|てら|temple
動物園|どうぶつえん|zoo
警察署|けいさつしょ|police station
駐車場|ちゅうしゃじょう|parking lot
受付|うけつけ|reception desk
海岸|かいがん|coast
郊外|こうがい|suburbs
乗り場|のりば|boarding area
売り場|うりば|sales floor
世界|せかい|world
下宿|げしゅく|boarding house
坂|さか|slope
会場|かいじょう|venue
小学校|しょうがっこう|elementary school
研究室|けんきゅうしつ|laboratory
事務所|じむしょ|office
隅|すみ|corner
旅館|りょかん|Japanese inn`,
    4: `
城|しろ|castle
墓|はか|grave
砂漠|さばく|desert
首都|しゅと|capital city
塔|とう|tower
宇宙|うちゅう|outer space
停留所|ていりゅうじょ|bus stop
道路|どうろ|road
歩道|ほどう|sidewalk
博物館|はくぶつかん|museum
劇場|げきじょう|theatre
都市|とし|city
住宅|じゅうたく|housing
小屋|こや|hut
岸|きし|shore
大陸|たいりく|continent
丘|おか|hill
谷|たに|valley
頂上|ちょうじょう|summit
泉|いずみ|spring
湾|わん|bay
国境|こっきょう|national border
故郷|こきょう|home town
現場|げんば|scene, work site
議会|ぎかい|assembly, parliament
国会|こっかい|the Diet
書斎|しょさい|study
居間|いま|living room
支店|してん|branch store
舞台|ぶたい|stage
芝生|しばふ|lawn
宿|やど|inn`,
    5: `
改札|かいさつ|ticket gate
消防署|しょうぼうしょ|fire station
遊園地|ゆうえんち|amusement park
牧場|ぼくじょう|ranch
温泉|おんせん|hot spring
倉庫|そうこ|warehouse
踏切|ふみきり|railway crossing
灯台|とうだい|lighthouse
峠|とうげ|mountain pass
滝|たき|waterfall
井戸|いど|water well
戦場|せんじょう|battlefield
居酒屋|いざかや|Japanese pub
迷路|めいろ|maze
落とし穴|おとしあな|pitfall trap
線路|せんろ|railway tracks
床屋|とこや|barber
薬局|やっきょく|pharmacy
広場|ひろば|plaza
寺院|じいん|temple
農村|のうそん|farming village
街角|まちかど|street corner
団地|だんち|apartment complex
寮|りょう|dormitory
別荘|べっそう|holiday villa
車庫|しゃこ|garage
工事|こうじ|construction work
牧畜|ぼくちく|raising livestock
岬|みさき|cape
半島|はんとう|peninsula
列島|れっとう|island chain
平野|へいや|plain
盆地|ぼんち|basin between mountains
麓|ふもと|foot of a mountain
森林|しんりん|forest
海洋|かいよう|ocean
運河|うんが|canal
赤道|せきどう|equator
北極|ほっきょく|North Pole
南極|なんきょく|south pole
境界|きょうかい|boundary
県庁|けんちょう|prefectural office
役所|やくしょ|government office
幼稚園|ようちえん|kindergarten
大学院|だいがくいん|graduate school
校庭|こうてい|schoolyard
校舎|こうしゃ|school building
客間|きゃくま|guest room
座敷|ざしき|tatami room
窓口|まどぐち|ticket window
待合室|まちあいしつ|waiting room
炭鉱|たんこう|coal mine
酒場|さかば|bar
書店|しょてん|bookshop
本部|ほんぶ|headquarters
基地|きち|base
客席|きゃくせき|audience seats
裏口|うらぐち|back door
名所|めいしょ|famous place
産地|さんち|producing area
地帯|ちたい|zone
区域|くいき|district, zone`,
    6: `
裁判所|さいばんしょ|courthouse
洞窟|どうくつ|cave
刑務所|けいむしょ|prison
墓地|ぼち|cemetery
崖|がけ|cliff
沼|ぬま|swamp
屋敷|やしき|mansion
地獄|じごく|hell
天国|てんごく|heaven
廃墟|はいきょ|ruins
銭湯|せんとう|public bathhouse
宮殿|きゅうでん|palace
皇居|こうきょ|Imperial Palace
漁村|ぎょそん|fishing village
邸宅|ていたく|mansion
蔵|くら|storehouse
農場|のうじょう|farm
浜辺|はまべ|beach
沿岸|えんがん|coast
山脈|さんみゃく|mountain range
斜面|しゃめん|slope
海峡|かいきょう|strait
堤防|ていぼう|embankment
領土|りょうど|territory
領域|りょういき|domain, area
領海|りょうかい|territorial waters
現地|げんち|on site, local area
議事堂|ぎじどう|parliament building
浴室|よくしつ|bathroom
出入り口|でいりぐち|exit and entrance
鉱山|こうざん|mine
花壇|かだん|flower bed
施設|しせつ|facility
近郊|きんこう|suburbs
植民地|しょくみんち|colony
桟橋|さんきょう|pier`,
    7: `
埃及|エジプト|Egypt
土耳古|トルコ|Turkey
西班牙|スペイン|Spain
伊太利亜|イタリア|Italy
葡萄牙|ポルトガル|Portugal|starts with the kanji for grape
希臘|ギリシャ|Greece
瑞典|スウェーデン|Sweden
黄泉|よみ|land of the dead|yellow + spring
祠|ほこら|tiny roadside shrine
囲炉裏|いろり|sunken hearth
厠|かわや|toilet (old word)
伏魔殿|ふくまでん|den of demons|palace of hidden demons
桃源郷|とうげんきょう|hidden paradise|from a tale about a peach blossom spring
奈落|ならく|hell, abyss
仏蘭西|フランス|France
独逸|ドイツ|Germany
露西亜|ロシア|Russia
印度|インド|India
濠太剌利|オーストラリア|Australia
墨西哥|メキシコ|Mexico
和蘭|オランダ|the Netherlands
越南|ベトナム|Vietnam
紐育|ニューヨーク|New York
倫敦|ロンドン|London
巴里|パリ|Paris
牛津|オックスフォード|Oxford|cow + harbour, so an ox ford
龍宮城|りゅうぐうじょう|dragon palace under the sea
鳥居|とりい|shrine gate|bird + perch
閨|ねや|bedchamber
砦|とりで|fort
袋小路|ふくろこうじ|dead end|bag + alley`,
  },
  life: {
    1: `
ライオン||lion
ペンギン||penguin
パンダ||panda
トマト||tomato
ゴリラ||gorilla
ねこ||cat
いぬ||dog
さくら||cherry blossom
つなみ||tsunami
コアラ||koala
うさぎ||rabbit
くま||bear
さる||monkey
ぞう||elephant
きつね||fox
イルカ||dolphin
ひまわり||sunflower
ハムスター||hamster
とら||tiger
ドラゴン||dragon
つき||moon
ほし||star
ゆき||snow
たいよう||sun
ほのお||flame
かぜ||wind
はな||flower
おおかみ||wolf
たこ||octopus
へび||snake
からす||crow
たぬき||raccoon dog
かみなり||thunder
あめ||rain
さかな||fish
とり||bird
かえる||frog`,
    2: `
山|やま|mountain
川|かわ|river
海|うみ|sea
花|はな|flower
鳥|とり|bird
雨|あめ|rain
雪|ゆき|snow
木|き|tree
空|そら|sky
天気|てんき|weather
犬|いぬ|dog
猫|ねこ|cat
春|はる|spring
夏|なつ|summer
秋|あき|autumn
冬|ふゆ|winter
風|かぜ|wind
池|いけ|pond
夕方|ゆうがた|early evening
暖かい|あたたかい|warm
涼しい|すずしい|pleasantly cool
動物|どうぶつ|animal
暑い|あつい|hot (weather)
寒い|さむい|cold (weather)
晴れる|はれる|to clear up
曇る|くもる|to cloud over
降る|ふる|to fall (rain, snow)
吹く|ふく|to blow
咲く|さく|to bloom
飛ぶ|とぶ|to fly
鳴く|なく|to chirp, to meow`,
    3: `
森|もり|forest
島|しま|island
星|ほし|star
虫|むし|insect
葉|は|leaf
石|いし|stone
台風|たいふう|typhoon
地震|じしん|earthquake
季節|きせつ|season
湖|みずうみ|lake
雲|くも|cloud
豚|ぶた|pig
羊|ひつじ|sheep
熊|くま|bear
草|くさ|grass
枝|えだ|branch
砂|すな|sand
月|つき|the moon
光|ひかり|light
小鳥|ことり|small bird
毛|け|hair, fur
空気|くうき|air
火|ひ|fire
血|ち|blood`,
    4: `
馬|うま|horse
牛|うし|cow
猿|さる|monkey
象|ぞう|elephant
根|ね|root
岩|いわ|boulder
波|なみ|wave
太陽|たいよう|the sun
影|かげ|shadow
種|たね|seed
嵐|あらし|storm
雷|かみなり|thunder
梅雨|つゆ|rainy season
霧|きり|fog
虎|とら|tiger
松|まつ|pine tree
夜明け|よあけ|dawn
兎|うさぎ|rabbit
鼠|ねずみ|mouse
植物|しょくぶつ|plant
翼|つばさ|wings
巣|す|nest
桜|さくら|cherry blossom
実|み|fruit
火災|かさい|a fire
日光|にっこう|sunlight
衛星|えいせい|satellite
地球|ちきゅう|the earth
酸素|さんそ|oxygen
炎|ほのお|flame
灰|はい|ash
土|つち|soil
泥|どろ|mud
気温|きおん|air temperature
気候|きこう|climate
積もる|つもる|to pile up
育つ|そだつ|to grow up
飼う|かう|to keep a pet
吠える|ほえる|to bark
絶滅|ぜつめつ|extinction
呼吸|こきゅう|breathing
骨|ほね|bone
筋肉|きんにく|muscle
肌|はだ|skin (of a person)
心臓|しんぞう|heart
胃|い|stomach
神経|しんけい|nerve
舌|した|tongue
頬|ほお|cheek
額|ひたい|forehead
膝|ひざ|knee
腰|こし|lower back
輝く|かがやく|to shine
沈む|しずむ|to sink
満ちる|みちる|to be full
自然|しぜん|nature
環境|かんきょう|environment
汚染|おせん|contamination`,
    5: `
蛇|へび|snake
火山|かざん|volcano
狼|おおかみ|wolf
虹|にじ|rainbow
恐竜|きょうりゅう|dinosaur
亀|かめ|turtle
烏|からす|crow
鶴|つる|crane (bird)
鯨|くじら|whale
鹿|しか|deer
狐|きつね|fox
蜂|はち|bee
蜘蛛|くも|spider
蛙|かえる|frog
吹雪|ふぶき|blizzard
竹|たけ|bamboo
蚊|か|mosquito
羽根|はね|feather
爪|つめ|nail, claw
群れ|むれ|group
杉|すぎ|Japanese cedar
紅葉|もみじ|autumn leaves
並木|なみき|row of trees
夕立|ゆうだち|evening shower
噴火|ふんか|volcanic eruption
夕日|ゆうひ|setting sun
日の出|ひので|sunrise
日の入り|ひのいり|sunset
三日月|みかづき|crescent moon
水素|すいそ|hydrogen
地質|ちしつ|geology
溶岩|ようがん|lava
湿度|しつど|humidity level
湿気|しっき|dampness
四季|しき|four seasons
蒸し暑い|むしあつい|humid
枯れる|かれる|to wither
散る|ちる|to scatter (petals)
茂る|しげる|to grow thick
生える|はえる|to grow, to sprout
実る|みのる|to bear fruit
這う|はう|to crawl
血液|けつえき|blood
皮膚|ひふ|skin
瞳|ひとみ|pupil of the eye
唇|くちびる|lips
肘|ひじ|elbow
親指|おやゆび|thumb
寿命|じゅみょう|life span
日陰|ひかげ|shade
乾燥|かんそう|dry
水滴|すいてき|drop of water
公害|こうがい|pollution damage`,
    6: `
昆虫|こんちゅう|insects (formal)
鷹|たか|hawk
鮫|さめ|shark
蝶|ちょう|butterfly
竜巻|たつまき|tornado
洪水|こうずい|flood
雪崩|なだれ|avalanche
彗星|すいせい|comet
夕焼け|ゆうやけ|sunset glow
獣|けだもの|beast
家畜|かちく|domestic animals
細菌|さいきん|bacteria
細胞|さいぼう|cell
尻尾|しっぽ|tail
樹木|じゅもく|trees
花びら|はなびら|petal
落ち葉|おちば|fallen leaves
蕾|つぼみ|flower bud
露|つゆ|dew
稲光|いなびかり|flash of lightning
津波|つなみ|tsunami
潮|うしお|tide
災害|さいがい|calamity
満月|まんげつ|full moon
星座|せいざ|constellation
惑星|わくせい|planet
火花|ひばな|spark
砂利|じゃり|gravel
地形|じぎょう|terrain
化石|かせき|fossil
生やす|はやす|to grow (a beard)
繁殖|はんしょく|breeding
進化|しんか|evolution
退化|たいか|degeneration
本能|ほんのう|instinct
冬眠|とうみん|hibernation
脈|みゃく|pulse
血管|けっかん|blood vessel
内臓|ないぞう|internal organs
肺|はい|lung
腸|ちょう|guts
脳|のう|brain
眉|まゆ|eyebrow
顎|あご|chin
老衰|ろうすい|old age decline
沈殿|ちんでん|sediment settling
渦|うず|whirlpool
雫|しずく|droplet
降水|こうすい|precipitation
風土|ふうど|local climate`,
    7: `
海月|くらげ|jellyfish|sea + moon
蝸牛|かたつむり|snail
土竜|もぐら|mole|earth + dragon
蝙蝠|こうもり|bat
蜻蛉|とんぼ|dragonfly
蟷螂|かまきり|praying mantis
百足|むかで|centipede|hundred + legs
向日葵|ひまわり|sunflower
紫陽花|あじさい|hydrangea
海豚|いるか|dolphin|sea + pig
啄木鳥|きつつき|woodpecker|tree-pecking bird
蒲公英|たんぽぽ|dandelion
氷柱|つらら|icicle|ice + pillar
守宮|やもり|gecko|palace guard
陽炎|かげろう|heat haze|sunlight + flame
蜃気楼|しんきろう|mirage|a tower breathed out by a giant clam
黄昏|たそがれ|dusk
家鴨|あひる|duck|house + wild duck
雲雀|ひばり|skylark|cloud + sparrow
梟|ふくろう|owl
飛蝗|ばった|grasshopper
蟋蟀|こおろぎ|cricket
蠍|さそり|scorpion
蚯蚓|みみず|earthworm
蛞蝓|なめくじ|slug
栗鼠|りす|squirrel|chestnut + mouse
海豹|あざらし|seal (animal)|sea + leopard
河馬|かば|hippopotamus|river + horse
土筆|つくし|horsetail shoot|earth + brush
薔薇|ばら|rose
糸瓜|へちま|loofah
時雨|しぐれ|passing autumn shower
五月雨|さみだれ|early summer rain
霙|みぞれ|sleet
漣|さざなみ|ripples
木漏れ日|こもれび|sunlight through leaves
蛍|ほたる|firefly`,
  },
  act: {
    1: `
サッカー||soccer
キャンプ||camping
ダンス||dance
ジャンプ||jump
デート||date
テスト||test
ドライブ||going for a drive
アルバイト||part-time job
ショッピング||shopping
テニス||tennis
ハイキング||hiking
スキー||skiing
キス||kiss
ゴルフ||golf
ピクニック||picnic
パーティー||party
サーフィン||surfing
ノック||knock
マラソン||marathon
カラオケ||karaoke
コスプレ||dressing up as a character
からて||karate
じゅうどう||judo
すもう||sumo wrestling
けんどう||Japanese fencing
いただきます||thanks for the food
かんぱい||cheers!
がんばる||to do your best
たべる||to eat
しぬ||to die
まもる||to protect
たたかう||to fight
にげる||to run away
しゅぎょう||training
ねる||to sleep
わらう||to laugh
はしる||to run`,
    2: `
食べる|たべる|to eat
飲む|のむ|to drink
行く|いく|to go
見る|みる|to see
聞く|きく|to listen
読む|よむ|to read
書く|かく|to write
買う|かう|to buy
寝る|ねる|to sleep
泳ぐ|およぐ|to swim
待つ|まつ|to wait
話す|はなす|to speak
歩く|あるく|to walk
遊ぶ|あそぶ|to play
働く|はたらく|to work
起きる|おきる|to wake up
洗う|あらう|to wash
座る|すわる|to sit
立つ|たつ|to stand
歌う|うたう|to sing
走る|はしる|to run
教える|おしえる|to teach
覚える|おぼえる|to memorize
忘れる|わすれる|to forget
並ぶ|ならぶ|to line up
開ける|あける|to open
閉める|しめる|to close something
押す|おす|to push
引く|ひく|to pull
切る|きる|to cut
登る|のぼる|to climb
降りる|おりる|to get off
渡る|わたる|to cross
持つ|もつ|to hold
磨く|みがく|to polish
貼る|はる|to stick
休む|やすむ|to rest
呼ぶ|よぶ|to call
頼む|たのむ|to ask a favour
練習|れんしゅう|practice
弾く|ひく|to play (piano)
脱ぐ|ぬぐ|to take off clothes
着る|きる|to put on (a shirt)
履く|はく|to put on (shoes)
散歩|さんぽ|a walk`,
    3: `
運ぶ|はこぶ|to carry
選ぶ|えらぶ|to choose
負ける|まける|to lose (a game)
勝つ|かつ|to win
逃げる|にげる|to run away
笑う|わらう|to laugh
泣く|なく|to cry
続ける|つづける|to continue
捨てる|すてる|to throw away
決める|きめる|to decide
伝える|つたえる|to convey
踊る|おどる|to dance
壊す|こわす|to break something
直す|なおす|to fix
届ける|とどける|to deliver
比べる|くらべる|to compare
拾う|ひろう|to pick up
投げる|なげる|to throw
盗む|ぬすむ|to steal
探す|さがす|to search for
驚く|おどろく|to be surprised
怒る|おこる|to get angry
滑る|すべる|to slip
祈る|いのる|to pray
打つ|うつ|to hit
触る|さわる|to touch
折る|おる|to fold, to break
塗る|ぬる|to paint
包む|つつむ|to wrap
飾る|かざる|to decorate
捕まえる|つかまえる|to catch
競争|きょうそう|competition
倒れる|たおれる|to collapse
引っ越す|ひっこす|to move house
釣る|つる|to catch fish
植える|うえる|to plant
調べる|しらべる|to investigate
揺れる|ゆれる|to shake
急ぐ|いそぐ|to hurry
眠る|ねむる|to fall asleep
運転|うんてん|driving
注射|ちゅうしゃ|injection
建てる|たてる|to build
踏む|ふむ|to step on
翻訳|ほんやく|translation`,
    4: `
信じる|しんじる|to believe
叫ぶ|さけぶ|to shout
助ける|たすける|to rescue
避ける|さける|to avoid
戦う|たたかう|to fight
隠す|かくす|to hide something
奪う|うばう|to snatch away
誘う|さそう|to invite
諦める|あきらめる|to give up
疑う|うたがう|to doubt
守る|まもる|to protect
裏切る|うらぎる|to betray
黙る|だまる|to fall silent
震える|ふるえる|to shiver
怠ける|なまける|to slack off
抱く|だく|to embrace
叱る|しかる|to scold
破る|やぶる|to tear
溺れる|おぼれる|to drown
叩く|たたく|to hit, to knock
抱える|かかえる|to hold in your arms
握る|にぎる|to grip
割る|わる|to split, to break
描く|かく|to draw
解ける|とける|to come untied
繋ぐ|つなぐ|to connect
隠れる|かくれる|to hide
追う|おう|to chase
捕まる|つかまる|to be caught
攻撃|こうげき|attack
防ぐ|ふせぐ|to prevent
倒す|たおす|to knock down
転ぶ|ころぶ|to fall over
飛び出す|とびだす|to jump out
流す|ながす|to flush, to let flow
流れる|ながれる|to stream
引っ張る|ひっぱる|to pull
刈る|かる|to mow
眺める|ながめる|to gaze at
振る|ふる|to wave, to shake
回す|まわす|to turn
休憩|きゅうけい|rest
居眠り|いねむり|dozing
語る|かたる|to tell a story
招く|まねく|to invite
断る|ことわる|to refuse
許す|ゆるす|to permit
責める|せめる|to blame
罰する|ばっする|to punish
殺す|ころす|to kill
祝う|いわう|to celebrate
褒める|ほめる|to praise
救う|すくう|to rescue
救助|きゅうじょ|a rescue
従う|したがう|to obey
操作|そうさ|operating a machine
逮捕|たいほ|arrest
手術|しゅじゅつ|surgery
診察|しんさつ|medical examination
演奏|えんそう|musical performance
演説|えんぜつ|a speech
訓練|くんれん|practice
徹夜|てつや|staying up all night
譲る|ゆずる|to give way
稼ぐ|かせぐ|to earn
衝突|しょうとつ|collision
爆発|ばくはつ|explosion
登山|とざん|mountain-climbing
握手|あくしゅ|handshake
合図|あいず|signal`,
    5: `
埋める|うめる|to bury
縛る|しばる|to tie up
潜る|もぐる|to dive
慰める|なぐさめる|to comfort
暴れる|あばれる|to rampage
崩れる|くずれる|to collapse
放つ|はなつ|to let fly
蹴る|ける|to kick
掘る|ほる|to dig
担ぐ|かつぐ|to shoulder
背負う|せおう|to carry on your back
撫でる|なでる|to stroke, to pet
擦る|こする|to rub
拭く|ふく|to wipe
掃く|はく|to sweep
干す|ほす|to hang out to dry
乾かす|かわかす|to dry
畳む|たたむ|to fold
曲げる|まげる|to bend
裂く|さく|to tear
砕く|くだく|to break
治す|なおす|to cure
縫う|ぬう|to sew
編む|あむ|to knit
彫る|ほる|to carve
刺す|さす|to pierce
突く|つく|to thrust, to poke
突っ込む|つっこむ|to plunge into
吊る|つる|to hang
逃がす|にがす|to let loose
追い越す|おいこす|to overtake
狙う|ねらう|to aim at
攻める|せめる|to attack
争う|あらそう|to dispute
飛び込む|とびこむ|to jump in
浮く|うく|to float
零れる|こぼれる|to spill over
耕す|たがやす|to till
蒔く|まく|to sow
覗く|のぞく|to peek
見下ろす|みおろす|to look down on
見送る|みおくる|to see someone off
睨む|にらむ|to glare
立ち止まる|たちどまる|to stop
拝む|おがむ|to pray to
侵入|しんにゅう|intrusion
解放|かいほう|liberation
妨げる|さまたげる|to obstruct
塞ぐ|ふさぐ|to block up
体操|たいそう|gymnastics
稽古|けいこ|lesson, rehearsal
組み立てる|くみたてる|to assemble
儲ける|もうける|to make a profit
揉む|もむ|to massage
跳ねる|はねる|to jump
執筆|しっぴつ|writing
通訳|つうやく|interpretation
転がす|ころがす|to roll
転がる|ころがる|to roll
発射|はっしゃ|launch, firing`,
    6: `
落とす|おとす|to drop
殴る|なぐる|to punch
騙す|だます|to deceive
焦る|あせる|to panic, rush
挑む|いどむ|to take on a challenge
脅す|おどす|to threaten
襲う|おそう|to attack
滅びる|ほろびる|to perish
濯ぐ|すすぐ|to rinse
織る|おる|to weave
貫く|つらぬく|to pierce through
剥がす|はがす|to peel off
吊るす|つるす|to hang
逃れる|のがれる|to escape
追い出す|おいだす|to kick out
捕らえる|とらえる|to capture
躓く|つまずく|to stumble
沈める|しずめる|to sink something
漂う|ただよう|to drift
溢れる|あふれる|to overflow
零す|こぼす|to spill
漏れる|もれる|to leak
引き上げる|ひきあげる|to pull up
引き下げる|ひきさげる|to lower
引っ掻く|ひっかく|to scratch
引きずる|ひきずる|to drag
採集|さいしゅう|collecting
採掘|さいくつ|mining
発掘|はっくつ|excavation
探検|たんけん|exploration
見渡す|みわたす|to look out over
見逃す|みのがす|to overlook
瞬き|またたき|blink
跨ぐ|またぐ|to straddle
仰ぐ|あおぐ|to look up at
揺さぶる|ゆさぶる|to shake
立ち寄る|たちよる|to stop by
駆ける|かける|to dash
慌てる|あわてる|to panic
目覚める|めざめる|to wake up
怒鳴る|どなる|to yell
呟く|つぶやく|to mutter
告げる|つげる|to tell, to announce
喋る|しゃべる|to chatter
誘惑|ゆうわく|temptation
拒絶|きょぜつ|refusal
拒否|きょひ|denial
脅かす|おどかす|to threaten
欺く|あざむく|to deceive
略奪|りゃくだつ|looting
滅ぼす|ほろぼす|to destroy
葬る|ほうむる|to bury
励ます|はげます|to encourage
導く|みちびく|to guide
指図|さしず|giving orders
率いる|ひきいる|to lead
操る|あやつる|to manipulate
航海|こうかい|sea voyage
乗っ取る|のっとる|to hijack, to take over
占領|せんりょう|military occupation
侵略|しんりゃく|aggression
突破|とっぱ|breakthrough
脱出|だっしゅつ|escape
逃亡|とうぼう|being on the run
追跡|ついせき|pursuit
追放|ついほう|exile
妨害|ぼうがい|disturbance
遮る|さえぎる|to block, to interrupt
埋め込む|うめこむ|to embed
治療|ちりょう|medical treatment
介護|かいご|caring for the elderly
演じる|えんじる|to act a part
指揮|しき|conducting, command
合唱|がっしょう|singing in a chorus
創造|そうぞう|creation
築く|きずく|to build up
捧げる|ささげる|to devote, to offer
費やす|ついやす|to spend
仕入れる|しいれる|to stock up
取り締まる|とりしまる|to crack down on
取り除く|とりのぞく|to remove
取り戻す|とりもどす|to take back
弄る|いじる|to fiddle with
緩める|ゆるめる|to loosen
朗読|ろうどく|reading aloud
墜落|ついらく|plane crash
爆破|ばくは|blowing up
反撃|はんげき|counterattack
降伏|こうふく|surrender
勝利|しょうり|victory`,
    7: `
嗤う|わらう|to sneer at
彷徨う|さまよう|to wander aimlessly
跪く|ひざまずく|to kneel
囁く|ささやく|to whisper|one mouth, three ears
躊躇う|ためらう|to hesitate
貪る|むさぼる|to devour greedily
蠢く|うごめく|to squirm|two insects under spring
屠る|ほふる|to slaughter
呪う|のろう|to curse
嘲る|あざける|to mock
蘇る|よみがえる|to rise from the dead
抉る|えぐる|to gouge out
轟く|とどろく|to roar like thunder|three vehicles
犇めく|ひしめく|to jostle in a crowd|three cows
慄く|おののく|to shudder with fear
穿つ|うがつ|to bore through
囀る|さえずる|to chirp
嘯く|うそぶく|to feign ignorance
蹲る|うずくまる|to crouch
弄ぶ|もてあそぶ|to toy with
誑かす|たぶらかす|to lead astray
唆す|そそのかす|to egg on
罵る|ののしる|to hurl abuse at
蔑む|さげすむ|to despise
妬む|ねたむ|to be jealous of
喚く|わめく|to scream and shout
呻く|うめく|to groan
齧る|かじる|to gnaw
舐める|なめる|to lick
謳う|うたう|to extol
贖う|あがなう|to atone for
滾る|たぎる|to seethe
靡く|なびく|to flutter in the wind
薙ぎ払う|なぎはらう|to mow down
遡る|さかのぼる|to go back upstream
拗ねる|すねる|to sulk
縋る|すがる|to cling to
軋む|きしむ|to creak`,
  },
  mind: {
    1: `
ありがとう||thank you
かわいい||cute
すごい||amazing
ばか||idiot
せんせい||teacher
ともだち||friend
にんじゃ||ninja
アイドル||pop idol
だいじょうぶ||all right
おはよう||good morning
さようなら||goodbye
おいしい||delicious
かっこいい||cool-looking
うれしい||happy
ごめん||sorry
いいえ||no
おばけ||ghost
ヒーロー||hero
おやすみ||good night
せんぱい||senior at school or work
おにいちゃん||big brother
おねえちゃん||big sister
さむらい||samurai
しょうぐん||shogun
やくざ||gangster
おたく||geek
ツンデレ||cold at first, sweet later
こんにちは||hello
こんばんは||good evening
だいすき||to love something
ゆめ||dream
こころ||heart, mind
かみさま||god
あくま||devil
おに||ogre
しにがみ||god of death
ばけもの||monster
なかま||comrade
まほう||magic
なに||what
わたし||I, me
はい||yes
うそ||a lie
ちから||power
いのち||life
さいきょう||the strongest
てんさい||genius
もしもし||hello (on the phone)
まさか||no way!
なるほど||I see, that makes sense
きみ||you`,
    2: `
母|はは|(my) mother
父|ちち|(my) father
兄|あに|(my) older brother
妹|いもうと|younger sister
子供|こども|child
学生|がくせい|student
医者|いしゃ|doctor
友達|ともだち|friend
楽しい|たのしい|fun
忙しい|いそがしい|busy
元気|げんき|healthy, lively
姉|あね|older sister
弟|おとうと|younger brother
家族|かぞく|family
先生|せんせい|teacher
男|おとこ|man
女|おんな|woman
大人|おとな|adult
両親|りょうしん|parents
若い|わかい|young
痛い|いたい|painful
兄弟|きょうだい|siblings
奥さん|おくさん|someone's wife
生徒|せいと|pupil
警官|けいかん|policeman
嫌い|きらい|disliked`,
    3: `
彼女|かのじょ|she, girlfriend
夫|おっと|husband
妻|つま|wife
恥ずかしい|はずかしい|embarrassing
寂しい|さびしい|lonely
悲しい|かなしい|sad
怖い|こわい|scary
夢|ゆめ|dream
警察|けいさつ|police
優しい|やさしい|kind
娘|むすめ|daughter
息子|むすこ|son
赤ん坊|あかんぼう|baby
祖母|そぼ|grandmother
祖父|そふ|grandfather
店員|てんいん|shop clerk
泥棒|どろぼう|thief
心配|しんぱい|worry
眠い|ねむい|sleepy
厳しい|きびしい|strict
美しい|うつくしい|beautiful
親|おや|parent
女性|じょせい|woman
男性|だんせい|man
先輩|せんぱい|senior (at school or work)
公務員|こうむいん|government worker
市民|しみん|citizen
運転手|うんてんしゅ|driver
社長|しゃちょう|company president
部長|ぶちょう|department head
課長|かちょう|section chief
心|こころ|heart
気持ち|きもち|feeling
喜ぶ|よろこぶ|to be delighted
親切|しんせつ|kindness
興味|きょうみ|interest
安心|あんしん|relief
遠慮|えんりょ|holding back`,
    4: `
嬉しい|うれしい|glad
恋人|こいびと|romantic partner
歌手|かしゅ|singer
王様|おうさま|king
記憶|きおく|memory
性格|せいかく|personality
真面目|まじめ|serious, diligent
賢い|かしこい|clever
我慢|がまん|patience, endurance
敵|てき|enemy
勇気|ゆうき|courage
悪魔|あくま|devil
双子|ふたご|twins
孫|まご|grandchild
退屈|たいくつ|boredom
鋭い|するどい|sharp, keen
父親|ちちおや|father
母親|ははおや|mother
姉妹|しまい|sisters
夫婦|ふうふ|married couple
従兄弟|いとこ|cousin
少年|しょうねん|boy
少女|しょうじょ|girl
青年|せいねん|young man
成人|せいじん|adult
老人|ろうじん|elderly person
友人|ゆうじん|friend
友情|ゆうじょう|friendship
親友|しんゆう|best friend
仲間|なかま|companion
同僚|どうりょう|coworker
教師|きょうし|teacher
医師|いし|physician
患者|かんじゃ|patient
犯人|はんにん|culprit
強盗|ごうとう|robbery
軍隊|ぐんたい|army
王|おう|king
王子|おうじ|prince
女王|じょおう|queen
首相|しゅしょう|Prime Minister
大臣|だいじん|cabinet minister
大統領|だいとうりょう|president
知事|ちじ|prefectural governor
議員|ぎいん|member of parliament
国民|こくみん|the people of a country
住民|じゅうみん|resident
農民|のうみん|farmers
画家|がか|painter
詩人|しじん|poet
俳優|はいゆう|actor
女優|じょゆう|actress
選手|せんしゅ|player, athlete
記者|きしゃ|reporter
学者|がくしゃ|scholar
博士|はかせ|doctor (PhD)
技師|ぎし|engineer
名人|めいじん|master
馬鹿|ばか|idiot
神|かみ|god
鬼|おに|ogre
精神|せいしん|mind, spirit
感情|かんじょう|emotion
意志|いし|will
誇り|ほこり|pride
喜び|よろこび|joy
悲しむ|かなしむ|to mourn, to be sad
苦しい|くるしい|painful
苦しむ|くるしむ|to suffer
苦痛|くつう|pain
悩む|なやむ|to agonize over
不安|ふあん|anxiety
不満|ふまん|dissatisfaction
緊張|きんちょう|tension
恐怖|きょうふ|terror
恐れる|おそれる|to fear
恐ろしい|おそろしい|dreadful
感動|かんどう|being deeply moved
感謝|かんしゃ|gratitude
感心|かんしん|admiration
愛|あい|love
愛情|あいじょう|affection
愛する|あいする|to love
恋|こい|romantic love
尊敬|そんけい|respect
差別|さべつ|discrimination
冷静|れいせい|calm, level-headed
正直|しょうじき|honest
真剣|しんけん|serious
思い出|おもいで|memories
理想|りそう|ideal
想像|そうぞう|imagination
誤解|ごかい|misunderstanding
信頼|しんらい|trust
信仰|しんこう|religious faith
覚悟|かくご|being prepared for the worst
決心|けっしん|making up your mind
混乱|こんらん|chaos
狂う|くるう|to go mad
失望|しつぼう|disappointment
希望|きぼう|hope
贅沢|ぜいたく|luxury
満足|まんぞく|satisfaction
飽きる|あきる|to get bored of
関心|かんしん|concern, interest
知恵|ちえ|wisdom
利口|りこう|clever
面倒|めんどう|a hassle
穏やか|おだやか|gentle, calm
嫌う|きらう|to dislike`,
    5: `
悔しい|くやしい|frustrated (at losing)
幼なじみ|おさななじみ|childhood friend
油断|ゆだん|letting your guard down
神様|かみさま|god
勇者|ゆうしゃ|hero
魔女|まじょ|witch
生意気|なまいき|cheeky
卑怯|ひきょう|cowardly, unfair
懐かしい|なつかしい|nostalgic
羨ましい|うらやましい|envious
先祖|せんぞ|ancestor
子孫|しそん|descendants
姪|めい|niece
幼児|ようじ|toddler
児童|じどう|schoolchildren
後輩|こうはい|junior (at school or work)
兵隊|へいたい|troops
武士|ぶし|warrior
王女|おうじょ|princess
天皇|てんのう|Emperor of Japan
役人|やくにん|government official
大工|だいく|carpenter
職人|しょくにん|craftsman
作者|さくしゃ|author
素人|しろうと|amateur
憎い|にくい|hateful
憎む|にくむ|to hate
憎らしい|にくらしい|odious
恨み|うらみ|grudge
恨む|うらむ|to hold a grudge
羨む|うらやむ|to envy
恋しい|こいしい|missed, longed for
失恋|しつれん|broken heart
憧れる|あこがれる|to long for
敬う|うやまう|to revere
素直|すなお|honest, obedient
謙虚|けんきょ|modest
謙遜|けんそん|humility
厚かましい|あつかましい|shameless
怠る|おこたる|to neglect
惜しい|おしい|so close, a shame
空想|くうそう|daydream
怪しい|あやしい|suspicious
欲張り|よくばり|greedy
鈍い|のろい|dull, slow
嫌がる|いやがる|to be unwilling`,
    6: `
憧れ|あこがれ|longing, admiration
頑固|がんこ|stubborn
師匠|ししょう|master, mentor
侍|さむらい|samurai
大げさ|おおげさ|exaggerated
幽霊|ゆうれい|ghost
囚人|しゅうじん|prisoner
嫉妬|しっと|jealousy
絶望|ぜつぼう|despair
孤独|こどく|solitude
執念|しゅうねん|tenacity
几帳面|きちょうめん|meticulous
臆病|おくびょう|timid
切ない|せつない|bittersweet
図々しい|ずうずうしい|shameless
甥|おい|nephew
赤ちゃん|あかちゃん|baby
年寄り|としより|old folks
上司|じょうし|boss
部下|ぶか|subordinate
詐欺|さぎ|fraud
殺人|さつじん|murder
兵士|へいし|soldier
貴族|きぞく|nobleman
官僚|かんりょう|bureaucrat
庶民|しょみん|common people
秘書|ひしょ|secretary
新人|しんじん|newcomer
新入生|しんにゅうせい|freshman
天才|てんさい|genius
愚か|おろか|foolish
愚痴|ぐち|grumbling
英雄|えいゆう|hero
怪獣|かいじゅう|monster
魂|こん|soul
情緒|じょうしょ|emotion, atmosphere
情熱|じょうねつ|passion
意地|いじ|stubbornness, pride
勇敢|ゆうかん|brave
自信|じしん|self-confidence
自尊心|じそんしん|self-respect
誇る|ほこる|to be proud of
名誉|めいよ|honour
恥|はじ|shame
恥じる|はじる|to feel ashamed
楽しむ|たのしむ|to enjoy oneself
悲観|ひかん|pessimism
楽観|らっかん|optimism
嘆く|なげく|to lament
孤立|こりつ|isolation
悩み|なやみ|a worry
怯える|おびえる|to be frightened
驚き|おどろき|surprise
驚異|きょうい|wonder, marvel
興奮|こうふん|excitement
怒り|いかり|anger
憎しみ|にくしみ|hatred
恋愛|れんあい|romance
恋する|こいする|to fall in love with
片思い|かたおもい|unrequited love
慕う|したう|to adore, to look up to
尊い|たっとい|precious
軽蔑|けいべつ|contempt
侮辱|ぶじょく|insult
同情|どうじょう|sympathy
冷酷|れいこく|cruel, cold-hearted
残酷|ざんこく|cruelty
頑丈|がんじょう|sturdy
率直|そっちょく|frank
誠実|せいじつ|sincere
大胆|だいたん|bold
勤勉|きんべん|diligent
怠慢|たいまん|negligence
辛抱|しんぼう|patience
執着|しゅうじゃく|obsession, attachment
未練|みれん|lingering attachment
後悔|こうかい|regret
惜しむ|おしむ|to be sparing with, to regret
錯覚|さっかく|illusion
疑惑|ぎわく|suspicion
決断|けつだん|decision
動揺|どうよう|being shaken up
欲望|よくぼう|desire
個性|こせい|individuality
人格|じんかく|character
理性|りせい|reason (not emotion)
良心|りょうしん|conscience
本音|ほんね|true feelings
建前|たてまえ|public face
下心|したごころ|ulterior motive
心掛け|こころがけ|attitude, effort
心細い|こころぼそい|lonely, helpless
心強い|こころづよい|reassuring
空しい|むなしい|empty, futile
煩わしい|わずらわしい|troublesome
慎む|つつしむ|to refrain from
鈍感|どんかん|insensitive
清々しい|すがすがしい|refreshing
爽やか|さわやか|fresh, invigorating
陰気|いんき|gloomy
和やか|なごやか|friendly, relaxed
落ち込む|おちこむ|to feel down
動機|どうき|motive
耐える|たえる|to endure
可愛い|かわいい|cute
可哀想|かわいそう|pitiful
可愛がる|かわいがる|to dote on
可愛らしい|かわいらしい|adorable
惨め|みじめ|miserable`,
    7: `
魑魅魍魎|ちみもうりょう|evil spirits of every kind|the demon radical, four times
髑髏|どくろ|skull
傀儡|かいらい|puppet
刺青|いれずみ|tattoo|stab + blue
似非|えせ|fake, pseudo-
強者|つわもの|mighty warrior
玄人|くろうと|seasoned expert
許嫁|いいなずけ|betrothed
破落戸|ごろつき|thug
生粋|きっすい|trueborn, pure
天邪鬼|あまのじゃく|contrarian|named after a folklore demon
阿修羅|あしゅら|Asura, a warring demigod
矜持|きょうじ|dignified pride
怨念|おんねん|deep grudge
憂鬱|ゆううつ|gloom|the second kanji has 29 strokes
仲人|なこうど|matchmaker
道化|どうけ|clown
巫女|みこ|shrine maiden
閻魔|えんま|king of hell
河童|かっぱ|river imp|river + child
天狗|てんぐ|long-nosed mountain goblin|heaven + dog
座敷童子|ざしきわらし|child spirit that haunts a house
曲者|くせもの|shady character
猛者|もさ|tough veteran
若人|わこうど|young person
下戸|げこ|someone who can’t drink
十八番|おはこ|someone’s signature trick|the number 18
依怙贔屓|えこひいき|favouritism
辟易|へきえき|being fed up
慟哭|どうこく|wailing in grief
恍惚|こうこつ|ecstasy
憐憫|れんびん|pity
鬱陶しい|うっとうしい|irritating
禍々しい|まがまがしい|ominous
夥しい|おびただしい|immense in number
悍ましい|おぞましい|horrifying
儚い|はかない|fleeting
逞しい|たくましい|strong, robust
麗しい|うるわしい|lovely`,
  },
  idea: {
    1: `
ニュース||news
ルール||rule
アイデア||idea
チャンス||chance
イメージ||mental image
タイプ||type
スピード||speed
サイズ||size
レベル||level
パーセント||percent
ストーリー||story
タイトル||title
テーマ||theme
システム||system
サービス||service
プラン||plan
メッセージ||message
ヒント||hint
スケジュール||schedule
リスト||list
グループ||group
ビジネス||business
バランス||balance
エネルギー||energy
トラブル||trouble
データ||data
パスワード||password
ジャンル||genre
マナー||manners
`,
    2: `
今日|きょう|today
明日|あした|tomorrow
昨日|きのう|yesterday
今|いま|now
時間|じかん|time
名前|なまえ|name
言葉|ことば|word
意味|いみ|meaning
問題|もんだい|problem
番号|ばんごう|number
仕事|しごと|work
質問|しつもん|question
英語|えいご|English (language)
日本語|にほんご|Japanese (language)
半分|はんぶん|half
毎日|まいにち|every day
来年|らいねん|next year
去年|きょねん|last year
午前|ごぜん|a.m.
午後|ごご|p.m.
誕生日|たんじょうび|birthday
全部|ぜんぶ|all
色|いろ|colour
今週|こんしゅう|this week
`,
    3: `
理由|りゆう|reason
経済|けいざい|economy
政治|せいじ|politics
法律|ほうりつ|law
歴史|れきし|history
文化|ぶんか|culture
約束|やくそく|promise
規則|きそく|rules, regulations
意見|いけん|opinion
計画|けいかく|plan
原因|げんいん|cause
場合|ばあい|case, situation
予定|よてい|schedule, plans
将来|しょうらい|future (of a person)
最近|さいきん|recently
昔|むかし|long ago
値段|ねだん|price
文学|ぶんがく|literature
科学|かがく|science
数学|すうがく|mathematics
発音|はつおん|pronunciation
都合|つごう|circumstances, convenience
割合|わりあい|ratio
番組|ばんぐみ|TV programme
`,
    4: `
社会|しゃかい|society
情報|じょうほう|information
技術|ぎじゅつ|technology
目的|もくてき|purpose
結果|けっか|result
価値|かち|value
方法|ほうほう|method
可能性|かのうせい|possibility
権利|けんり|a right
平和|へいわ|peace
自由|じゆう|freedom
常識|じょうしき|common sense
伝統|でんとう|tradition
知識|ちしき|knowledge
条件|じょうけん|condition, terms
制度|せいど|system, institution
影響|えいきょう|influence
能力|のうりょく|ability
過去|かこ|the past
未来|みらい|the future
現実|げんじつ|reality
真実|しんじつ|truth
秘密|ひみつ|secret
機会|きかい|opportunity
税金|ぜいきん|tax
運命|うんめい|fate
`,
    5: `
統計|とうけい|statistics
基準|きじゅん|standard
矛盾|むじゅん|contradiction
憲法|けんぽう|constitution
貿易|ぼうえき|foreign trade
概念|がいねん|concept
義務|ぎむ|duty
需要|じゅよう|demand (economics)
供給|きょうきゅう|supply
要素|ようそ|element, factor
仮定|かてい|assumption
比例|ひれい|proportion
迷信|めいしん|superstition
哲学|てつがく|philosophy
慣習|かんしゅう|custom
範囲|はんい|range
単位|たんい|unit
距離|きょり|distance
面積|めんせき|surface area
赤字|あかじ|deficit
黒字|くろじ|surplus
論理|ろんり|logic
抽象|ちゅうしょう|abstraction
利害|りがい|interests, gains and losses
`,
    6: `
秩序|ちつじょ|order (not chaos)
偏見|へんけん|prejudice
前提|ぜんてい|premise
根拠|こんきょ|grounds, basis
倫理|りんり|ethics
利潤|りじゅん|profit
弊害|へいがい|harmful effect
本質|ほんしつ|essence
規範|きはん|norm, model
均衡|きんこう|equilibrium
趣旨|しゅし|gist, aim
措置|そち|measure, step
動向|どうこう|trend
負債|ふさい|debt
訴訟|そしょう|lawsuit
権威|けんい|authority
格差|かくさ|disparity
摩擦|まさつ|friction
兆し|きざし|sign, omen
由来|ゆらい|origin
盲点|もうてん|blind spot
仕組み|しくみ|mechanism
過疎|かそ|depopulation
架空|かくう|fictional
因果|いんが|cause and effect
概略|がいりゃく|outline
`,
    7: `
齟齬|そご|discrepancy
軋轢|あつれき|friction between people
矛先|ほこさき|target of an attack|spear + tip
蘊蓄|うんちく|great stock of knowledge
諺|ことわざ|proverb
語彙|ごい|vocabulary
範疇|はんちゅう|category
桎梏|しっこく|shackles, bonds
陥穽|かんせい|pitfall
僥倖|ぎょうこう|stroke of luck
黎明|れいめい|dawn of an age
刹那|せつな|an instant
終焉|しゅうえん|demise
禁忌|きんき|taboo
杞憂|きゆう|needless worry
蛇足|だそく|unneeded extra|snake + legs
瑕疵|かし|flaw, defect
濫觴|らんしょう|beginnings, source
嚆矢|こうし|first of its kind
示唆|しさ|suggestion, hint
隠喩|いんゆ|metaphor
寓話|ぐうわ|fable
逸話|いつわ|anecdote
揶揄|やゆ|ridicule
顛末|てんまつ|the whole story
萌芽|ほうが|first signs|sprouting + bud
曖昧|あいまい|ambiguous
相殺|そうさい|offsetting
進捗|しんちょく|progress
贋作|がんさく|forgery
乖離|かいり|divergence
俯瞰|ふかん|bird’s-eye view
蓋然性|がいぜんせい|probability
未曾有|みぞう|unprecedented
`,
  },
};

// Other readings that are also right. Shown with the answer, and never offered as a wrong one
export const ALSO = {
  辛い: 'つらい',
  寂しい: 'さみしい',
  行く: 'ゆく',
  避ける: 'よける',
  滑る: 'ぬめる',
  誘う: 'いざなう',
  埋める: 'うずめる',
  怒る: 'いかる',
  抱く: 'いだく',
  潜る: 'くぐる',
  慄く: 'わななく',
  呪う: 'まじなう',
  梅雨: 'ばいう',
  剣: 'つるぎ',
  床: 'とこ',
  工場: 'こうば',
  洗濯機: 'せんたっき',
  蝸牛: 'かぎゅう',
  蟷螂: 'とうろう',
  蜻蛉: 'かげろう',
  飛蝗: 'ひこう',
  薔薇: 'そうび',
  玩具: 'がんぐ',
  山椒: 'さんしょ',
  案山子: 'かがし',
  傀儡: 'くぐつ',
  刺青: 'しせい',
  強者: 'きょうしゃ',
  黄泉: 'こうせん',
  髑髏: 'しゃれこうべ',
  十八番: 'じゅうはちばん',
};
