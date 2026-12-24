const decks = {
  1: "Manichitrathazhu|Kilukkam|Premam|Minnal Murali|Bangalore Days|Drishyam|Ustad Hotel|Kumbalangi Nights|Meesa Madhavan|Godfather|Pulimurugan|Nadodikkattu|Aavesham|Manjummel Boys|Home|Charlie|Vettam|Punjabi House|Kalyanaraman|Classmates".split(
    "|",
  ),
  2: "Ma|Pa|Ka|Nee|Va|Sa|Tha|Mu|Ra|Na|Po|Aa|Ee|O|La|Che|En|Ve|Ku|Me".split("|"),
  3: [
    "Appam|Idiyappam",
    "Chaya|Kaapi",
    "Kochi|Kozhikode",
    "Vallam|Houseboat",
    "Onam|Vishu",
    "Banana chips|Sharkara varatti",
    "Kappa|Chena",
    "Mammootty|Mohanlal",
    "Puttu|Upma",
    "Payasam|Falooda",
    "Auto|Taxi",
    "Plum cake|Fruit bread",
  ],
  4: [
    [
      "Which town is famous for the Nehru Trophy boat race?",
      "Alappuzha",
      "Kollam",
      "Thrissur",
      "Kannur",
    ],
    [
      "What gives a pink colour to traditional Kerala drinking water?",
      "Pathimugam",
      "Elakka",
      "Inji",
      "Jeerakam",
    ],
    [
      "Which film features the character George David?",
      "Premam",
      "Ustad Hotel",
      "Charlie",
      "Bangalore Days",
    ],
    [
      "Which Kerala district is Munnar in?",
      "Idukki",
      "Palakkad",
      "Kottayam",
      "Wayanad",
    ],
    [
      "Which is the first month of the Malayalam calendar?",
      "Chingam",
      "Medam",
      "Kanni",
      "Karkidakam",
    ],
    [
      "What is the main ingredient of pazham pori?",
      "Plantain",
      "Jackfruit",
      "Tapioca",
      "Yam",
    ],
    [
      "Who directed Drishyam in Malayalam?",
      "Jeethu Joseph",
      "Priyadarshan",
      "Lal Jose",
      "Sathyan Anthikad",
    ],
    [
      "What is Kerala’s state bird?",
      "Great hornbill",
      "Peacock",
      "Kingfisher",
      "House sparrow",
    ],
    [
      "How many players are on the field for one football team at kickoff with a full squad?",
      "11",
      "9",
      "10",
      "12",
    ],
    [
      "Which river flows past Aluva?",
      "Periyar",
      "Pamba",
      "Chaliyar",
      "Kallada",
    ],
    [
      "Which instrument is played with sticks?",
      "Chenda",
      "Veena",
      "Flute",
      "Violin",
    ],
    [
      "Which city hosts the famous Pooram at Thekkinkadu Maidan?",
      "Thrissur",
      "Kochi",
      "Kozhikode",
      "Kottayam",
    ],
  ],
  5: [
    "Aara first dance flooril ethuka?",
    "Who would eat the plum cake before dinner?",
    "Aara group chatil eppozhum silent?",
    "Who would sing all night at karaoke?",
    "Aara selfie edukkaan marakkaathathu?",
    "Who could talk their way out of a speeding ticket?",
    "Who would start a chaya kada abroad?",
    "Aara cinema dialogue paranju chirippikkuka?",
    "Who would forget their Secret Santa gift?",
    "Who would fall asleep during the interval?",
    "Aara last minute plan cancel cheyyuka?",
    "Who would make the best Santa?",
  ],
  6: [
    "Santa in an auto",
    "An elephant drinking chaya",
    "A dancing coconut",
    "A boat full of gifts",
    "A cat making appam",
    "A snowman in a mundu",
    "A flying KSRTC bus",
    "A tiger on a bicycle",
    "A fish under an umbrella",
    "A tree wearing sunglasses",
    "A monkey playing chenda",
    "A cake on a scooter",
    "A rooster singing carols",
    "A houseboat on the moon",
    "A penguin playing cricket",
    "A dog driving a jeep",
    "A banana taking a selfie",
    "A cow at the cinema",
    "A reindeer eating puttu",
    "A mermaid in a sari",
  ],
  8: [..."ABCDGHJKLMNPRSTV"],
};
const list = (text) => text.trim().split(/\s*\|\s*/);
const rows = (text) => text.trim().split(/\r?\n/).map(list);
decks[1].push(
  ...list(`
Akkare Akkare Akkare|Pattanapravesham|Ramji Rao Speaking|In Harihar Nagar|Mannar Mathai Speaking|Vietnam Colony|Sandesham|Nadodi|Yodha|Thenmavin Kombath
|Chithram|Kireedam|Devasuram|Sphadikam|Bharatham|His Highness Abdullah|Vanaprastham|Kalapani|Guru|Aaram Thamburan
|Narasimham|Ravanaprabhu|Balettan|Udayananu Tharam|Thanmathra|Rasathanthram|Hallo|Twenty Twenty|Spirit|Oppam
|Oru Vadakkan Veeragatha|Mathilukal|Amaram|New Delhi|Dhruvam|The King|Hitler|Valliettan|Rajamanikyam|Big B
|Pranchiyettan and the Saint|Best Actor|Bheeshma Parvam|Kannur Squad|Bramayugam|Nanpakal Nerathu Mayakkam|Kaathal The Core|Turbo|Unda|Pokkiri Raja
|CID Moosa|Ee Parakkum Thalika|Thilakkam|Kunjikoonan|Chanthupottu|Ishtam|Vinodayathra|My Boss|Two Countries|Marykkundoru Kunjaadu
|Nandanam|Megham|Aniyathipraavu|Niram|Swapnakoodu|Chocolate|Mumbai Police|Memories|Ayalum Njanum Thammil|Ennu Ninte Moideen
|Driving Licence|Ayyappanum Koshiyum|Lucifer|Bro Daddy|Aadujeevitham|Kunjiramayanam|Android Kunjappan Version 5.25|Jaya Jaya Jaya Jaya Hey|Jan.E.Man|Guruvayoor Ambalanadayil
|Maheshinte Prathikaaram|Thondimuthalum Driksakshiyum|Joji|Malik|North 24 Kaatham|Trance|Artist|Varathan|Njan Prakashan|Pachuvum Athbutha Vilakkum
|Neram|1983|Ohm Shanthi Oshaana|Oru Vadakkan Selfie|Jacobinte Swargarajyam|Action Hero Biju|Thattathin Marayathu|Hridayam|Varshangalkku Shesham|Malarvaadi Arts Club
|Angamaly Diaries|Jallikattu|Ee.Ma.Yau|Churuli|Romancham|Premalu|Thallumaala|A.R.M|Alappuzha Gymkhana|Sookshmadarshini
|Kishkindha Kaandam|Officer on Duty|Ponman|Thudarum|Rekhachithram|Vaazha|Marco|2018|The Great Indian Kitchen|Helen
`),
);

decks[3].push(
  ...list(`
Dosa/Idli|Sambar/Rasam|Avial/Thoran|Meen curry/Meen fry|Biriyani/Neychoru|Pappadam/Chips|Pazham pori/Unnakaya|Samosa/Cutlet|Kozhukatta/Ela ada|Parippu vada/Uzhunnu vada
|Tender coconut/Lime soda|Sharjah shake/Falooda shake|Kattan chaya/Sulaimani|Karimeen/Mathi|Chemeen/Njandu|Palada/Semiya|Achappam/Kuzhalappam|Mango pickle/Lime pickle|Porotta/Chapathi|Pineapple/Jackfruit
|Coconut tree/Palm tree|Banana leaf/Lotus leaf|Mullappoo/Rose|Pepper/Cardamom|Ginger/Turmeric|Tea estate/Coffee estate|Paddy field/Plantation|Monsoon/Drizzle|Mist/Smoke|River/Canal
|Kovalam/Varkala|Munnar/Wayanad|Kochi Metro/Water Metro|Bus stand/Railway station|Airport/Seaport|Ferry/Speedboat|Scooter/Bike|Cycle/Auto rickshaw|Ticket/Boarding pass|Window seat/Aisle seat
|Onasadya/Wedding feast|Vishukkani/Vishukkaineettam|Pookkalam/Rangoli|Kummattikali/Pulikali|Kathakali/Mohiniyattam|Chenda/Maddalam|Flute/Nadaswaram|Temple bell/Church bell|Fireworks/Sparklers|Boat race/Tug of war
|Christmas star/Fairy lights|Crib/Dollhouse|Santa/Secret Santa|Sleigh/Sled|Reindeer/Deer|Carol/Choir|Ribbon/Tinsel|Gift box/Hamper|Snowball/Ice cube|Candle/Lantern
|Cinema/Theatre stage|Director/Producer|Hero/Villain|Trailer/Teaser|Interval/Ad break|Subtitles/Dubbing|Dance rehearsal/Audition|Microphone/Speaker|Selfie/Portrait|Reel/Short film
|Cricket/Football|Badminton/Tennis|Chess/Carrom|Goalkeeper/Wicketkeeper|Referee/Umpire|Stadium/Playground|Raincoat/Umbrella|Mundu/Lungi|Sari/Set mundu|Bangle/Bracelet
|Steel tiffin/Lunch bag|Pressure cooker/Rice cooker|Uruli/Kadai|Mixer/Grinder|Coconut scraper/Grater|Ladle/Spatula|Fridge/Freezer|Water bottle/Flask|Kerala bakery/Tea shop|Hotel/Homestay
|School bus/College bus|Principal/Teacher|Exam/Quiz|Homework/Project|Library/Bookshop|Pen/Pencil|Chalk/Marker|Backpack/Suitcase|Alarm clock/Doorbell|Charger/Power bank
|WhatsApp group/Family call|Emoji/Sticker|Voice note/Podcast|Video call/Live stream|Password/PIN|Wi-Fi/Mobile data|Flashlight/Camera flash|Mouse/Touchpad|Laptop/Tablet|Calendar/Diary
`).map((pair) => pair.replace("/", "|")),
);
decks[5].push(
  ...list(`
bring a suitcase for a one-night trip|order porotta for the entire table|pack pickle for a trip abroad|find a relative at a random airport|start a singalong in a traffic jam|find a shortcut that takes twice as long|ask the driver to stop for pazham pori|miss the train while buying chaya|turn a day trip into a vlog|sleep through the best view in Munnar
|take home every hotel toiletry|make a spreadsheet for a beach trip|learn the bus conductor’s whole life story|become friends with the tour guide|volunteer to drive and forget the keys|finish the road snacks before leaving town|spot an elephant before the guide|stay on the houseboat for the food|wear sunglasses in the rain|order Kerala meals in Paris
|keep a spare mundu in the car|win a pookkalam contest with five flowers|hide the last pappadam|ask for a third helping of payasam|eat sadya in reverse order|turn a wedding into a dance battle|know the whole family tree|get mistaken for the official photographer|win vadamvali with pure shouting|bring a measuring tape to cut the cake
|trade their Secret Santa gift in five minutes|wrap a tiny gift in ten boxes|make a star from leftover cardboard|wear a Santa hat into February|eat the icing and leave the cake|turn fairy lights into a permanent fixture|get chased by a dog while singing carols|forget where the gifts are hidden|rehearse a surprise until everyone finds out|make a Christmas tree out of coconuts
|recognise a film from a doorbell sound|predict the twist before the title appears|cry at a shampoo ad|bring their own popcorn seasoning|be cast as a comic villain|write a film about this group|talk during the most suspenseful scene|watch the same film ten times in a week|copy a dance step after seeing it once|accidentally spoil the ending
|send a voice note longer than a podcast|reply to a message three weeks later|have a meme for every situation|join a video call from a wedding|change the group name at midnight|start a poll to decide what to order|have 200 unread messages by breakfast|record a reel in a lift|lose their phone while holding it|send a sticker to the wrong group
|turn leftovers into a five-star meal|make instant noodles without reading the packet|carry emergency banana chips|insist their amma makes the best biriyani|start a debate over the best biriyani in Kerala|add chilli to everything|steal fries after saying they are full|take photos until everyone’s food is cold|find a chaya kada open at 3 am|open a restaurant with just one dish
|bring a cricket bat to a picnic|argue with the umpire during a friendly match|celebrate before scoring the goal|win musical chairs in slow motion|turn carrom into a serious tournament|take a board game rulebook on holiday|teach a grandparent to play video games|win a race in slippers|give commentary during a power cut|keep score on a banana leaf
|adopt every stray cat on the street|rescue a lizard from a nervous crowd|water a plastic plant for a month|talk to their scooter before starting it|name every coconut tree in the garden|fix a fan with a hair clip|paint a wall the wrong colour|buy a treadmill to dry clothes|collect every shopping bag ever made|sleep through a chenda melam
|start a business during a tea break|turn a tiny story into a three-part series|memorise everyone’s birthday|show up a day early for the party|give the longest thank-you speech|find a bargain in a fixed-price shop|become the unofficial neighbourhood newsreader|get promoted on their first day|win an argument with just one eyebrow|plan next Christmas before this one ends
`).map((line) => "Who would " + line + "?"),
);

decks[6].push(
  ...list(`
Santa stuck in a chimney|A crab carrying a star|A Christmas tree on a raft|A snowman melting in Kochi|An elf peeling a banana|A sleigh pulled by ducks|A reindeer in a hammock|A gingerbread man on a swing|A gift with butterfly wings|A candle wearing a crown
|A shark sipping coconut water|A whale in a bathtub|A frog holding a fishing rod|A turtle surfing a wave|A prawn lifting weights|A jellyfish with a moustache|A dolphin playing a flute|An octopus tying shoelaces|A seahorse with a backpack|A fish riding a bus
|A coconut tree full of shoes|A pineapple playing guitar|A mango wearing headphones|A banana on roller skates|A jackfruit in a cradle|A watermelon boat|A lemon with boxing gloves|A chilli breathing fire|An onion crying into a bucket|A carrot driving a tractor
|A monkey at a tea stall|A goat flying a kite|A cow doing yoga|A chicken on a skateboard|A cat painting a wall|A dog with a school bag|A donkey blowing bubbles|A rabbit playing football|A duck baking a cake|A pig brushing its teeth
|A tiger with a flower crown|An elephant flying a plane|A peacock in gumboots|A lion ironing a shirt|A snake in a sock|A giraffe under a tiny umbrella|A bear selling balloons|A crocodile playing chess|A squirrel carrying a suitcase|A bat hanging from a fan
|A train made of cakes|A bicycle with square wheels|A helicopter carrying a coconut|A bus crossing a rainbow|A rocket shaped like a fish|An auto with wings|A boat on a mountain|A tractor in a swimming pool|A scooter made of bananas|A car with a giant bow
|An astronaut eating dosa|A chef surfing on a banana leaf|A drummer in a canoe|A dancer balancing a pot|A clown selling umbrellas|A king washing dishes|A queen riding a bicycle|A pirate looking for slippers|A wizard making chaya|A robot sweeping the floor
|A teapot pouring stars|A cup with legs|A dosa on a parachute|A tower of idlis|A pappadam umbrella|A mountain of rice|A dancing ice cream cone|A sandwich with eyes|A birthday cake on fire|A pizza shaped like a heart
|A sun wearing a raincoat|A cloud raining fish|A moon playing a violin|A star sleeping on a pillow|A rainbow inside a bottle|A smiling volcano|A floating lighthouse|A waterfall of coins|An island shaped like a foot|A tree growing light bulbs
|A slipper with a steering wheel|A clock with a beard|A phone in a frying pan|A chair climbing stairs|A pencil wearing a tie|A book riding a horse|A shoe full of flowers|A kite stuck on a roof|A broom playing hockey|A mirror taking a selfie
`),
);

decks[2].push(
  ...list(`
A first look across a crowded bus|A secret crush in tuition class|Two friends falling in love|A wedding entrance|A proposal on a beach|A long-distance phone call|A love letter gone missing|A couple making up after a fight|A wedding anniversary|Meeting an old flame
|The first monsoon shower|A misty morning in Munnar|A boat ride through the backwaters|A walk along a river|A moonlit terrace|A sunset at the beach|A garden in bloom|A bird calling at dawn|A storm outside the window|A night under the stars
|A friends’ road trip|Missing the last bus|A surprise visit home|A train pulling away|A late-night drive|Leaving Kerala for work|Getting lost in Kochi|A bike ride up a hill|An airport farewell|A journey back to childhood
|First day of college|Last day of school|An unexpected exam result|A hostel room dance party|The annual day stage|A school reunion|Bunking class with friends|A college arts festival|Walking into the canteen|A sports day victory
|Putting a baby to sleep|Missing amma’s cooking|A reunion with a sibling|A grandparent telling stories|A father’s advice|A childhood best friend|The whole family dancing|An old family photograph|A birthday surprise|A childhood game
|Onam celebrations|A Christmas carol visit|Lighting festival lamps|A boat race start|A temple festival procession|A village fair|A wedding eve dance|A New Year countdown|Decorating the Christmas tree|Waiting for Vishukkaineettam
|A hero stepping out of an auto|A villain making an entrance|A chase through a market|Training for the final match|A detective discovering a clue|A ghost appearing in a mirror|A comic misunderstanding|A slow-motion walk|The hero returning after years|A surprise ending
|Being happily single|Getting over a breakup|Feeling homesick|Celebrating a small win|Finding courage to try again|An apology to a friend|Dancing away a bad mood|Waiting for good news|Waking from a beautiful dream|Laughing until you cry
|A song that mentions a flower|A song with a person’s name|A song mentioning a colour|A song with a question in it|A song about eyes|A song that mentions the sea|A song mentioning a number|A song about sleep|A song with a food reference|A song mentioning a place
|A duet you can sing solo|A song with a whistled hook|A classic from before 1990|A song from a Malayalam comedy|A song featuring children’s voices|A song from a recent Malayalam film|A song with a rap verse|A song with a folk rhythm|A song with a repeated word|A song the whole room can clap to
`),
);
decks[4].push(
  ...rows(`
What does Mazha mean in English?|Rain|Wind|Sunlight|Cloud
Which Malayalam word means sea?|Kadal|Puzha|Kulam|Kaadu
What would you see in a Kannadi?|Your reflection|The time|Your weight|The temperature
Which of these means butterfly?|Poombatta|Kuruvi|Thumbi|Kakka
What is a Poocha?|Cat|Dog|Rabbit|Horse
What does Nanni express?|Thanks|Surprise|A warning|An invitation
Which Malayalam word means sky?|Aakasham|Bhoomi|Maram|Vazhi
What does a Kuda keep off you in a downpour?|Rain|Dust|Noise|Smoke
Which number is Anchu?|5|3|7|9
What does Naale mean?|Tomorrow|Yesterday|Today|Tonight
Which of these is a fruit in Malayalam?|Maanga|Meen|Mutta|Uppu
Which word would you use for a book?|Pusthakam|Vathil|Kuppi|Thuni
What is the English name for Aana?|Elephant|Lion|Tiger|Bear
Which of these means school?|Pallikkoodam|Veedu|Kada|Thottam
What are you asking for if you order a glass of vellam?|Water|Milk|Coffee|Honey
Which word means moon?|Chandran|Sooryan|Nakshathram|Megham
Which Malayalam word means ear?|Chevi|Kannu|Mookku|Kai
What do you call a flower in Malayalam?|Poovu|Ila|Veru|Kaaya
Which of these means a little child?|Kutti|Appooppan|Ammumma|Chettan
What is a Kasera?|Chair|Window|Cupboard|Mirror
Which sea borders Kerala to the west?|Arabian Sea|Red Sea|Black Sea|Andaman Sea
What is the capital of Kerala?|Thiruvananthapuram|Kochi|Kannur|Palakkad
Which of these states shares a land border with Kerala?|Karnataka|Odisha|Goa|Telangana
In which city would you find Fort Kochi?|Kochi|Kollam|Kannur|Kottayam
Which mountain range runs along eastern Kerala?|Western Ghats|Aravalli|Himalayas|Eastern Ghats
Which of these is a hill station in Kerala?|Munnar|Kovalam|Marari|Cherai
Which Kerala city was historically known as Calicut?|Kozhikode|Kochi|Kollam|Kannur
Which of these is an island group off Kerala’s west coast?|Lakshadweep|Andaman Islands|Nicobar Islands|Sundarbans
Which state lies immediately east of most of Kerala?|Tamil Nadu|Gujarat|Odisha|Punjab
What is the Malayalam name for Kerala?|Keralam|Tamizhagam|Bharatham|Hindusthan
What is traditionally laid out to serve a Kerala sadya?|Banana leaf|Coconut shell|Bamboo basket|Clay pot
Which fruit gives chakka pradhaman its name?|Jackfruit|Mango|Papaya|Pineapple
Which of these is usually steamed in a cylindrical mould?|Puttu|Parotta|Unniyappam|Vada
What is the main ingredient of meen curry?|Fish|Chicken|Potato|Egg
What are kappa and meen curry usually made with?|Tapioca and fish|Rice and lentils|Yam and chicken|Wheat and egg
Which of these is typically a sweet course?|Payasam|Avial|Rasam|Kaalan
What is grated into a traditional coconut chutney?|Coconut flesh|Coconut shell|Palm bark|Banana stem
Which spice gives many curries a bright yellow colour?|Turmeric|Clove|Cinnamon|Black pepper
Which dish looks like nests of thin rice noodles?|Idiyappam|Vada|Puttu|Uttapam
What is naranga vellam commonly flavoured with?|Lemon or lime|Grape|Papaya|Guava
Which festival is associated with King Mahabali?|Onam|Vishu|Christmas|Eid
What do you arrange to make a pookkalam?|Flowers|Coins|Candles|Shells
Which festival is marked by a kani on the first morning of Medam?|Vishu|Onam|Deepavali|Easter
What is a vallam kali?|Boat race|Foot race|Dance duel|Singing contest
Which animal inspires Pulikali costumes?|Tiger|Horse|Peacock|Elephant
Which of these is a classical dance drama of Kerala?|Kathakali|Bhangra|Garba|Ghoomar
What is traditionally given as Vishukkaineettam?|Money|A boat|A lamp|A book
Which of these is usually worn around the waist?|Mundu|Bangle|Necklace|Spectacles
What do you pull in vadamvali?|Rope|Bow|Cart|Fishing net
Which of these is a percussion instrument?|Mridangam|Flute|Violin|Sitar
Which month contains Christmas Day?|December|November|January|October
How many days are in December?|31|30|29|28
What date is Christmas Eve?|24 December|23 December|25 December|26 December
In the carol, what is given on the first day of Christmas?|A partridge in a pear tree|Two turtle doves|Five gold rings|Three French hens
Which reindeer is famous for a red nose?|Rudolph|Dasher|Comet|Dancer
What usually hangs above a fireplace to hold small gifts?|Stocking|Wreath|Bell|Candle
Which of these is a Christmas carol?|Silent Night|Happy Birthday|Auld Lang Syne|Twinkle Twinkle Little Star
Which plant is associated with a Christmas kiss?|Mistletoe|Bamboo|Jasmine|Banana
Which town is the traditional setting of the Nativity?|Bethlehem|Rome|Athens|Cairo
Which shape is a classic candy cane?|Hook|Triangle|Circle|Square
Which planet is called the Red Planet?|Mars|Jupiter|Venus|Mercury
What gas do plants absorb for photosynthesis?|Carbon dioxide|Oxygen|Helium|Hydrogen
Which is the largest ocean on Earth?|Pacific|Atlantic|Indian|Arctic
How many legs does a spider have?|8|6|10|12
What is the chemical formula for water?|H2O|CO2|O2|NaCl
Which creature is a mammal?|Dolphin|Shark|Octopus|Tuna
Which organ pumps blood around the body?|Heart|Liver|Brain|Lung
How many colours are traditionally counted in a rainbow?|7|5|6|8
Which of these is a natural satellite of Earth?|Moon|Mars|Sun|Venus
Which part of a plant usually absorbs water from soil?|Roots|Flowers|Fruit|Seeds
How many legal balls are in a standard cricket over?|6|5|7|8
How many rings are on the Olympic flag?|5|4|6|7
Which game uses a shuttlecock?|Badminton|Tennis|Squash|Table tennis
How many squares are on a standard chessboard?|64|48|72|81
In football, what colour card sends a player off?|Red|Yellow|Green|Blue
What do you strike with a striker in carrom?|Carrom men|Shuttlecocks|Marbles|Dice
What is a score of zero called in tennis?|Love|Duck|Nil run|Bye
In which sport would you score a six by clearing the boundary on the full?|Cricket|Football|Hockey|Kabaddi
Which chess piece moves in an L shape?|Knight|Bishop|Queen|Rook
How many players per side start on court in indoor volleyball?|6|5|7|9
Which Indian city is home to the Gateway of India?|Mumbai|Delhi|Chennai|Hyderabad
Which country has Tokyo as its capital?|Japan|China|Thailand|Vietnam
Which city is famous for the Eiffel Tower?|Paris|London|Berlin|Madrid
Which Indian city is home to the Taj Mahal?|Agra|Jaipur|Lucknow|Bhopal
What currency is used in India?|Rupee|Yen|Dollar|Pound
Which country has the shape of a boot on a map of Europe?|Italy|Greece|France|Portugal
Which continent contains the Sahara Desert?|Africa|Asia|Australia|Europe
Which of these is the largest continent by land area?|Asia|Africa|Europe|South America
Which direction is opposite to southwest?|Northeast|Northwest|Southeast|West
Which of these is a neighbouring island nation south of India?|Sri Lanka|Nepal|Bhutan|Myanmar
A dozen achappams are shared equally among four people. How many each?|3|2|4|6
A movie starts at 6 pm and lasts 150 minutes. When does it end?|8.30 pm|7.30 pm|8 pm|9 pm
Two autos have how many wheels in total, excluding spares?|6|4|8|10
Three teas cost 15 rupees each. What change comes from 100 rupees?|55 rupees|45 rupees|65 rupees|75 rupees
A cake is cut into eight equal slices. What fraction is two slices?|One quarter|One half|One eighth|One third
If today is Friday, what day is it in ten days?|Monday|Tuesday|Sunday|Wednesday
How many minutes are in a quarter of an hour?|15|20|25|30
If you pass the person in second place in a race, where are you?|Second|First|Third|Last
Which is heavier, one kilo of rice or one kilo of cotton?|They weigh the same|Rice|Cotton|Depends on the bag colour
A bus leaves every 20 minutes from 9 am. When is the fourth departure including 9 am?|10 am|9.40 am|10.20 am|10.40 am
`),
);
const cross = (a, b, make) => a.flatMap((x) => b.map((y) => make(x, y)));
const locations = list(
  "the Fort Kochi ferry terminal|a Munnar tea estate|a Kozhikode beach stall|the school Christmas fair|a wedding hall in Kottayam|an Alappuzha houseboat|the Thrissur festival grounds|a Wayanad homestay|a Varkala cliff café|the Kochi Metro station|a Kannur cricket ground|a film set in Palakkad",
);
decks[0] = cross(
  locations,
  rows(`
The prize envelope vanished|What did you spend money on today?
A gold chain disappeared|Who asked you to hold their bag?
The last plum cake went missing|What did you have for tea?
Someone took the raffle tickets|Which number did you pick and why?
The photographer’s camera is gone|What was the last photo you saw?
A suitcase was swapped|Describe what was inside your bag.
Someone stole the sound system remote|Which song was playing when the music stopped?
The treasurer’s phone vanished|Who did you last call?
The keys to the catering van are missing|How did you get here?
Someone walked off with the trophy|Who deserved to win it?
`),
  (where, [incident, question]) => ({
    where,
    question,
    text: incident + " at " + where + ". " + question,
  }),
);

decks[10] = cross(
  locations,
  rows(`
The lights went out|What could you hear in the dark?
A warning appeared on a noticeboard|Who read it to you?
A stranger left a red scarf behind|Who did you see wearing it?
Everyone received the same mysterious message|What was your reply?
A locked box turned up under a chair|What do you think is inside?
Someone rang a bell at midnight|Who was still awake?
A witness left a torn photograph|Who is missing from the picture?
The security guard quit without warning|Who should stand watch tonight?
A secret meeting ended just before dawn|Why were you up so early?
A trail of muddy footprints appeared|Where did you leave your shoes?
`),
  (where, [incident, question]) => ({
    where,
    question,
    text: incident + " at " + where + ". " + question,
  }),
);

const colors = ["Red", "Gold", "Blue", "Green"];
const numbers = Array.from({ length: 10 }, (_, i) => i);
const pairs = numbers.flatMap((a) => numbers.slice(a + 1).map((b) => [a, b]));
decks[7] = cross(colors, pairs, (color, digits) => ({ color, digits }));
const categories = rows(`
Animal|Thing
Animal|Food
Animal|Job
Food|Thing
Food|Job
Action|Thing
Action|Food
Job|Action
`);
decks[8] = cross(decks[8], categories, (letter, pair) => ({
  letter,
  fields: ["Name", "Place", ...pair],
}));
const lineNames = Array.from(
  { length: 10 },
  (_, i) => (i % 2 ? "Column " : "Row ") + (1 + Math.floor(i / 2)),
).concat(["Diagonal ↘", "Diagonal ↙"]);
decks[9] = [];
for (let i = 0; i < 10; i++)
  for (let j = i + 1; j < 11; j++)
    for (let k = j + 1; k < 12; k++) {
      const targets = [i, j, k];
      decks[9].push({
        targets,
        label: targets.map((x) => lineNames[x]).join(" · "),
      });
    }
module.exports = decks;
