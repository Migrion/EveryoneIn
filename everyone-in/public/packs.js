// Starter content. Hosts can edit all of it on the host page.
const PACKS = {
  iwas: {
    'Quick picks': `Red | Yellow | Blue
Rock | Paper | Scissors
Coffee | Tea | Water
Cat | Dog | Bird
Pizza | Burger | Pasta
Beach | Mountain | City
Summer | Winter
Train | Plane | Boat
Heads | Tails
Sun | Moon | Stars
Movie | Book | Music
Sweet | Salty | Spicy`,
  },
  quiz: {
    'General knowledge': `Which planet is closest to the Sun?
* Mercury
Venus
Mars
Earth

How many hearts does an octopus have?
One
Two
* Three
Eight

What is the main ingredient in hummus?
Lentils
* Chickpeas
Peanuts
White beans

How many strings does a standard violin have?
* Four
Five
Six
Eight

Which country gave the Statue of Liberty to the United States?
Italy
Spain
United Kingdom
* France

Which is the largest ocean?
Atlantic
* Pacific
Indian
Arctic

Which land animal runs the fastest?
Lion
Ostrich
* Cheetah
Horse

How many sides does a hexagon have?
Five
* Six
Seven
Eight`,
    'Philippines': `What is the national flower of the Philippines?
Gumamela
* Sampaguita
Rose
Orchid

Mayon Volcano is in which province?
* Albay
Batangas
Bohol
Cebu

What is ube?
Taro
Sweet potato
* Purple yam
Purple corn

The Chocolate Hills are in which province?
Palawan
* Bohol
Iloilo
Aklan

The first jeepneys were built from which vehicles?
* Military jeeps
School buses
Farm tractors
Taxis

What is the main taste of sinigang?
Sweet
Bitter
* Sour
Smoky

Boracay is in which province?
Palawan
Cebu
Siargao
* Aklan`,
  },
  poll: {
    'Easy starters': `Coffee | Tea
Beach | Mountains
Early bird | Night owl
Camera on | Camera off
Call | Text
Sweet | Salty
Window seat | Aisle seat
Plan everything | Go with the flow
Cook at home | Eat out
Never need sleep | Never need food`,
  },
  bingo: {
    'Zoom crowd': `Has a pet in the room
Is drinking coffee right now
Has worked from a café
Speaks three or more languages
Is wearing slippers
Has met someone famous
Can play an instrument
Was born in the same month as you
Has a plant on their desk
Has forgotten to unmute this week
Has lived in another country
Can cook a dish without a recipe
Is the eldest child
Has sung karaoke this year
Joined from outside the city
Has run a race
Reads before bed
Has more than two siblings
Is left-handed
Has a hidden talent
Prefers mornings
Has a tattoo
Has been on a boat this year
Still has a childhood toy`,
  },
  draw: {
    'Everyday things': `umbrella
karaoke
coffee
rainbow
volcano
birthday cake
bicycle
traffic
octopus
haircut
laptop
beach
rooster
airplane
sleeping
mango
basketball
thunderstorm
camping
robot`,
  },
};

// Pilipino category. Shown first in the set list.
const PINOY = {
  iwas: {
    'Piliang Pinoy': `Adobo | Sinigang | Kare-kare
Bato | Papel | Gunting
Jeepney | Tricycle | Bus
Taho | Fishball | Isaw
Luzon | Visayas | Mindanao
Tapsilog | Longsilog | Tocilog
Pula | Dilaw | Asul
Baguio | Boracay | Palawan
Mangga | Saging | Pinya
Umaga | Tanghali | Gabi
Halo-halo | Buko pandan | Leche flan
Tsinelas | Sapatos
Kalabaw | Kambing | Manok
Patis | Toyo | Suka
Videoke | Basketball | Tulog
Kuya | Ate | Bunso`,
  },
  quiz: {
    'Pagkaing Pinoy': `What gives kare-kare its thick sauce?
Coconut milk
* Peanuts
Tomatoes
Cheese

Sisig is most closely linked to which province?
* Pampanga
Ilocos Norte
Batangas
Leyte

Balut is the egg of which bird?
Chicken
Quail
* Duck
Turkey

Champorado is rice porridge cooked with what?
Ginger
* Chocolate
Ube
Corn

Laing is made from the leaves of which plant?
Malunggay
Kangkong
Banana
* Gabi

What makes Bicol Express creamy?
* Coconut milk
Butter
Evaporated milk
Peanut butter

What is the main taste of sinigang?
Sweet
Bitter
* Sour
Smoky

What is ube?
Taro
Sweet potato
* Purple yam
Purple corn`,
    'Kasaysayan at lugar': `Who wrote Noli Me Tangere?
Andres Bonifacio
* Jose Rizal
Apolinario Mabini
Emilio Aguinaldo

Philippine independence was declared on June 12 of which year?
1896
* 1898
1901
1946

Who led the fight against Magellan in Mactan?
* Lapulapu
Rajah Humabon
Diego Silang
Sultan Kudarat

What is the highest mountain in the Philippines?
Mount Pulag
Mayon Volcano
* Mount Apo
Mount Pinatubo

Which is the largest island in the Philippines?
Mindanao
Palawan
Samar
* Luzon

Which city is called the Summer Capital?
Tagaytay
* Baguio
Davao
Dumaguete

The Banaue Rice Terraces are in which province?
* Ifugao
Benguet
Kalinga
Quezon

The Puerto Princesa underground river is on which island?
Bohol
Mindoro
* Palawan
Panay

The Chocolate Hills are in which province?
Cebu
* Bohol
Iloilo
Aklan

Mayon Volcano is in which province?
* Albay
Batangas
Sorsogon
Quezon`,
    'Kulturang Pinoy': `When do the "ber months" start?
August
* September
November
December

How many dawn Masses make up Simbang Gabi?
Seven
Eight
* Nine
Twelve

What is a parol?
A rice cake
* A Christmas lantern
A folk dance
A straw hat

Tinikling dancers step between what?
* Bamboo poles
Candles
Coconut shells
Ropes

The Sinulog festival is held in which city?
Baguio
Davao
* Cebu
Kalibo

Lea Salonga won a Tony Award for which musical?
Les Misérables
* Miss Saigon
Cats
Hamilton

Manny Pacquiao won world titles in how many weight divisions?
Four
Six
* Eight
Ten

Hidilyn Diaz won Olympic gold in which sport?
Boxing
Gymnastics
Judo
* Weightlifting

Which band recorded "Ang Huling El Bimbo"?
* Eraserheads
Rivermaya
Parokya ni Edgar
Apo Hiking Society

The first jeepneys were built from which vehicles?
* Military jeeps
School buses
Farm tractors
Taxis`,
    'Salitang Pinoy': `Ano ang "bahaghari" sa Ingles?
Sunset
* Rainbow
Thunder
Cloud

Ano ang "paruparo" sa Ingles?
* Butterfly
Dragonfly
Bird
Bee

Ano ang "takipsilim"?
Madaling-araw
Tanghali
* Dapit-hapon
Hatinggabi

Ano ang "salumpuwit"?
Unan
* Upuan
Sapatos
Sinturon

What is "kilig"?
Feeling sleepy after a meal
* Butterflies from something romantic
Being shy around strangers
Missing your hometown

What is "gigil"?
* The urge to squeeze something cute
A loud laugh
A cold breeze
Feeling full

What is "pasalubong"?
A farewell party
A wedding dance
* A gift you bring home from a trip
A shortcut

Ano ang kasalungat ng "mabagal"?
Mabigat
* Mabilis
Matagal
Mahina`,
    'Bugtong': `Isang prinsesa, nakaupo sa tasa.
Mangga
* Kasoy
Bayabas
Niyog

Isang butil ng palay, sakop ang buong bahay.
* Ilaw
Bigas
Walis
Bubong

Maliit na bahay, puno ng mga patay.
Sementeryo
Kabaong
* Posporo
Aklat

Nagtago si Pedro, labas ang ulo.
Pagong
* Pako
Kandila
Susi

Bumili ako ng alipin, mataas pa sa akin.
Payong
Kabayo
* Sombrero
Hagdan

Dalawang batong itim, malayo ang nararating.
* Mata
Sapatos
Gulong
Tenga

Hayan na, hayan na, hindi mo pa nakikita.
Ulan
Multo
Oras
* Hangin`,
  },
  poll: {
    'Pinoy edition': `Adobo | Sinigang
Tapsilog | Longsilog
Jeepney | Tricycle
Baguio | Boracay
Taho | Fishball
Halo-halo | Mais con yelo
Videoke | Sayawan
Pandesal with kape | Champorado with tuyo
Lechon | Crispy pata
Maagang dumating | Filipino time
Simbang Gabi | Noche Buena
OPM | K-pop
Kamayan | Kutsara't tinidor
Puso | Isip`,
  },
  bingo: {
    'Pinoy crowd': `May alagang aso o pusa
Marunong mag-Bisaya
Marunong mag-Ilocano
Panganay sa pamilya
Bunso sa pamilya
May kamag-anak na OFW
Mahilig mag-videoke
Nakaakyat na ng bundok
Marunong magluto ng adobo
Hindi kumakain ng balut
Umiinom ng kape ngayon
Naka-tsinelas ngayon
Nakapunta na sa Boracay
Nakapunta na sa Baguio ngayong taon
Marunong sumayaw ng tinikling
May koleksyon ng ecobag
Naglalaro ng basketball
Nakakumpleto na ng Simbang Gabi
May palayaw na inuulit, tulad ng Jun-jun
Laging nauuna sa meeting
Nakatira malapit sa dagat
Marunong tumugtog ng gitara
May halaman sa mesa
Nakalimutang mag-unmute ngayong linggo`,
  },
  draw: {
    'Bagay na Pinoy': `jeepney
tricycle
halo-halo
parol
bahay kubo
kalabaw
balut
lechon
tsinelas
walis tambo
videoke
taho
sorbetero
tinikling
bulkan
palayok
bangka
salakot
sungka
barong`,
  },
};
delete PACKS.quiz['Philippines'];
for (const t in PINOY) PACKS[t] = { ...PINOY[t], ...PACKS[t] };

// Each tournament row is a title followed by four possible choices.
const CUP_BANK = {
  Filipino: `Filipino dishes|Adobo|Sinigang|Kare-kare|Tinola
Merienda|Turon|Taho|Banana cue|Puto
Beach trips|Boracay|Panglao|Siargao|El Nido
Pinoy breakfast|Tapsilog|Tocilog|Bangsilog|Longsilog
Street food|Isaw|Kwek-kwek|Fishball|Kikiam
Pinoy desserts|Leche flan|Halo-halo|Buko pandan|Maja blanca
Pancit|Canton|Bihon|Palabok|Malabon
Sawsawan|Toyo|Suka|Patis|Bagoong
Jeepney phrases|Para po|Bayad po|Makikisuyo|Sa tabi lang
Filipino games|Patintero|Tumbang preso|Sungka|Piko
Fiesta favorites|Lechon|Lumpia|Menudo|Caldereta
Bakery picks|Pandesal|Ensaymada|Spanish bread|Monay
Pinoy soup|Bulalo|Batchoy|Mami|Sopas
Kakanin|Suman|Biko|Kutsinta|Sapin-sapin
Filipino drinks|Sago’t gulaman|Calamansi juice|Buko juice|Salabat
Lutong gulay|Pinakbet|Laing|Gising-gising|Chopsuey
Pinoy fruits|Lanzones|Santol|Rambutan|Duhat
Sari-sari store|Chichirya|Soft drinks|Candy|Ice candy
OPM bands|Eraserheads|Rivermaya|Parokya ni Edgar|Ben&Ben
OPM singers|Regine Velasquez|Sarah Geronimo|KZ Tandingan|Gary Valenciano
Metro Manila cities|Makati|Pasig|Manila|Quezon City
Visayas trips|Cebu|Bohol|Siquijor|Guimaras
Mindanao trips|Davao|Camiguin|Bukidnon|Cagayan de Oro
Luzon trips|Baguio|Vigan|Tagaytay|Baler
Pinoy transport|Jeepney|Tricycle|Pedicab|UV Express
Filipino expressions|Naku|Grabe|Ayos|Hala
Pasalubong|Polvoron|Pastillas|Dried mangoes|Piaya
Christmas treats|Bibingka|Puto bumbong|Hamon|Queso de bola
Fiesta games|Pabitin|Palayok|Sack race|Agawang buko
Philippine festivals|Sinulog|Ati-Atihan|Panagbenga|Kadayawan
Traditional clothing|Barong|Terno|Baro’t saya|Malong
Pinoy superheroes|Darna|Lastikman|Captain Barbell|Panday
Philippine volcanoes|Mayon|Taal|Pinatubo|Kanlaon
Filipino values|Bayanihan|Malasakit|Sipag|Tiyaga
Pinoy party activities|Videoke|Parlor games|Kainan|Sayawan
Taho toppings|Arnibal|Sago|Strawberry syrup|Ube syrup
Halo-halo ingredients|Kaong|Nata de coco|Langka|Macapuno
Silog extras|Atsara|Kamatis|Itlog na maalat|Pipino
Pinoy seafood|Inihaw na pusit|Daing na bangus|Paksiw na isda|Kinilaw
Filipino snacks|Chicharon|Cornick|Boy Bawang|Ding Dong
Local fast food|Jollibee|Mang Inasal|Chowking|Greenwich
Filipino dances|Tinikling|Cariñosa|Singkil|Pandanggo sa Ilaw
Pinoy guilty pleasures|Extra rice|Unli gravy|Balat ng lechon|Tutong
Rainy day food|Champorado|Lugaw|Arroz caldo|Goto
Filipino nicknames|Bong|Nene|Jun|Bebang
Pinoy family|Kuya|Ate|Bunso|Pinsan
Filipino colors|Pula|Asul|Dilaw|Berde
Filipino animals|Kalabaw|Tarsier|Tamaraw|Agila
Filipino legends|Maria Makiling|Bernardo Carpio|Mariang Sinukuan|Juan Tamad
Pinoy school supplies|Pad paper|Mongol pencil|Crayons|Plastic envelope
Pinoy TV game shows|Game KNB?|Pinoy Henyo|Family Feud|Pera o Bayong
Pinoy chores|Magwalis|Maghugas|Maglaba|Magsaing`.split('\n'),
  General: `Colors|Red|Blue|Green|Yellow
Pets|Cat|Dog|Rabbit|Hamster
Drinks|Water|Tea|Coffee|Juice
Weekend plans|Movies|Hiking|Gaming|Karaoke
Fresh fruit|Mango|Banana|Apple|Orange
Pizza toppings|Pepperoni|Mushroom|Pineapple|Olives
Ice cream|Vanilla|Chocolate|Strawberry|Pistachio
Sports|Basketball|Tennis|Soccer|Volleyball
Superpowers|Flight|Invisibility|Teleportation|Super speed
Planets|Mercury|Venus|Mars|Saturn
Weather|Sunny|Cloudy|Rainy|Snowy
Seasons|Spring|Summer|Autumn|Winter
Social apps|Instagram|TikTok|Facebook|YouTube
Video call mishaps|On mute|Frozen screen|Echo|Wrong camera
Coffee orders|Latte|Espresso|Cappuccino|Mocha
Vacation spots|Beach|Mountains|City|Countryside
Ocean animals|Dolphin|Whale|Octopus|Shark
Safari animals|Lion|Elephant|Zebra|Giraffe
Musical instruments|Piano|Drums|Guitar|Violin
Music styles|Pop|Rock|Jazz|Hip-hop
Movie genres|Comedy|Action|Horror|Romance
Breakfast|Pancakes|Waffles|Toast|Cereal
Transport|Car|Train|Plane|Boat
Sweet treats|Brownie|Cookie|Cupcake|Donut
Pasta shapes|Penne|Fusilli|Spaghetti|Rigatoni
Time of day|Morning|Noon|Evening|Midnight
Shoes|Sneakers|Boots|Sandals|Slippers
Flowers|Rose|Tulip|Sunflower|Orchid
Shapes|Circle|Square|Triangle|Star
Board games|Chess|Checkers|Scrabble|Monopoly
School subjects|Math|Science|History|Art
Hobbies|Reading|Drawing|Gardening|Cooking
Dream jobs|Pilot|Chef|Astronaut|Actor
Theme park|Ferris wheel|Roller coaster|Carousel|Bumper cars
Camping gear|Tent|Flashlight|Compass|Sleeping bag
Kitchen tools|Whisk|Spatula|Tongs|Ladle
Sandwich fillings|Egg|Tuna|Cheese|Chicken
Tea flavors|Jasmine|Mint|Lemon|Peach
Berries|Blueberry|Raspberry|Blackberry|Cranberry
Sushi picks|Salmon|Tuna|Shrimp|Eel
Workout|Running|Cycling|Yoga|Swimming
Languages|French|Spanish|Japanese|Italian
European cities|Paris|Rome|Madrid|London
Asian cities|Tokyo|Seoul|Bangkok|Singapore
Accessories|Watch|Hat|Scarf|Sunglasses
Photography|Selfie|Landscape|Portrait|Food photo
Magic items|Wand|Flying carpet|Crystal ball|Magic mirror
Dinosaur picks|T. rex|Stegosaurus|Triceratops|Velociraptor
Birds|Owl|Eagle|Parrot|Penguin
Game night|Trivia|Charades|Bingo|Pictionary
Office essentials|Laptop|Notebook|Headphones|Coffee mug
Party snacks|Popcorn|Pretzels|Nachos|Chips`.split('\n')
};

function cupDeck(theme, randomize, used = []) {
  const names = new Set(used.map(s => s.trim().toLowerCase()));
  const pool = (CUP_BANK[theme] || CUP_BANK.Filipino.flatMap((row,i) => [row,CUP_BANK.General[i]]))
    .filter(line => !names.has(line.split('|')[0].toLowerCase()));
  if (randomize) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
  }
  return pool;
}

if (typeof module !== 'undefined') module.exports = { cupDeck };
