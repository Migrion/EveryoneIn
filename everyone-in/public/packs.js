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
