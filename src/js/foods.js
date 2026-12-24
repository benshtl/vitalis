/* VITALIS – Lebensmittel. Richtwerte je 100 g bzw. 100 ml essbarer Anteil, gerundet aus üblichen Nährwerttabellen.
   Zeile: id, Name, Kategorie, kcal, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe,
          Eisen mg, Calcium mg, Magnesium mg, Kalium mg, Zink mg, Vit. C mg, Vit. D µg, B12 µg,
          Portion g, Portionsname, Ernährungsform (v vegan, o vegetarisch, f Fisch, m Fleisch), Allergene
   Allergene: g Gluten, m Milch, e Ei, n Schalenfrüchte, p Erdnuss, s Soja, f Fisch/Krebstiere, k Sesam */
(() => {
V.FOOD_CATS = { obst: 'Obst', gem: 'Gemüse', getr: 'Getreide & Beilagen', huel: 'Hülsenfrüchte & Tofu', milch: 'Milch & Ei', fleisch: 'Fleisch & Fisch', nuss: 'Nüsse, Samen & Öle', vorrat: 'Vorrat & Gewürze', snack: 'Snacks & Süßes', drink: 'Getränke', sport: 'Sportnahrung' };
V.MICROS = [ // Referenzwerte Erwachsene [Männer, Frauen], DGE/ÖGE, gerundet
  ['fe', 'Eisen', 'mg', 11, 16], ['ca', 'Calcium', 'mg', 1000, 1000], ['mg', 'Magnesium', 'mg', 350, 300], ['k', 'Kalium', 'mg', 4000, 4000],
  ['zn', 'Zink', 'mg', 14, 8], ['vc', 'Vitamin C', 'mg', 110, 95], ['vd', 'Vitamin D', 'µg', 20, 20], ['b12', 'Vitamin B12', 'µg', 4, 4],
];
const T = `
apfel|Apfel|obst|54|0.3|11.4|0.4|2|0.2|6|6|119|0.1|12|0|0|150|Stück|v|
banane|Banane|obst|93|1.2|20|0.2|2|0.4|7|30|367|0.2|11|0|0|120|Stück|v|
beeren|Beerenmix (TK)|obst|46|1|7.6|0.5|4.5|0.7|22|15|140|0.2|30|0|0|125|Portion|v|
blaubeeren|Heidelbeeren|obst|42|0.6|7.4|0.6|4.9|0.7|10|2|78|0.1|22|0|0|125|Schale|v|
erdbeeren|Erdbeeren|obst|32|0.8|5.5|0.4|2|0.6|21|13|161|0.3|60|0|0|150|Portion|v|
himbeeren|Himbeeren|obst|34|1.3|4.8|0.3|6.7|1|40|30|200|0.4|25|0|0|125|Schale|v|
kiwi|Kiwi|obst|61|1|10.8|0.6|3|0.8|38|24|315|0.1|46|0|0|75|Stück|v|
orange|Orange|obst|47|1|8.3|0.2|2.2|0.1|42|14|177|0.1|50|0|0|160|Stück|v|
mango|Mango|obst|62|0.6|13|0.4|1.7|0.4|12|18|170|0.1|37|0|0|150|Portion|v|
birne|Birne|obst|55|0.5|12.4|0.3|3.3|0.3|10|8|126|0.2|5|0|0|160|Stück|v|
trauben|Weintrauben|obst|70|0.7|15.6|0.3|1.5|0.5|18|9|192|0.1|4|0|0|125|Portion|v|
zitrone|Zitrone|obst|39|0.7|3.2|0.6|1.3|0.5|11|28|149|0.1|51|0|0|60|Stück|v|
datteln|Datteln, getrocknet|obst|282|2|65|0.5|9|1.9|63|50|650|0.4|3|0|0|24|3 Stück|v|
rosinen|Rosinen|obst|299|2.5|68|0.6|5.2|2.3|80|41|782|0.2|1|0|0|30|Handvoll|v|
avocado|Avocado|gem|160|2|1.8|14.7|6.7|0.6|12|29|485|0.6|10|0|0|80|halbe Frucht|v|
tomate|Tomate|gem|18|1|2.6|0.2|1|0.3|9|11|237|0.2|19|0|0|80|Stück|v|
tomdose|Tomaten, stückig (Dose)|gem|24|1.2|3.9|0.2|1.2|0.8|22|12|215|0.2|12|0|0|200|halbe Dose|v|
gurke|Gurke|gem|13|0.6|1.8|0.2|0.5|0.2|16|8|165|0.2|8|0|0|100|Portion|v|
paprika|Paprika, rot|gem|37|1.3|6.4|0.5|3.6|0.6|8|12|260|0.2|140|0|0|150|Stück|v|
karotte|Karotte|gem|39|0.8|6.8|0.2|3.1|0.4|35|13|328|0.3|7|0|0|80|Stück|v|
brokkoli|Brokkoli|gem|34|3.8|2.7|0.2|3|0.8|58|22|256|0.5|94|0|0|200|Portion|v|
spinat|Spinat|gem|23|2.8|0.6|0.3|2.3|3.4|117|60|554|0.6|51|0|0|125|Portion|v|
zucchini|Zucchini|gem|19|1.6|2|0.4|1.1|0.8|25|18|177|0.3|18|0|0|200|Stück|v|
aubergine|Aubergine|gem|20|1.2|2.5|0.2|2.8|0.4|12|11|224|0.2|5|0|0|200|Portion|v|
blumenkohl|Blumenkohl|gem|28|2.4|2.3|0.3|2.9|0.5|22|14|328|0.3|64|0|0|200|Portion|v|
champignon|Champignons|gem|21|2.7|0.6|0.3|2|1.2|11|13|390|0.6|4|1.9|0|150|Portion|v|
zwiebel|Zwiebel|gem|32|1.2|4.9|0.3|1.4|0.2|22|10|162|0.2|7|0|0|80|Stück|v|
knoblauch|Knoblauch|gem|145|6|28|0.1|1.8|1.4|38|25|515|1|14|0|0|4|Zehe|v|
ingwer|Ingwer|gem|69|1.8|11|0.8|2|0.5|16|43|415|0.3|5|0|0|10|Stück|v|
suesskart|Süßkartoffel|gem|108|1.6|24|0.6|3.1|0.8|22|25|400|0.3|30|0|0|250|Stück|v|
kartoffel|Kartoffel|gem|76|2|15.6|0.1|1.2|0.7|6|20|379|0.3|17|0|0|250|Portion|v|
kuerbis|Hokkaido-Kürbis|gem|63|1.7|12.9|0.6|2.5|0.8|20|20|390|0.3|14|0|0|250|Portion|v|
feldsalat|Feldsalat|gem|18|1.8|0.7|0.4|1.8|2|35|13|421|0.5|35|0|0|50|Portion|v|
rucola|Rucola|gem|28|2.6|2.1|0.7|1.6|1.5|160|34|369|0.5|62|0|0|40|Portion|v|
salat|Blattsalat|gem|14|1.3|1.1|0.2|1.4|0.7|35|11|220|0.3|13|0|0|60|Portion|v|
erbsen|Erbsen (TK)|gem|82|6.6|10.7|0.5|5|1.5|24|30|230|0.8|22|0|0|150|Portion|v|
mais|Mais (Dose)|gem|84|2.9|15.7|1.2|2.5|0.6|4|22|190|0.5|5|0|0|140|Dose klein|v|
lauch|Lauch|gem|29|2.1|3.3|0.3|2.3|0.8|63|16|267|0.3|26|0|0|150|Stange|v|
rote|Rote Bete, gegart|gem|44|1.5|8.4|0.1|2.5|0.9|17|20|330|0.3|8|0|0|125|Portion|v|
oliven|Oliven|gem|143|1.3|1.5|14|2.5|1.8|90|19|55|0.2|0|0|0|30|Portion|v|
kohl|Pak Choi|gem|13|1.5|1.2|0.2|1|0.8|105|19|252|0.2|45|0|0|150|Portion|v|
hafer|Haferflocken|getr|368|13.5|58.7|7|10|4.4|43|130|397|3.6|0|0|0|60|Portion|v|g
granola|Granola ohne Zuckerzusatz|getr|430|11|52|17|9|3.6|50|110|380|2.6|0|0|0|45|Portion|v|gn
vkbrot|Vollkornbrot|getr|218|7.5|39|1.5|8|2|40|60|270|1.5|0|0|0|50|Scheibe|v|g
broetchen|Brötchen|getr|270|8.7|54|1.6|3|1.2|25|25|130|0.8|0|0|0|60|Stück|v|g
toast|Vollkorntoast|getr|248|9|41|3.5|6.5|2|50|60|230|1.5|0|0|0|30|Scheibe|v|g
wrap|Vollkorn-Tortilla|getr|300|8.5|48|7|6|2|60|50|210|1.2|0|0|0|62|Stück|v|g
reis|Basmatireis, roh|getr|349|7.8|77|0.8|1.4|0.8|10|30|110|1.2|0|0|0|75|Portion|v|
nudeln|Vollkornnudeln, roh|getr|348|13|64|2.5|9|3.8|40|110|390|3|0|0|0|100|Portion|v|g
pasta|Hartweizennudeln, roh|getr|359|12.5|71|1.5|3.5|1.5|22|53|230|1.4|0|0|0|100|Portion|v|g
reisnudeln|Reisnudeln, roh|getr|360|6.5|80|0.8|1.6|0.7|15|12|60|0.8|0|0|0|75|Portion|v|
quinoa|Quinoa, roh|getr|368|14|58|6|7|4.6|47|197|563|3.1|0|0|0|65|Portion|v|
bulgur|Bulgur, roh|getr|345|11|69|1.7|10|3.3|36|140|400|2.4|0|0|0|65|Portion|v|g
couscous|Couscous, roh|getr|360|12|72|1.2|5|1.3|22|44|170|0.9|0|0|0|65|Portion|v|g
risotto|Risottoreis, roh|getr|350|7|78|0.7|1|0.6|9|25|100|1.1|0|0|0|80|Portion|v|
gnocchi|Gnocchi|getr|165|4|34|0.6|2.2|0.6|10|14|180|0.3|3|0|0|200|Portion|o|ge
reiswaffel|Reiswaffel|getr|386|8|80|3|3.5|1.5|10|130|290|2.5|0|0|0|8|Stück|v|
mehl|Dinkelvollkornmehl|getr|340|14|60|2.7|10|4.2|25|130|400|3.4|0|0|0|30|2 EL|v|g
linsenr|Rote Linsen, roh|huel|335|25|50|2|11|7|40|70|710|3.6|2|0|0|75|Portion|v|
linsenb|Braune Linsen, gegart|huel|105|8.5|14|0.5|7|2.8|19|35|330|1.2|1|0|0|150|Portion|v|
kicher|Kichererbsen (Dose)|huel|125|7|16|2.6|6|2.2|45|35|190|1.1|1|0|0|130|halbe Dose|v|
kidney|Kidneybohnen (Dose)|huel|105|7.5|14|0.6|7|2|40|35|330|0.9|1|0|0|125|halbe Dose|v|
schwarzb|Schwarze Bohnen (Dose)|huel|110|7.6|14.5|0.6|7.5|2.1|35|50|340|1|0|0|0|125|halbe Dose|v|
weissb|Weiße Bohnen (Dose)|huel|100|7|13|0.6|6.5|2.4|60|45|390|1|0|0|0|125|halbe Dose|v|
edamame|Edamame, ohne Schale|huel|122|11|7|5.2|5|2.3|63|64|436|1.4|6|0|0|120|Portion|v|s
tofu|Tofu natur|huel|138|15|1.5|8|1|2.7|160|60|150|1.5|0|0|0|125|halber Block|v|s
raeuchertofu|Räuchertofu|huel|175|18|1.5|10.5|1.2|3|170|70|160|1.7|0|0|0|100|Portion|v|s
tempeh|Tempeh|huel|185|19|7|9|6|2.7|110|80|410|1.6|0|0|0.1|100|Portion|v|s
hummus|Hummus|huel|250|7.5|11|19|6|2.2|45|60|230|1.4|1|0|0|50|2 EL|v|k
milch|Milch 1,5\u00a0%|milch|47|3.4|4.9|1.5|0|0|120|12|155|0.4|1|0|0.4|200|Glas|o|m
haferdr|Haferdrink, mit Calcium|milch|43|0.8|7|1.3|0.8|0.2|120|6|40|0.1|0|0.8|0.4|200|Glas|v|g
sojadr|Sojadrink, mit Calcium|milch|39|3.4|1.5|1.9|0.6|0.4|120|17|140|0.3|0|0.8|0.4|200|Glas|v|s
quark|Magerquark|milch|67|12|4|0.2|0|0.1|92|10|110|0.5|0|0|1|250|Becher|o|m
skyr|Skyr natur|milch|63|11|4|0.2|0|0.1|150|12|160|0.5|0|0|0.8|200|Portion|o|m
joghurt|Joghurt 1,5\u00a0%|milch|51|4.1|5.5|1.5|0|0.1|130|13|180|0.5|1|0|0.4|150|Portion|o|m
griech|Griechischer Joghurt 2\u00a0%|milch|73|9.5|3.8|2|0|0.1|110|11|140|0.5|0|0|0.7|150|Portion|o|m
sojajog|Sojajoghurt natur|milch|52|4.5|2|2.4|1|0.5|120|18|150|0.4|0|0.8|0.4|150|Portion|v|s
huettenk|Hüttenkäse|milch|90|12.5|3|3.2|0|0.1|85|8|95|0.5|0|0|1|200|Becher|o|m
frischk|Frischkäse, leicht|milch|140|9|4.5|9.5|0|0.1|95|9|130|0.5|0|0.1|0.4|30|Portion|o|m
feta|Feta|milch|270|16|0.7|22.5|0|0.3|430|20|75|2.4|0|0.3|1.5|50|Portion|o|m
halloumi|Halloumi|milch|320|22|2|25|0|0.3|700|25|80|2.5|0|0.3|1|80|Portion|o|m
mozzarella|Mozzarella, leicht|milch|165|20|1.5|9|0|0.2|470|18|70|2.4|0|0.2|1.6|62|halbe Kugel|o|m
parmesan|Parmesan|milch|390|35|0.1|28|0|0.5|1180|43|120|4|0|0.5|2|15|EL|o|m
gouda|Gouda, jung|milch|356|24|0.1|29|0|0.3|820|29|100|3.9|0|0.7|1.7|30|Scheibe|o|m
ricotta|Ricotta|milch|150|9|3.5|11|0|0.3|250|12|110|0.9|0|0.1|0.5|60|Portion|o|m
ei|Ei|milch|137|12|0.8|9.7|0|1.8|51|11|140|1.3|0|2.9|1.6|60|Stück|o|e
butter|Butter|milch|741|0.7|0.6|83|0|0.1|15|3|20|0.2|0|1.2|0|10|TL|o|m
haehnchen|Hähnchenbrust|fleisch|108|23.5|0|1.2|0|0.7|6|28|320|0.7|0|0|0.4|150|Stück|m|
pute|Putenbrust|fleisch|107|24|0|1|0|1|11|27|330|1.8|0|0|0.5|150|Portion|m|
rind|Rinderhüfte, mager|fleisch|124|22|0|3.6|0|2.2|5|23|360|4|0|0|2|150|Portion|m|
rinderhack|Rinderhack, mager|fleisch|155|21|0|7.5|0|2.2|8|21|320|4.4|0|0|2|125|Portion|m|
lachs|Lachsfilet|fleisch|200|20|0|13.4|0|0.4|10|27|370|0.5|0|8|3|140|Filet|f|f
thunfisch|Thunfisch im eigenen Saft|fleisch|108|25|0|0.8|0|1|8|30|230|0.7|0|2|3|130|Dose|f|f
garnelen|Garnelen|fleisch|85|19|0.5|0.9|0|0.9|70|35|220|1.5|0|0.5|1.5|125|Portion|f|f
kabeljau|Kabeljau|fleisch|77|17.8|0|0.6|0|0.3|16|25|360|0.4|0|1.3|1|150|Filet|f|f
schinken|Kochschinken, mager|fleisch|108|20|1|2.6|0|0.8|8|22|320|2|0|0.3|0.6|30|2 Scheiben|m|
mandeln|Mandeln|nuss|600|24|5.7|53|11|4.1|252|220|835|2.6|0|0|0|25|Handvoll|v|n
walnuss|Walnüsse|nuss|690|15|10.6|65|6|2.5|87|129|544|2.7|3|0|0|25|Handvoll|v|n
cashew|Cashewkerne|nuss|573|18|27|44|5|6|37|260|600|5|0|0|0|25|Handvoll|v|n
erdnuss|Erdnüsse|nuss|594|26|11|48|11|1.8|41|160|700|2.8|0|0|0|25|Handvoll|v|p
erdnussm|Erdnussmus|nuss|610|26|12|50|7|1.9|45|170|690|3|0|0|0|20|EL|v|p
mandelm|Mandelmus|nuss|630|21|7|56|9|3.8|240|230|760|3|0|0|0|20|EL|v|n
tahin|Tahin (Sesammus)|nuss|620|21|11|54|9|7|420|350|450|6|0|0|0|15|EL|v|k
chia|Chiasamen|nuss|440|19|5|31|34|7.7|630|335|407|4.6|1|0|0|15|EL|v|
leinsamen|Leinsamen, geschrotet|nuss|488|22|7|37|23|6|230|350|730|5|0|0|0|12|EL|v|
kuerbisk|Kürbiskerne|nuss|565|30|9|46|7|8|45|400|800|7|1|0|0|15|EL|v|
sesam|Sesam|nuss|570|20|11|50|11|10|780|347|458|7.8|0|0|0|8|EL|v|k
kokos|Kokosraspel|nuss|660|6|7|62|16|3.5|22|90|600|1.5|1|0|0|10|EL|v|
kokosm|Kokosmilch, leicht|nuss|75|0.8|1.5|7|0.3|0.5|6|15|90|0.2|0|0|0|150|Portion|v|
olivenoel|Olivenöl|nuss|884|0|0|100|0|0.4|1|0|1|0|0|0|0|10|EL|v|
rapsoel|Rapsöl|nuss|884|0|0|100|0|0|1|0|1|0|0|0|0|10|EL|v|
leinoel|Leinöl|nuss|884|0|0|100|0|0|1|0|1|0|0|0|0|10|EL|v|
sesamoel|Sesamöl|nuss|884|0|0|100|0|0|1|0|1|0|0|0|0|5|TL|v|k
pesto|Pesto|nuss|420|5|6|42|2|1.4|180|40|250|1|2|0|0.2|25|Portion|o|mn
honig|Honig|vorrat|306|0.4|75|0|0|1.3|5|3|47|0.2|2|0|0|15|EL|o|
ahorn|Ahornsirup|vorrat|260|0|67|0|0|0.1|100|21|210|1.5|0|0|0|15|EL|v|
marmelade|Fruchtaufstrich|vorrat|240|0.5|58|0.2|1.2|0.3|12|6|70|0.1|6|0|0|20|EL|v|
kakao|Backkakao|vorrat|350|20|11|21|30|13|115|415|1920|8|0|0|0|8|EL|v|
sojasauce|Sojasauce|vorrat|60|8|6|0|0|1.5|20|45|250|0.5|0|0|0|15|EL|v|gs
currypaste|Currypaste|vorrat|120|2.5|12|6|5|3|60|35|300|0.5|8|0|0|15|EL|v|
tomatenmark|Tomatenmark|vorrat|100|5|16|0.5|3|3|40|50|1100|0.9|25|0|0|20|EL|v|
bruehe|Gemüsebrühe, zubereitet|vorrat|5|0.3|0.7|0.1|0|0.1|4|2|15|0|0|0|0|250|Tasse|v|
senf|Senf|vorrat|90|6|5|4.5|3|2|70|50|150|0.7|0|0|0|10|TL|v|
gewuerze|Kräuter & Gewürze|vorrat|250|10|35|6|20|20|800|200|1500|3|20|0|0|2|TL|v|
backp|Backpulver|vorrat|110|0|27|0|0|0|1000|3|5|0|0|0|0|4|TL|v|
whey|Proteinpulver (Molke)|sport|390|78|7|6|1|1|500|60|500|3|0|0|2|30|Portion|o|m
veganp|Proteinpulver, pflanzlich|sport|385|75|6|7|5|8|80|60|300|4|0|0|0|30|Portion|v|s
gel|Energie-Gel|sport|250|0|62|0|0|0|10|5|40|0|0|0|0|40|Stück|v|
isodrink|Sportgetränk, zubereitet|sport|24|0|6|0|0|0|8|4|15|0|0|0|0|500|Flasche|v|
riegel|Haferriegel|sport|410|8|60|13|7|3|40|80|300|1.8|0|0|0|50|Stück|v|gn
proteinr|Proteinriegel|sport|360|33|35|11|8|2|200|60|250|2|0|0|0.5|55|Stück|o|mns
schoko|Zartbitterschokolade 70\u00a0%|snack|580|8|35|43|11|11|60|180|700|3|0|0|0|20|2 Rippen|v|
kekse|Butterkeks|snack|440|8|73|12|3|1.5|40|25|150|0.7|0|0|0|25|5 Stück|o|gme
chips|Kartoffelchips|snack|535|6|50|34|4.5|1.5|25|60|1200|1|15|0|0|30|Portion|v|
eis|Vanilleeis|snack|190|3.5|22|10|0.3|0.1|120|13|160|0.5|1|0.2|0.4|75|Kugel|o|m
pizza|Pizza Margherita|snack|235|10|30|8|2|1|180|22|180|1.3|3|0.1|0.5|350|Stück|o|gm
pommes|Pommes frites|snack|290|3.5|36|14|3.5|0.8|12|28|550|0.4|8|0|0|150|Portion|v|
kaffee|Kaffee, schwarz|drink|2|0.1|0.3|0|0|0|2|3|49|0|0|0|0|200|Tasse|v|
osaft|Orangensaft|drink|43|0.7|9|0.2|0.2|0.2|11|11|180|0.1|42|0|0|200|Glas|v|
apfelschorle|Apfelsaftschorle|drink|25|0.1|5.8|0|0|0.1|10|5|60|0|1|0|0|300|Glas|v|
cola|Cola|drink|42|0|10.6|0|0|0|4|1|1|0|0|0|0|330|Dose|v|
bier|Bier, alkoholfrei|drink|26|0.4|5.5|0|0|0|4|8|50|0|0|0|0.1|500|Flasche|v|g
`;
const num = x => +x || 0;
V.FOODS = T.trim().split('\n').map(l => {
  const a = l.split('|');
  return { id: a[0], name: a[1], cat: a[2], kcal: num(a[3]), p: num(a[4]), c: num(a[5]), f: num(a[6]), fi: num(a[7]), fe: num(a[8]), ca: num(a[9]), mg: num(a[10]), k: num(a[11]), zn: num(a[12]), vc: num(a[13]), vd: num(a[14]), b12: num(a[15]), por: num(a[16]), porName: a[17], diet: a[18], al: a[19] || '' };
});
V.FOOD = Object.fromEntries(V.FOODS.map(f => [f.id, f]));
V.NKEYS = ['kcal', 'p', 'c', 'f', 'fi', 'fe', 'ca', 'mg', 'k', 'zn', 'vc', 'vd', 'b12'];
V.nSum = list => list.reduce((s, n) => { if (n) for (const k of V.NKEYS) s[k] += n[k] || 0; return s; }, Object.fromEntries(V.NKEYS.map(k => [k, 0])));
V.nOf = (food, g) => { const o = {}; for (const k of V.NKEYS) o[k] = Math.round((food[k] || 0) * g) / 100; return o; };
V.nScale = (n, x) => { const o = {}; for (const k of V.NKEYS) o[k] = Math.round((n[k] || 0) * x * 100) / 100; return o; };
V.ALLERGENS = { g: 'Gluten', m: 'Milch', e: 'Ei', n: 'Nüsse', p: 'Erdnuss', s: 'Soja', f: 'Fisch & Krebstiere', k: 'Sesam' };
V.DIETS = { omni: 'Alles', pesc: 'Pescetarisch', veg: 'Vegetarisch', vegan: 'Vegan' };
V.dietOk = (diet, foodDiet) => diet === 'vegan' ? foodDiet === 'v' : diet === 'veg' ? foodDiet === 'v' || foodDiet === 'o' : diet === 'pesc' ? foodDiet !== 'm' : true;
V.food = (st, id) => V.FOOD[id] || (st && (st.lib.foods || []).find(f => f.id === id)) || null;
})();
