// The words. LIST[theme][level] has one "word|reading|English|note" per line; the note is optional, and a word
// written in kana leaves the reading empty. tests/hanko.test.js checks every word against JMdict.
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
メロン||melon`,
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
鶏肉|とりにく|chicken (meat)`,
    3: `
味|あじ|flavour
砂糖|さとう|sugar
塩|しお|salt
米|こめ|uncooked rice
食器|しょっき|tableware
食料品|しょくりょうひん|groceries
夕食|ゆうしょく|dinner
豆|まめ|beans
辛い|からい|spicy
甘い|あまい|sweet
苦い|にがい|bitter
飲み物|のみもの|a drink
食べ物|たべもの|food
焼く|やく|to grill
小麦粉|こむぎこ|wheat flour
油|あぶら|oil
冷たい|つめたい|cold (to the touch)
昼食|ちゅうしょく|lunch
弁当|べんとう|boxed lunch
玉ねぎ|たまねぎ|onion
皿|さら|plate
茶碗|ちゃわん|rice bowl
酔う|よう|to get drunk
注文|ちゅうもん|order (at a restaurant)
定食|ていしょく|set meal
材料|ざいりょう|ingredients
沸かす|わかす|to bring to a boil
空腹|くうふく|hunger
牛肉|ぎゅうにく|beef
豚肉|ぶたにく|pork
混ぜる|まぜる|to mix`,
    4: `
炊飯器|すいはんき|rice cooker
栄養|えいよう|nutrition
献立|こんだて|menu plan
賞味期限|しょうみきげん|best-before date
酢|す|vinegar
濃い|こい|strong (taste)
煮る|にる|to simmer
揚げる|あげる|to deep-fry
酸っぱい|すっぱい|sour
漬物|つけもの|pickles
食欲|しょくよく|appetite
茹でる|ゆでる|to boil (food)
炒める|いためる|to stir-fry
蒸す|むす|to steam
刻む|きざむ|to chop finely
焦げる|こげる|to get burnt
腐る|くさる|to rot
麺|めん|noodles
海苔|のり|edible seaweed
味噌|みそ|fermented soybean paste
醤油|しょうゆ|soy sauce
納豆|なっとう|fermented soybeans
包丁|ほうちょう|kitchen knife
鍋|なべ|cooking pot
餅|もち|rice cake
梅干し|うめぼし|pickled plum
香辛料|こうしんりょう|spices
渋い|しぶい|astringent
噛む|かむ|to chew
飢える|うえる|to starve`,
    5: `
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
ロボット||robot`,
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
椅子|いす|chair
切手|きって|postage stamp
お金|おかね|money
紙|かみ|paper`,
    3: `
荷物|にもつ|luggage
財布|さいふ|wallet
鏡|かがみ|mirror
指輪|ゆびわ|ring
人形|にんぎょう|doll
手袋|てぶくろ|gloves
切符|きっぷ|ticket
機械|きかい|machine
道具|どうぐ|tool
鍵|かぎ|key
封筒|ふうとう|envelope
窓|まど|window
壁|かべ|wall
床|ゆか|floor
箱|はこ|box
袋|ふくろ|bag
針|はり|needle
糸|いと|thread
絵|え|picture
写真|しゃしん|photograph
辞書|じしょ|dictionary
雑誌|ざっし|magazine
眼鏡|めがね|eyeglasses
石鹸|せっけん|soap
毛布|もうふ|blanket
楽器|がっき|musical instrument
電池|でんち|battery
贈り物|おくりもの|gift
着物|きもの|kimono
化粧品|けしょうひん|cosmetics`,
    4: `
冷蔵庫|れいぞうこ|refrigerator
掃除機|そうじき|vacuum cleaner
布団|ふとん|futon
印鑑|いんかん|personal seal
書類|しょるい|documents
蛇口|じゃぐち|tap
懐中電灯|かいちゅうでんとう|flashlight
看板|かんばん|signboard
宝石|ほうせき|jewel
剣|けん|sword
武器|ぶき|weapon
扇風機|せんぷうき|electric fan
洗濯機|せんたくき|washing machine
拳銃|けんじゅう|handgun
盾|たて|shield
鎖|くさり|chain
縄|なわ|rope
網|あみ|net
棚|たな|shelf
枕|まくら|pillow
杖|つえ|walking stick
鐘|かね|large bell
太鼓|たいこ|drum
花瓶|かびん|vase
履歴書|りれきしょ|resume
名刺|めいし|business card
爆弾|ばくだん|bomb
矢|や|arrow
彫刻|ちょうこく|sculpture
首飾り|くびかざり|necklace`,
    5: `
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
スタジオ||studio`,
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
外国|がいこく|foreign country`,
    3: `
空港|くうこう|airport
神社|じんじゃ|shrine
工場|こうじょう|factory
美術館|びじゅつかん|art museum
港|みなと|harbour
教会|きょうかい|church
田舎|いなか|countryside
屋上|おくじょう|rooftop
交差点|こうさてん|intersection
市役所|しやくしょ|city hall
会議室|かいぎしつ|meeting room
出口|でぐち|exit
入口|いりぐち|entrance
改札|かいさつ|ticket gate
寺|てら|temple
橋|はし|bridge
喫茶店|きっさてん|coffee shop
動物園|どうぶつえん|zoo
警察署|けいさつしょ|police station
消防署|しょうぼうしょ|fire station
地下鉄|ちかてつ|subway
駐車場|ちゅうしゃじょう|parking lot
玄関|げんかん|front hall of a home
受付|うけつけ|reception desk
海岸|かいがん|coast
郊外|こうがい|suburbs
乗り場|のりば|boarding area
売り場|うりば|sales floor
遊園地|ゆうえんち|amusement park
世界|せかい|world`,
    4: `
城|しろ|castle
墓|はか|grave
牧場|ぼくじょう|ranch
裁判所|さいばんしょ|courthouse
温泉|おんせん|hot spring
廊下|ろうか|hallway
砂漠|さばく|desert
洞窟|どうくつ|cave
倉庫|そうこ|warehouse
踏切|ふみきり|railway crossing
首都|しゅと|capital city
刑務所|けいむしょ|prison
墓地|ぼち|cemetery
灯台|とうだい|lighthouse
峠|とうげ|mountain pass
崖|がけ|cliff
沼|ぬま|swamp
滝|たき|waterfall
井戸|いど|water well
塔|とう|tower
屋敷|やしき|mansion
戦場|せんじょう|battlefield
地獄|じごく|hell
天国|てんごく|heaven
廃墟|はいきょ|ruins
居酒屋|いざかや|Japanese pub
銭湯|せんとう|public bathhouse
迷路|めいろ|maze
宇宙|うちゅう|outer space
停留所|ていりゅうじょ|bus stop
落とし穴|おとしあな|pitfall trap`,
    5: `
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
とら||tiger`,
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
馬|うま|horse
天気|てんき|weather
犬|いぬ|dog
猫|ねこ|cat
春|はる|spring
夏|なつ|summer
秋|あき|autumn
冬|ふゆ|winter`,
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
牛|うし|cow
豚|ぶた|pig
羊|ひつじ|sheep
猿|さる|monkey
熊|くま|bear
象|ぞう|elephant
草|くさ|grass
枝|えだ|branch
根|ね|root
砂|すな|sand
岩|いわ|boulder
波|なみ|wave
太陽|たいよう|the sun
月|つき|the moon
光|ひかり|light
影|かげ|shadow
風|かぜ|wind
種|たね|seed
池|いけ|pond
夕方|ゆうがた|early evening
暖かい|あたたかい|warm
涼しい|すずしい|pleasantly cool`,
    4: `
嵐|あらし|storm
雷|かみなり|thunder
蛇|へび|snake
梅雨|つゆ|rainy season
火山|かざん|volcano
狼|おおかみ|wolf
虹|にじ|rainbow
霧|きり|fog
昆虫|こんちゅう|insects (formal)
恐竜|きょうりゅう|dinosaur
亀|かめ|turtle
鷹|たか|hawk
烏|からす|crow
鶴|つる|crane (bird)
鯨|くじら|whale
鮫|さめ|shark
虎|とら|tiger
鹿|しか|deer
狐|きつね|fox
蜂|はち|bee
蜘蛛|くも|spider
蝶|ちょう|butterfly
蛙|かえる|frog
竜巻|たつまき|tornado
吹雪|ふぶき|blizzard
洪水|こうずい|flood
雪崩|なだれ|avalanche
彗星|すいせい|comet
松|まつ|pine tree
竹|たけ|bamboo
夜明け|よあけ|dawn
夕焼け|ゆうやけ|sunset glow`,
    5: `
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
マラソン||marathon`,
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
立つ|たつ|to stand`,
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
歌う|うたう|to sing
踊る|おどる|to dance
走る|はしる|to run
教える|おしえる|to teach
覚える|おぼえる|to memorize
忘れる|わすれる|to forget
壊す|こわす|to break something
直す|なおす|to fix
届ける|とどける|to deliver
比べる|くらべる|to compare
並ぶ|ならぶ|to line up
信じる|しんじる|to believe
落とす|おとす|to drop
拾う|ひろう|to pick up
投げる|なげる|to throw
盗む|ぬすむ|to steal
叫ぶ|さけぶ|to shout
助ける|たすける|to rescue
探す|さがす|to search for
驚く|おどろく|to be surprised
怒る|おこる|to get angry`,
    4: `
避ける|さける|to avoid
戦う|たたかう|to fight
隠す|かくす|to hide something
奪う|うばう|to snatch away
誘う|さそう|to invite
諦める|あきらめる|to give up
疑う|うたがう|to doubt
守る|まもる|to protect
殴る|なぐる|to punch
騙す|だます|to deceive
滑る|すべる|to slip
埋める|うめる|to bury
縛る|しばる|to tie up
焦る|あせる|to panic, rush
挑む|いどむ|to take on a challenge
裏切る|うらぎる|to betray
黙る|だまる|to fall silent
脅す|おどす|to threaten
潜る|もぐる|to dive
震える|ふるえる|to shiver
慰める|なぐさめる|to comfort
襲う|おそう|to attack
怠ける|なまける|to slack off
暴れる|あばれる|to rampage
崩れる|くずれる|to collapse
抱く|だく|to embrace
祈る|いのる|to pray
滅びる|ほろびる|to perish
叱る|しかる|to scold
破る|やぶる|to tear
溺れる|おぼれる|to drown
放つ|はなつ|to let fly`,
    5: `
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
おやすみ||good night`,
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
名前|なまえ|name`,
    3: `
彼女|かのじょ|she, girlfriend
夫|おっと|husband
妻|つま|wife
恥ずかしい|はずかしい|embarrassing
寂しい|さびしい|lonely
嬉しい|うれしい|glad
悲しい|かなしい|sad
怖い|こわい|scary
夢|ゆめ|dream
警察|けいさつ|police
優しい|やさしい|kind
両親|りょうしん|parents
娘|むすめ|daughter
息子|むすこ|son
赤ん坊|あかんぼう|baby
祖母|そぼ|grandmother
祖父|そふ|grandfather
恋人|こいびと|romantic partner
店員|てんいん|shop clerk
歌手|かしゅ|singer
泥棒|どろぼう|thief
王様|おうさま|king
心配|しんぱい|worry
記憶|きおく|memory
性格|せいかく|personality
真面目|まじめ|serious, diligent
眠い|ねむい|sleepy
厳しい|きびしい|strict
賢い|かしこい|clever
若い|わかい|young
痛い|いたい|painful
美しい|うつくしい|beautiful`,
    4: `
悔しい|くやしい|frustrated (at losing)
憧れ|あこがれ|longing, admiration
我慢|がまん|patience, endurance
頑固|がんこ|stubborn
幼なじみ|おさななじみ|childhood friend
敵|てき|enemy
師匠|ししょう|master, mentor
侍|さむらい|samurai
勇気|ゆうき|courage
油断|ゆだん|letting your guard down
大げさ|おおげさ|exaggerated
幽霊|ゆうれい|ghost
悪魔|あくま|devil
神様|かみさま|god
勇者|ゆうしゃ|hero
魔女|まじょ|witch
囚人|しゅうじん|prisoner
双子|ふたご|twins
孫|まご|grandchild
嫉妬|しっと|jealousy
絶望|ぜつぼう|despair
退屈|たいくつ|boredom
孤独|こどく|solitude
執念|しゅうねん|tenacity
生意気|なまいき|cheeky
卑怯|ひきょう|cowardly, unfair
几帳面|きちょうめん|meticulous
臆病|おくびょう|timid
懐かしい|なつかしい|nostalgic
切ない|せつない|bittersweet
羨ましい|うらやましい|envious
図々しい|ずうずうしい|shameless
鋭い|するどい|sharp, keen`,
    5: `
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
