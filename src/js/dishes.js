/* VITALIS – Speisen für „Mahlzeit beschreiben“. Erzeugt mit tools/dishes.mjs, nicht von Hand ändern.
   Nährwerte: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. DOI 10.25826/Data20251217-134202-0,
   Lizenz CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Geändert: Auswahl, Alltagsnamen, gerundet, einzelne Gerichte aus BLS-Zutaten gemischt,
   Proteinpulver mit eigenem Richtwert.
   Gewichte je Stück und Portion sind übliche Größen und Annahmen von VITALIS, sie stammen nicht aus dem BLS.
   Zeile: Name | Namen im Alltag | kcal, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe, Alkohol je 100 g | g je Stück | übliche Anzahl | Portion g/ml, auch klein/normal/groß | Stückname | 1 = ml | g für „ein Stück“ von etwas Ganzem */
V.DISHES = `
Gänsekeule, gebraten|Gänsekeule;Gänseschenkel;Gänseoberkeule|203|25.6|0|11.1|0||210|1
Gänsebraten|Gänsebraten;Gans;Gänsebrust;Weihnachtsgans;Martinsgans|257|22.7|0|18.5|0||||250
Entenkeule, gebraten|Entenkeule;Entenschenkel|194|26|0|10|0||160|1
Entenbrust, gebraten|Entenbrust;Entenbrustfilet|206|27.4|0|10.8|0||180|1
Entenbraten|Entenbraten;Ente;Bauernente|203|27|0|10.6|0||||250
Halbe Ente|halbe Ente|203|27|0|10.6|0||400|1
Hähnchenkeule, gebraten|Hähnchenkeule;Hähnchenschenkel;Hühnerkeule;Hühnerschenkel;Hühnchenkeule;Hähnchenoberkeule;Chicken Leg|256|24.9|0|17.4|0||130|1
Hähnchenunterkeule|Hähnchenunterkeule;Hähnchenunterschenkel;Drumstick;Chicken Drumstick|174|24.4|0|8.5|0||60|3
Halbes Grillhähnchen|halbes Hähnchen;halber Broiler;halbes Hendl;halbes Grillhähnchen;halber Gockel;halbes Brathähnchen|257|24.2|0|17.8|0||300|1
Grillhähnchen|Grillhähnchen;Brathähnchen;Broiler;Goldbroiler;Hendl;Brathendl;Gockel|257|24.2|0|17.8|0||600|0.5
Hähnchenbrust, gebraten|Hähnchenbrust;Hähnchenbrustfilet;Hähnchenfilet;Hühnerbrust;Hühnerbrustfilet;Hühnerfilet;Hähnchensteak;Chicken Breast|145|30.7|0|2.4|0||150|1
Hähnchenfleisch, gebraten|Hähnchen;Hühnchen;Huhn;Hähnchenfleisch;Hühnerfleisch;Hähnchenstreifen;Chicken|156|27.5|0|5.1|0||||150
Hähnchenschnitzel, paniert|Hähnchenschnitzel;paniertes Hähnchen;Chicken Schnitzel|186|20.9|6.6|8.1|0.6||160|1
Chicken Nuggets|Chicken Nugget;Chicken Nuggets;Nuggets;Hähnchennuggets;Chicken McNuggets;Hähnchensticks|280|23.5|16.2|13.2|1.3||18|6
Chicken Wings|Chicken Wings;Chicken Wing;Hähnchenflügel;Hot Wings;Wings|226|24.8|0|14.1|0||25|8
Putenschnitzel, paniert|Putenschnitzel;Truthahnschnitzel|204|22.7|7.1|9.1|0.6||160|1
Putensteak|Putensteak;Putenbrust;Putenbrustfilet;Putenschnitzel natur;Putenstreifen;Putenfleisch|152|31.5|0|2.9|0||150|1
Geschnetzeltes, Geflügel|Putengeschnetzeltes;Hähnchengeschnetzeltes;Hühnergeschnetzeltes|139|17.6|1.3|6.7|0.1|0.4|||250
Putenbraten|Putenbraten;Pute;Truthahn;Truthahnbraten;Putenkeule;Putenrollbraten|221|29.6|0|11.3|0||||180
Hühnerfrikassee|Hühnerfrikassee;Frikassee|172|10.9|2.2|13.2|0.4||||300
Schweinebraten|Schweinebraten;Krustenbraten;Schweinsbraten;Rollbraten;Schweinerollbraten;Spießbraten;Braten;Bratenscheibe|264|27.2|0|17.2|0.1||80|2||Scheibe
Rinderbraten|Rinderbraten;Rinderschmorbraten;Schmorbraten;Roastbeef;Rostbraten;Zwiebelrostbraten|228|27.9|0|12.9|0||80|2||Scheibe
Sauerbraten mit Soße|Sauerbraten;Rheinischer Sauerbraten|158|16|6.1|6.6|0.9|1|||250
Rinderroulade mit Soße|Rinderroulade;Roulade;Schweineroulade;Fleischroulade|133|12|1.8|8.5|0.4||210|1
Kasseler|Kasseler;Kassler;Kasselerbraten;Kasslerbraten;Kassler Nacken|153|30|0|3.7|0||80|2||Scheibe
Schweinshaxe|Schweinshaxe;Haxe;Schweinshaxn;Haxn;Grillhaxe;Schäufele;Schweineschäufele|300|29.7|0|20.2|0||400|1
Eisbein, gekocht|Eisbein;Surhaxe|196|23|0.6|11.3|0||350|1
Schnitzel, paniert|Schnitzel;Schweineschnitzel;Schnitzel Wiener Art;paniertes Schnitzel;Riesenschnitzel|220|22.7|7.6|10.6|0.7||200|1
Wiener Schnitzel vom Kalb|Wiener Schnitzel;Kalbsschnitzel|192|18.7|9.5|8.5|0.8||180|1
Schnitzel mit Soße|Jägerschnitzel;Rahmschnitzel;Zigeunerschnitzel;Paprikaschnitzel;Champignonschnitzel;Schnitzel Jäger Art|118|18.1|2.5|3.8|0.8||||300
Cordon bleu|Cordon bleu|215|21.9|4.7|11.9|0.4||220|1
Kotelett, paniert|paniertes Kotelett;Kotelett paniert|296|24.1|6.3|19.2|0.5||180|1
Schweinekotelett|Kotelett;Schweinekotelett|230|26.9|0|13.6|0||150|1
Schweinesteak|Schweinesteak;Fleisch;Schweinefleisch;Schweinerückensteak;Minutensteak|175|26.5|0|7.7|0||150|1
Nackensteak, mariniert|Nackensteak;Kammsteak;Schwenkbraten;Schwenksteak;Grillsteak;Nackenkotelett;Grillfleisch;Rostbrätl;Rostbrätel|262|22.9|0.2|18.8|0.2||150|1
Rindersteak|Steak;Rindersteak;Rumpsteak;Entrecote;Ribeye;Rib Eye;Hüftsteak;T-Bone-Steak;Sirloin|180|28.7|0|7.3|0||200|1
Rinderfilet|Rinderfilet;Filetsteak;Filet Mignon;Rinderfiletsteak|180|25.9|0|8.5|0||180|1
Schweinefilet|Schweinefilet;Schweinemedaillon;Medaillon;Schweinelendchen;Lendchen;Schweinelende;Filet|129|28.6|0|1.6|0||60|3
Gulasch|Gulasch;Rindergulasch;Schweinegulasch;Ragout;Rinderragout|133|13.2|3|7.5|0.3||||300
Szegediner Gulasch|Szegediner Gulasch;Szegediner Krautgulasch;Krautgulasch|89|7.8|3.1|4.3|1.9|0.1|||350
Geschnetzeltes|Geschnetzeltes;Zürcher Geschnetzeltes;Rindergeschnetzeltes;Schweinegeschnetzeltes;Boeuf Stroganoff;Filet Stroganoff;Züricher Geschnetzeltes|171|27.5|1.5|5.9|0.1|0.2|||250
Rindfleisch, gekocht|Tafelspitz;Rindfleisch;Suppenfleisch|181|30.3|0|6.6|0||||160
Gyros|Gyros;Gyrosfleisch;Pfannengyros|230|24.4|0.5|14.5|0.3||||200
Schaschlik|Schaschlik;Fleischspieß;Grillspieß;~Spieß;Souvlaki;Souflaki;Schaschlikspieß;Raznjici|157|16.2|3.8|8.3|1.1||180|1
Cevapcici|Cevapcici;Cevapi|299|21.2|6|21.1|0.5||25|8
Frikadelle|Frikadelle;Bulette;Boulette;Fleischpflanzerl;Fleischpflanzl;Fleischküchle;Fleischklops;Klops;Hacksteak;Beefsteak;Gehacktesklops|269|18.7|4.5|19.5|0.5||100|1
Hackbällchen|Hackbällchen;Hackfleischbällchen;Köttbullar;Fleischbällchen;Meatballs|269|18.7|4.5|19.5|0.5||20|8
Hackbraten mit Soße|Hackbraten;Falscher Hase|210|13.5|5.8|14.6|0.7||||220
Hackfleisch, gebraten|Hackfleisch;Rinderhack;Rinderhackfleisch;!Hack;Gehacktes|333|27.1|0|24.9|0||||125
Königsberger Klopse|Königsberger Klopse;Klopse mit Kapernsoße|140|9.4|3.5|9.7|0.4||100||300
Kohlroulade|Kohlroulade;Krautwickel;Krautroulade;Kohlwickel|107|5.1|4|7.4|1.8||200|2
Gefüllte Paprika|gefüllte Paprika;gefüllte Paprikaschote|116|7.4|4|7.5|1.3||250|2
Leber, gebraten|Leber;Schweineleber;Rinderleber;Kalbsleber;Hühnerleber|165|22.5|4.3|6.5|0.2||150|1
Grützwurst|Grützwurst;Tote Oma;lose Wurst|187|13.1|4.3|12.9|0.9||||250
Wildbraten|Wildbraten;Hirschbraten;Rehbraten;Rehkeule;Rehrücken;Hirschkeule;Hirschrücken;Wildschweinbraten;Hasenbraten;Hasenkeule;Kaninchenbraten;Kaninchenkeule;Kaninchen;!Hase;!Reh;!Hirsch;Wildschwein|161|26.5|0.1|6.1|0||||180
Wildgulasch|Wildgulasch;Hirschgulasch;Rehgulasch;Wildschweingulasch;Wildragout;Hirschragout;Rehragout|129|16|3.1|5|1.8|0.6|||300
Lammkeule|Lammkeule;Lammbraten;Lamm;Lammfleisch;Lammhaxe;Lammrücken;Lammfilet|219|25.2|0|13.1|0||||180
Lammkotelett|Lammkotelett;Lammkarree|291|24|0|21.7|0||60|3
Schweinebauch, gebraten|Schweinebauch;Grillbauch;Bauchfleisch;Wammerl;Bauchscheibe|431|22.7|0|37.8|0||100|1||Scheibe
Rippchen|Spareribs;Rippchen;Schälrippchen;Schweinerippchen;Rippen;Leiterchen|296|19.2|0.6|24.1|0||50||250
Pulled Pork|Pulled Pork|197|26.8|5|7.6|0.3||||150
Grillteller|Grillteller;Balkanplatte;Grillplatte;gemischter Grillteller|204|22.8|0.1|12.5|0.1||||300
Bratwurst|Bratwurst;Rostbratwurst;Roster;Grillwurst;Thüringer Rostbratwurst;Thüringer Bratwurst|252|12.6|0.1|22.3|0.1||120|1
Nürnberger Rostbratwürstchen|!Nürnberger;Nürnberger Rostbratwürstchen;Nürnberger Würstchen;Nürnberger Rostbratwurst|252|12.6|0.1|22.3|0.1||25|6
Bratwurst im Brötchen|Bratwurst im Brötchen;Bratwurstbrötchen;Roster im Brötchen;Rostbratwurst im Brötchen;Bratwurstsemmel;Bratwurst in der Semmel|256|11.5|18.2|14.9|1.4||185|1
Currywurst|Currywurst|202|8.8|8.2|14.7|0.7||200|1
Currywurst mit Pommes|Currywurst mit Pommes;Currywurst Pommes;Pommes Currywurst;Currywurst und Pommes|217|6.6|17.4|13|1.4||||400
Bockwurst|Bockwurst;Knacker;Knackwurst;Krakauer;Brühwurst;Rindswurst|249|12.6|0|22.1|0.1||115|1
Wiener Würstchen|!Wiener;Wiener Würstchen;Würstchen;!Frankfurter;Frankfurter Würstchen;Saitenwürstchen;Saitenwürstle;Wienerle|289|12.9|0|26.2|0||50|2
Weißwurst|Weißwurst;Münchner Weißwurst|258|10.9|0.1|23.8|0.1||70|2
Käsekrainer|Käsekrainer;Käsewiener;Käsegriller;Käsewurst|236|19.7|0.1|17.4|0.1||100|1
Leberkäse|Leberkäse;Leberkäs;Fleischkäse;Fleischkäs|293|13.6|0.2|26.4|0.1||130|1||Scheibe
Leberkäsebrötchen|Leberkäsebrötchen;Leberkäsbrötchen;Leberkässemmel;Leberkäsesemmel;Fleischkäsebrötchen;Leberkäse im Brötchen;Leberkäs im Brötchen;Leberkäsweckle|282|13.8|18.4|16.6|1.2||200|1
Hotdog|Hotdog;Hot Dog|231|9.6|17.2|13.3|1.7||150|1
Sülze|Sülze;Tellersülze|113|23.5|0.1|2.1|0||||150
Grünkohl mit Mettwurst|Grünkohl mit Mettwurst;Grünkohl mit Pinkel;Grünkohl mit Kochwurst|141|6.6|2.7|10.6|4.2||||450
Salami|Salami;Salamischeibe|374|23.5|0|30.9|0||8|4||Scheibe
Kochschinken|Schinken;Kochschinken;gekochter Schinken;Hinterschinken;Putenbrustaufschnitt|130|22.5|0.7|3.7|0||25|2||Scheibe
Rohschinken|Rohschinken;roher Schinken;Räucherschinken;Schwarzwälder Schinken;Parmaschinken;Serrano;Serranoschinken;Prosciutto|270|24.1|0.1|18.9|0||12|4||Scheibe
Aufschnitt|Aufschnitt;Wurst;Wurstaufschnitt;Jagdwurst;Fleischwurst;Lyoner;Bierschinken;Mortadella;Wurstscheibe|204|15.3|0.1|15.8|0.1||15|3||Scheibe
Leberwurst|Leberwurst;Kalbsleberwurst;Teewurst;Mettwurst;Streichwurst;Pastete;Leberpastete|351|13.6|1.9|32|0||||30
Mett|Mett;Hackepeter;Schweinemett;Mettigel|271|17.9|0|22.1|0||||60
Speck|Speck;Bacon;Frühstücksspeck;Speckwürfel;Speckmantel|354|22.3|0|29.4|0||10|3||Scheibe
Corned Beef|Corned Beef|173|15.9|0|12.1|0.1||25|2||Scheibe
Lachs, gebraten|Lachs;Lachsfilet;Lachssteak;Lachsforelle|224|23.4|0|14.5|0||150|1
Räucherlachs|Räucherlachs;geräucherter Lachs;Graved Lachs;Gravlax|170|21.3|0.2|9.2|0||||50
Forelle, gebraten|Forelle;Forelle Müllerin;Forelle Müllerin Art;Regenbogenforelle;Saibling;Dorade;Wolfsbarsch;Loup de Mer|174|21.3|2.6|8.3|0.4||200|1
Fischfilet, paniert|paniertes Fischfilet;panierter Fisch;Backfisch;Scholle;Schollenfilet;Schlemmerfilet|181|17.3|6.1|9.4|0.5||150|1
Fisch, gedünstet|gedünsteter Fisch;gedünsteter Kabeljau;gekochter Fisch;Kochfisch|67|14.7|0.2|0.8|0.1||||150
Fischstäbchen|Fischstäbchen|255|13.1|15.6|15.4|0.9||30|5
Fish and Chips|Fish and Chips;Fish & Chips;Backfisch mit Pommes|221|10.7|17.7|11.6|1.3||||400
Backfischbrötchen|Backfischbrötchen;Backfisch im Brötchen|228|12.1|17.7|11.6|1.3|0.1|200|1
Fischbrötchen|Fischbrötchen;Matjesbrötchen;Bismarckbrötchen;Heringsbrötchen;Fischsemmel;Lachsbrötchen;Krabbenbrötchen|187|11.9|15.2|8.2|1.1||150|1
Matjes Hausfrauenart|Matjes;Matjesfilet;Matjes Hausfrauenart;Matjes nach Hausfrauenart;Hering;Heringsfilet|160|7.8|2.8|12.7|0.3||||200
Brathering|Brathering;Rollmops;Bismarckhering|211|15.1|6.8|13.5|0.5||100|1
Karpfen|Karpfen;Karpfen blau;Weihnachtskarpfen;Silvesterkarpfen|96|13.7|0.2|4.2|0.1||||250
Garnelen, gebraten|Garnele;Garnelen;Scampi;Shrimps;Shrimp;Gambas;Riesengarnelen;Krabben|181|24|0.1|9.2|0.2||15|8
Muscheln|Muscheln;Miesmuscheln|91|4|0.2|6.6|0|1.8|6||250
Calamari, frittiert|Calamari;Calamares;Tintenfischringe;Tintenfisch|185|12.5|10.3|10|0.8|0.1|20|8
Sushi|Sushi;Maki;Nigiri;Sushirolle;California Roll;Inside Out|126|7.3|16.4|3.2|0.8||30|10
Thunfisch|Thunfisch|95|22.9|0|0.4|0||||100
Räucherfisch|Makrele;Räuchermakrele;geräucherte Makrele;Räucherfisch;Räucheraal|338|18.9|0|29.2|0||||120
Heringssalat|Heringssalat;Matjessalat|126|5.1|8|7.6|1.4||||150
Fischsalat|Fischsalat|150|6.9|5.2|10.6|1||||100
Grüne Klöße|grüne Klöße;grüner Kloß;Thüringer Klöße;Thüringer Kloß;rohe Klöße;Vogtländische Klöße|113|2.8|16.3|3.8|1.2||130|2
Kartoffelklöße|Klöße;Kloß;Kartoffelklöße;Kartoffelkloß;Kartoffelknödel;Klöße halb und halb;Knödel halb und halb;Knödel;Seidenknödel;Wickelklöße;gekochte Klöße|105|3.8|19.3|1|1.8||120|2
Semmelknödel|Semmelknödel;Semmelkloß;Semmelklöße;Brezenknödel;Brezelknödel;Speckknödel;Spinatknödel;Kaspressknödel|179|7.5|21.7|6.6|1.5||110|2
Serviettenknödel|Serviettenknödel;Serviettenkloß;böhmische Knödel;böhmischer Knödel|170|8.2|22.3|5.1|1.5||40|4||Scheibe
Hefekloß|Germknödel;Hefekloß;Hefeklöße;Dampfnudel;Hefeknödel|287|7.1|41|9.7|3.3||160|1
Kartoffeln, gekocht|Kartoffel;Kartoffeln;Salzkartoffeln;Petersilienkartoffeln;Pellkartoffeln;Pellkartoffel;gekochte Kartoffeln|75|1.8|16.1|0.1|1.3||80|3
Bratkartoffeln|Bratkartoffeln;Röstkartoffeln;gebratene Kartoffeln|194|2.8|18.3|11.5|3.3||||150/220/300
Pommes frites|Pommes;Pommes frites;Fritten;Pommesfrites;Twister;Curly Fries|239|3.4|31.1|10.7|2.5||||100/150/220
Pommes rot-weiß|Pommes rot weiß;Pommes rotweiß;Pommes Schranke;Pommes mit Ketchup und Mayo;Pommes mit Mayo und Ketchup|251|2.8|27.5|13.8|2.1||||190
Süßkartoffelpommes|Süßkartoffelpommes;Süßkartoffel Pommes;Sweet Potato Fries|300|2.8|43.8|11.5|5.5||||100/150/220
Kroketten|Kroketten;Krokette;Kartoffelkroketten;Herzoginkartoffeln|246|6|26.9|12.1|2.8||18|8
Kartoffelecken|Kartoffelecken;Wedges;Potato Wedges;Kartoffelspalten;Kartoffelwedges;Country Potatoes;Patatas Bravas|167|3|27.4|4.3|3.4||||200
Ofenkartoffeln|Ofenkartoffeln;Rosmarinkartoffeln;Ofenkartoffel;Drillinge;Kümmelkartoffeln|130|2.4|20.7|3.7|1.7||||220
Folienkartoffel|Folienkartoffel;Backkartoffel;Baked Potato;Kumpir|90|2.2|19.4|0.1|1.5||250|1
Kartoffelpüree|Kartoffelpüree;Kartoffelbrei;Kartoffelstampf;Stampfkartoffeln;Püree;Kartoffelmus;Quetschkartoffeln|88|2.4|12.4|3|0.9||||250
Kartoffelgratin|Kartoffelgratin;Gratin;Kartoffelauflauf;Rahmkartoffeln;Gemüsegratin;Gemüseauflauf;Buttermilchgetzen;Getzen|128|3.4|15|5.8|1.1||||220
Kartoffelpuffer|Kartoffelpuffer;Reibekuchen;Reiberdatschi;Klitscher;Puffer|206|4.2|18.1|12.6|1.5||80|3
Rösti|Rösti;Röstiecken;Hash Browns;Rösti Ecken|207|2.5|19.4|12.8|2.5||60|3
Schupfnudeln, gebraten|Schupfnudeln;Bubespitzle|208|6.9|39.7|1.6|3.5||||250
Gnocchi|Gnocchi|140|3.6|29.1|0.5|1.9||||250
Süßkartoffel|Süßkartoffel;Süßkartoffeln|152|2.1|32.4|0.8|4||200|1
Reis, gekocht|Reis;Basmatireis;Langkornreis;Jasminreis;Beilagenreis;Naturreis;Wildreis;Klebreis;Djuvecreis;Djuvec Reis;Djuvec;Tomatenreis;Gemüsereis|112|2.5|24.6|0.2|0.8||||120/180/280
Gebratener Reis|gebratener Reis;Bratreis;Nasi Goreng;Eierreis;Reispfanne;Bibimbap;Biryani;Donburi|110|10.2|14|1|2||||350
Nudeln, gekocht|Nudeln;Pasta;Spaghetti;Penne;Makkaroni;Bandnudeln;Tagliatelle;Fusilli;Farfalle;Eiernudeln;Teigwaren;Linguine;Rigatoni;Fettuccine;Vollkornnudeln|146|5.4|28.7|0.7|1.5||||150/220/320
Spätzle|Spätzle;Knöpfle;Spätzli|172|7.3|29.6|2.3|2.1||||150/220/300
Couscous|Couscous;Bulgur;Quinoa;Hirse;Ebly;Taboulé;Tabouleh|179|5.1|30|3.6|2.7||||180
Polenta|Polenta|114|1.7|12.4|6|1.9||||200
Rotkohl|Rotkohl;Rotkraut;Blaukraut;Apfelrotkohl;Apfelrotkraut|62|1|4.9|3.7|1.9||||170
Sauerkraut|Sauerkraut;Weinkraut;Kraut|29|0.8|1.7|1.1|2.6|0.1|||170
Weißkohl, gedünstet|Weißkohl;Weißkraut;Schmorkohl;Schmorkraut;bayrisch Kraut;bayerisches Kraut;Spitzkohl;Wirsing;Wirsinggemüse|58|1|3.8|3.7|2.2||||170
Grünkohl|Grünkohl|77|3|3.7|4.3|5.7||||200
Rosenkohl|Rosenkohl|64|3.4|1.9|4|3.2||||170
Blumenkohl|Blumenkohl;Karfiol|75|2|4.4|5.3|2.3||||180
Brokkoli|Brokkoli;Broccoli;Romanesco|82|3.7|2.4|5.6|3.1||||180
Erbsen und Möhren|Erbsen und Möhren;Erbsen und Karotten;Möhren und Erbsen;Erbsen Möhren;Mischgemüse;Leipziger Allerlei;Buttergemüse|76|2.4|7.3|3.3|3.1||||170
Möhrengemüse|Möhrengemüse;Karottengemüse;gedünstete Möhren;gedünstete Karotten;Buttermöhren|66|0.7|5|4.2|2||||150
Grüne Bohnen|grüne Bohnen;Bohnen;Speckbohnen;Buschbohnen;Prinzessbohnen;Bohnengemüse;Keniabohnen|48|1.9|3.1|2.8|1.6||||150
Erbsen|Erbsen;Zuckerschoten|118|4.9|10.3|5.3|4.2||||120
Spinat|Spinat;Rahmspinat;Blattspinat|85|2.4|1.5|7.3|2||||180
Spargel|Spargel;weißer Spargel;grüner Spargel|28|1.9|3.9|0.2|1.4||60||300
Gemüse, gedünstet|Gemüse;Gemüsebeilage;Kaisergemüse;Pfannengemüse;Grillgemüse;Ofengemüse;Wokgemüse;Gemüsepfanne;gedünstetes Gemüse;Beilagengemüse|64|2|4.2|3.9|2.4||||180
Zucchini, gebraten|Zucchini;Aubergine;Auberginen|70|1.6|4|4.9|1.5||200||150
Paprikagemüse|Paprikagemüse;Letscho;Ratatouille|44|1.1|5|1.6|1.9||||220
Pilze, gebraten|Pilze;Champignons;Pilzpfanne;Pfifferlinge;Steinpilze;Champignonpfanne;Waldpilze|97|4.6|1.5|7.3|3.7||15||150
Rote Bete|Rote Bete;Rote Beete;Rote Rüben|59|1.3|4.9|3.4|1.5||100||120
Mais|Mais;Maiskolben;Zuckermais|79|2.7|7.8|3.6|2.3||130|1
Bohnen in Tomatensoße|Baked Beans;Bohnen in Tomatensoße;weiße Bohnen|94|5.1|12.9|1.3|4.1||||200
Kichererbsen|Kichererbsen;Kidneybohnen;Linsen;Hülsenfrüchte;schwarze Bohnen|128|6|13.1|4.6|5.1||||130
Antipasti|Antipasti;Vorspeisenteller;Antipastiteller;eingelegtes Gemüse|104|1|5.7|7.9|2.3||||150
Tofu, gebraten|Tofu;gebratener Tofu;Räuchertofu;Tempeh|199|18.1|1.3|13.1|1.6||||150
Röstzwiebeln|Röstzwiebeln;gebratene Zwiebeln;Schmorzwiebeln|161|2.5|15.1|9.5|2.3||||30
Zwiebelringe, frittiert|Zwiebelringe;Onion Rings|226|5.1|20.2|13.1|2.2|0.2|18|8
Gemüsebratling|Bratling;Gemüsebratling;Linsenbratling;Getreidebratling;Gemüsefrikadelle;Veggie Patty;Gemüseschnitzel;Falafelbratling;Grünkernbratling|190|9.4|22|5.1|9.3||80|2
Veganes Schnitzel|veganes Schnitzel;vegetarisches Schnitzel;Sojaschnitzel;Seitanschnitzel|297|15.6|13.6|18.6|5.8||100|1
Vegetarische Bratwurst|vegetarische Bratwurst;vegane Bratwurst;Tofuwurst;vegetarisches Würstchen;vegane Wurst|195|18.4|5.3|9.8|5.5||90|1
Bratensoße|Soße;Bratensoße;dunkle Soße;braune Soße;Tunke;Bratensaft;Rotweinsoße;!Jus;Gravy;Zwiebelsoße;Biersoße|76|1.1|5.5|5.4|0.4||||50/90/140
Rahmsoße|Rahmsoße;Sahnesoße;Pfeffersoße;Pfefferrahmsoße;Bratenrahmsoße|97|1.2|5.3|7.7|0.4||||50/100/150
Pilzsoße|Pilzsoße;Champignonsoße;Jägersoße;Pilzrahmsoße;Champignonrahmsoße;Pilzrahm;Rahmchampignons;Rahmpilze;Pilzragout;Champignonragout|75|1.8|5.3|4.8|1.7||||60/120/180
Tomatensoße|Tomatensoße;Tomatensugo;Sugo;!Napoli;!Arrabbiata;!Arrabiata;Paprikasoße;!Marinara|111|1|4.4|9.5|1.4||||80/150/220
Bolognese-Soße|Bolognese;Hackfleischsoße;Bolognesesoße;!Bolo;Hacksoße;Ragu|182|9.3|2.9|14.4|1.2||||100/170/250
Grüne Soße|grüne Soße;Frankfurter grüne Soße|144|2.8|3.7|12.9|0.1||||120
Carbonara-Soße|Carbonarasoße|279|20.5|0.3|21.7|0.2||||100
Helle Soße|helle Soße;weiße Soße;Bechamelsoße;Senfsoße;Meerrettichsoße;Kräuterrahm;Dillsoße;Kapernsoße|119|4.2|7.2|8|0.2||||60/100/150
Sauce hollandaise|Hollandaise;Soße Hollandaise;Hollandaisesoße;Bearnaise;Soße Bearnaise|518|4.5|0.8|54.9|0|0.2|||30/60/100
Pesto|Pesto;grünes Pesto;rotes Pesto|542|6.7|0.7|56.5|2.1||||30
Käsesoße|Käsesoße;Käsedip;Cheddarsoße|122|4.9|4.8|9.2|0.2||||60
Currysoße|Currysoße;Erdnusssoße;Kokossoße|191|2.3|2.4|18.3|3.7||||120
Grillsoße|Grillsoße;Barbecuesoße;BBQ-Soße;süßsaure Soße;süß saure Soße;BBQ;Sweet Chili;Sweet Chili Soße;Chilisoße|112|1.2|9.2|7.3|1.4||||30
Ketchup|Ketchup;Tomatenketchup;Curryketchup;Ketschup|98|1.4|21.2|0.1|1.8||||20
Mayonnaise|Mayonnaise;Mayo;Majo;Majonäse;Remouladencreme|490|0.4|7.3|50.8|0||||20
Remoulade|Remoulade;Remouladensoße;Tartarsoße;Burgersoße;Cocktailsoße|567|0.8|5|60|0.1||||25
Senf|Senf;Meerrettich;!Kren|111|5.5|2.9|7|4.5||||10
Tzatziki|Tzatziki;Zaziki;Tsatsiki;Zatziki;Knoblauchsoße;Kräutersoße;Joghurtsoße;Dönersoße;Kräuterdip;Sour Cream;Dip;Raita|81|2.4|3.5|6|0.6||||60
Aioli|Aioli;Knoblauchmayonnaise|692|2.3|0.7|75.1|1.4||||25
Guacamole|Guacamole|113|1.4|2|10.2|3.7||||50
Salsa|Salsa;Salsadip;Salsasoße;Ajvar|100|0.9|2.7|9.1|1.1||||40
Kräuterbutter|Kräuterbutter;Knoblauchbutter|618|1.3|0.9|67.3|1.1||||15
Essig-Öl-Dressing|Dressing;Vinaigrette;Essig-Öl-Dressing;Essig und Öl;Salatsoße;Salatdressing;Balsamicodressing;Balsamico Dressing|180|0|0.2|19.5|0||||40
Joghurtdressing|Joghurtdressing;Joghurt Dressing;French Dressing|128|3.3|3.5|10.7|0||||40
Öl|Öl;Olivenöl;Rapsöl;Leinöl;Sonnenblumenöl;Walnussöl|899|0|0|99.9|0||||10
Butter|Butter|747|1.2|0.6|82.2|0||||10
Margarine|Margarine|718|0.1|0.2|79.6|0||||10
Schmalz|Schmalz;Schweineschmalz;Gänseschmalz;Griebenschmalz|900|0|0|100|0||||15
Preiselbeeren|Preiselbeeren;Preiselbeersoße;Preiselbeerkompott;Cumberlandsoße|145|0.5|32.5|0.3|0.9|1.1|||30
Spaghetti Bolognese|Spaghetti Bolognese;Nudeln Bolognese;Pasta Bolognese;Spaghetti Bolo;Tagliatelle Bolognese;Penne Bolognese;Nudeln mit Bolognese;Spaghetti mit Bolognese;Nudeln mit Hackfleischsoße;Spaghetti mit Hackfleischsoße;Makkaroni mit Hackfleischsoße;Nudeln mit Hacksoße|164|8.3|13.9|8|1.2||||300/430/600
Spaghetti Carbonara|Carbonara;Spaghetti Carbonara;Nudeln Carbonara;Pasta Carbonara;Tagliatelle Carbonara|167|9|18.6|6|1||||300/400/550
Nudeln mit Tomatensoße|Nudeln mit Tomatensoße;Spaghetti mit Tomatensoße;Pasta mit Tomatensoße;Spaghetti Napoli;Penne Napoli;Pasta Napoli;Nudeln Napoli;Spaghetti Pomodoro;Penne Arrabbiata;Penne Arrabiata;Makkaroni mit Tomatensoße|129|4.5|17|4.5|1.3||||300/400/550
Nudeln mit Pesto|Nudeln mit Pesto;Pasta mit Pesto;Spaghetti mit Pesto;Pasta Pesto;Nudeln Pesto|222|5.7|23.2|11.5|1.6||||250/350/480
Spaghetti aglio e olio|Aglio e Olio;Spaghetti Aglio e Olio;Aglio Olio;Pasta Aglio e Olio;Nudeln Aglio e Olio;Penne Aglio e Olio|189|5.1|26.4|6.6|1.6||||250/350/480
Nudeln mit Käsesoße|Nudeln mit Käsesoße;Pasta Gorgonzola;Penne Gorgonzola;Gorgonzola Nudeln;Mac and Cheese;Käsenudeln;Käsemakkaroni;Nudeln mit Sahnesoße;Nudeln in Sahnesoße;Pasta mit Sahnesoße|166|6.6|16.7|7.9|0.9||||300/400/550
Lasagne|Lasagne;Lasagna;Lasagne Bolognese|197|9.7|8.9|13.3|1.2||||280/380/500
Cannelloni|Cannelloni|236|11.3|14.9|14.1|1.8||||350
Nudelauflauf|Nudelauflauf;Auflauf;Makkaroniauflauf;Schinkennudeln;Nudelgratin|196|9.9|19.5|8.4|1||||280/380/500
Ravioli in Tomatensoße|Ravioli in Tomatensoße;Ravioli mit Tomatensoße;Dosenravioli;Ravioli aus der Dose|114|5.5|13|4.1|1.2||||400
Tortellini|Tortellini;Tortelloni;Ravioli|138|5.9|20|3.3|1.8||||300
Maultaschen|Maultaschen;Maultasche|190|10.1|7.8|12.7|2.1||80|3
Käsespätzle|Käsespätzle;Kässpätzle;Kasspatzen;Käsknöpfle|155|8|16.6|5.8|1.6||||250/350/480
Risotto|Risotto;Pilzrisotto;Spargelrisotto;Gemüserisotto|153|2.9|25.8|4.1|0.9||||350
Paella|Paella|102|8.5|9|3.3|0.9||||400
Gebratene Nudeln|gebratene Nudeln;Bratnudeln;Asianudeln;Asia Nudeln;Chinanudeln;China Nudeln;Bami Goreng;Chow Mein;Pad Thai;Nudelpfanne;Mie Nudeln;Nudelbox;Chinapfanne|113|5.9|16|2.4|1.5||||400
Asia-Pfanne mit Fleisch|Asiapfanne;Asia Pfanne;Chop Suey;Hähnchen mit Gemüse;Rindfleisch mit Gemüse;Wokpfanne;Wokgericht;~Pfanne;Acht Schätze;Acht Kostbarkeiten;Hähnchen mit Cashewkernen;Rindfleisch mit Zwiebeln;Teriyaki;Teriyaki Hähnchen;Hähnchen Teriyaki;Teriyaki Chicken;Chicken Teriyaki;Bulgogi|120|11.5|5|5.6|1.8||||340
Fleisch süß-sauer, im Teig|Hähnchen süß sauer;Hähnchen süßsauer;Ente süß sauer;Ente süßsauer;Huhn süß sauer;Huhn süßsauer;Schweinefleisch süß sauer;Schweinefleisch süßsauer;süß sauer;süßsauer|240|11.6|12.4|15.6|1.2||||280
Knusprige Ente mit Gemüse|knusprige Ente;Ente kross;krosse Ente;gebackene Ente;Pekingente;Ente mit Gemüse|195|15.5|2.2|13.5|1.2||||300
Curry mit Fleisch|Curry;Hähnchencurry;Hühnercurry;Chicken Curry;Thai Curry;Thaicurry;rotes Curry;grünes Curry;gelbes Curry;Butter Chicken;Chicken Tikka Masala;Tikka Masala;Chicken Korma;indisches Curry|139|9.5|2.1|9.7|2.2||||380
Gemüsecurry|Gemüsecurry;veganes Curry;Kichererbsencurry;!Dal;Linsencurry|111|2.7|4.4|8.5|3.1||||400
Chili con Carne|Chili con Carne;Chili|158|9.9|9|7.9|4.9||||400
Chili sin Carne|Chili sin Carne;veganes Chili;vegetarisches Chili|70|3.3|8|1.6|4.6||||400
Moussaka|Moussaka;Musaka|157|6.1|7.5|11|1.1||||400
Quiche|Quiche;Quiche Lorraine;Lauchkuchen;Gemüsequiche;Spinatquiche|344|11.8|16.7|25.2|1.4||150|1
Zwiebelkuchen|Zwiebelkuchen|180|5.7|17|9.4|1.8||200|1
Flammkuchen|Flammkuchen|233|8.7|23|11.3|1.9||300|1||||60
Pizza Margherita|Pizza;Pizzen;Pizza Margherita;Pizza Margarita;Steinofenpizza;Tiefkühlpizza|238|7.8|20|13.6|1.9||400|1||||100
Pizza Salami|Pizza Salami;Salamipizza;Pizza Speciale;Pizza Spezial;Pizza Diavolo;Pizza Diavola;Pizza Peperoni;Pizza Peperoniwurst;Pizza mit Salami|247|13|15|14.5|1.5||420|1||||105
Pizza Schinken|Pizza Schinken;Pizza Prosciutto;Schinkenpizza;Pizza Prosciutto Funghi;Pizza Prosciutto e Funghi;Pizza Schinken Pilze;Pizza Schinken Champignons;Pizza Capricciosa;Pizza Quattro Stagioni;Calzone;Pizza mit Schinken|224|11.4|16|12.2|1.6||430|1||||105
Pizza mit Gemüse|Pizza Funghi;Pizza Champignon;Pizza Vegetaria;Pizza Vegetariana;Pizza Verdura;Gemüsepizza;Pizza Spinat;Pizza Spinaci|202|7.3|17|11.2|2||420|1||||105
Käsepizza|Pizza Quattro Formaggi;Pizza vier Käse;Vier Käse Pizza;Käsepizza;Pizza 4 Käse|354|14.7|26|20.6|2.3||400|1||||100
Pizza Hawaii|Pizza Hawaii;Hawaiipizza;Pizza Hawai|207|9.9|17|10.5|1.6||430|1||||105
Pizza Thunfisch|Pizza Tonno;Pizza Thunfisch;Thunfischpizza;Pizza Frutti di Mare;Pizza Meeresfrüchte;Pizza Tonno e Cipolla;Pizza Thunfisch Zwiebel|212|9|15|12.4|1.6||430|1||||105
Pizzabaguette|Pizzabaguette;überbackenes Baguette;Pizzabrötchen;Pizzazunge|222|15.7|16|10|1.4||125|1
Blätterteigtasche|Börek;Spinattasche;Blätterteigtasche;Käsetasche;Spanakopita|360|8.9|18|27.4|2||150|1
Döner|Döner;Döner Kebab;Kebab;Kebap;Kebabtasche;Dönertasche;Dürüm;Dürüm Döner;Döner Dürüm;Yufka;Yufka Döner;Dönerrolle;Döner im Dürüm;Döner im Fladenbrot;Döner im Brot;Döner Tasche|177|11.2|20|5.3|1.7||380|1
Dönerteller|Dönerteller;Döner Teller;Kebabteller;Kebab Teller;Dönerteller mit Pommes;Iskender;Iskender Kebab|188|12.1|10.2|10.6|1.2||||500
Dönerbox|Dönerbox;Döner Box;Pommdöner;Döner mit Pommes in der Box|231|13.1|15|12.8|1.2||||320
Gyrosteller|Gyrosteller;Gyros Teller|181|11.5|10.5|9.9|1.2||||490
Döner vegetarisch|vegetarischer Döner;Veggie Döner;Döner vegetarisch;Käsedöner|145|4.3|13|7.8|1.4||350|1
Falafel im Brot|Falafel im Brot;Falafeltasche;Falafel Sandwich;Falafeldöner;Falafel Döner;Falafel Wrap;Falafel Dürüm;Falafel im Fladenbrot;Falafelbrot|156|5.4|14|7.8|2.8||350|1
Falafel|Falafel;Falafelbällchen|193|8.9|17|8|7.5||20|6
Lahmacun|Lahmacun;türkische Pizza|186|9.1|17|8.5|2.2||320|1
Hamburger|Hamburger|190|10|19.7|7.3|1.7||115|1
Cheeseburger|Cheeseburger|202|10.6|18.1|9.1|1.5||125|1
Burger|Burger;Beefburger;Doppelcheeseburger;Double Cheeseburger;Baconburger;Bacon Burger;Hamburger im Restaurant;Whopper;Rinderburger;Smashburger|230|13.2|14.7|12.7|1.2||290|1
Doppeldecker-Burger|Big Mac;Bigmac;Big King;Doppeldecker Burger;McRib;Big Tasty|240|10.5|15.3|14.7|1.4||215|1
Chickenburger|Chickenburger;Chicken Burger;Hähnchenburger;McChicken;Crispy Chicken Burger|194|15.3|17.6|6.6|1.4||190|1
Fischburger|Fischburger;Fischmäc;Filet o Fish|200|12.3|18.3|8.2|1.4||150|1
Veggieburger|Veggieburger;Veggie Burger;veganer Burger;vegetarischer Burger;Gemüseburger|182|9.9|17|7.7|2.2||230|1
Burrito|Burrito;Enchilada;Quesadilla;Fajita;Fajitas|289|11.5|35|11|1.8||280|1
Wrap mit Hähnchen|Wrap;Chicken Wrap;Hähnchenwrap;Wrap mit Hähnchen;Tortilla Wrap;Snack Wrap|153|12.2|15.9|4.2|1.3||250|1
Frühlingsrolle|Frühlingsrolle;Frühlingsrollen|280|6.2|28.8|14.6|4.1||80|2
Mini-Frühlingsrollen|Mini Frühlingsrollen;Minifrühlingsrollen;kleine Frühlingsrollen|280|6.2|28.8|14.6|4.1||20|6
Langos|Langos;Langosch|321|9.5|36|14.8|2.7||220|1
Handbrot|Handbrot|291|12.6|29.2|13.1|1.8||260|1
Mozzarella-Sticks|Mozzarella Sticks;Mozzarellasticks;Käsesticks;Chili Cheese Nuggets;Käsenuggets|295|16.6|5.1|22.9|0.4||25|5
Bruschetta|Bruschetta|203|4.7|26.4|8.1|2.5||90|3
Kartoffelsuppe|Kartoffelsuppe;Kartoffeleintopf|57|1|9|1.8|0.6||||250/400/500
Linsensuppe|Linsensuppe;Linseneintopf;rote Linsensuppe|82|4.5|10|1.9|3.4||||250/400/500
Erbsensuppe|Erbsensuppe;Erbseneintopf|73|4.1|6|2.9|3||||250/400/500
Eintopf|Eintopf;Gemüseeintopf;Bohneneintopf;Kohleintopf;Weißkohleintopf;Möhreneintopf;Bohnensuppe;Kohlsuppe;Steckrübeneintopf;Wirsingeintopf|85|7.2|6|3.2|1.5||||250/400/500
Grünkohleintopf|Grünkohleintopf|80|5.1|6.1|3.3|2.7||||400
Soljanka|Soljanka|74|4.1|2.5|5|0.7||||250/350/450
Gulaschsuppe|Gulaschsuppe|54|3.2|2.5|3.3|0.6||||250/350/450
Nudelsuppe mit Huhn|Nudelsuppe;Hühnernudelsuppe;Nudelsuppe mit Huhn;Hühnersuppe mit Nudeln|56|4.6|2.9|2.8|0.2||||250/350/500
Hühnersuppe|Hühnersuppe;Hühnereintopf|56|5.5|0.4|3.5|0.5||||250/350/500
Klare Suppe mit Einlage|Brühe;klare Suppe;Hochzeitssuppe;Flädlesuppe;Frittatensuppe;Eierkuchensuppe;Grießklößchensuppe;Grießnockerlsuppe;Leberknödelsuppe;Bouillon;Rinderbrühe;Hühnerbrühe|55|2.1|5.2|2.8|0.4||||300
Tomatensuppe|Tomatensuppe;Tomatencremesuppe|44|0.5|1.9|3.7|0.5||||300
Kürbissuppe|Kürbissuppe;Kürbiscremesuppe|69|1|4|5.2|1.3||||300
Cremesuppe|Suppe;Cremesuppe;Gemüsesuppe;Gemüsecremesuppe;Spargelsuppe;Spargelcremesuppe;Brokkolisuppe;Brokkolicremesuppe;Pilzsuppe;Pilzcremesuppe;Champignoncremesuppe;Lauchsuppe;Tagessuppe;Blumenkohlsuppe|63|1.2|4.1|4.5|0.7||||300
Käsesuppe|Käsesuppe;Käse Lauch Suppe;Käselauchsuppe;Käse Hackfleisch Suppe|83|2.7|3.7|6.3|0.2||||350
Zwiebelsuppe|Zwiebelsuppe|75|2.9|7.6|3.3|0.9||||300
Misosuppe|Misosuppe|11|0.6|0.9|0.4|0.6||||250
Borschtsch|Borschtsch;Borscht;Rote Bete Suppe|57|4.4|3.4|2.6|0.9||||350
Kartoffelsalat mit Mayonnaise|Kartoffelsalat;Kartoffelsalat mit Mayonnaise;Kartoffelsalat mit Mayo|154|1.6|10.1|11.4|1.4||||120/200/300
Kartoffelsalat mit Brühe|Kartoffelsalat mit Brühe;schwäbischer Kartoffelsalat;bayrischer Kartoffelsalat;bayerischer Kartoffelsalat;Kartoffelsalat mit Essig und Öl;Kartoffelsalat ohne Mayo|83|1.5|11.4|3|1.5||||120/200/300
Nudelsalat|Nudelsalat;Tortellinisalat;Schichtsalat|196|5.1|19.2|10.6|1.2||||120/200/300
Reissalat|Reissalat|144|4.8|9.2|9.6|1.1||||200
Gemischter Salat mit Dressing|Salat;gemischter Salat;Beilagensalat;Blattsalat;grüner Salat;Salatteller;bunter Salat;Feldsalat;Kopfsalat;Eisbergsalat;Salat mit Dressing;Salatschüssel;Rucolasalat;Rucola;gemischter Beilagensalat|115|1.2|2|10.9|1.3||||80/150/300
Salat ohne Dressing|Salat ohne Dressing;Salatblatt;Salatblätter|22|1.6|2.4|0.2|1.7||||150
Griechischer Salat|griechischer Salat;Bauernsalat;Hirtensalat;griechischer Bauernsalat;Salat mit Feta;Salat mit Schafskäse|107|3.8|2.3|8.7|1||||200/300/400
Salat mit Hähnchen|Salat mit Hähnchen;Salat mit Hähnchenbrust;Salat mit Pute;Salat mit Putenstreifen;Salat mit Hähnchenstreifen;Salat mit Putenbrust;Salat mit Huhn|127|11|1.4|8.3|0.9||||370
Caesar Salad|Caesar Salad;Caesar Salat;Cäsar Salat;Cäsarsalat;Cesar Salat|164|13|3.4|10.6|1||||315
Gurkensalat|Gurkensalat|41|1.5|2.9|2.3|0.8||||150
Tomatensalat|Tomatensalat;Tomaten Zwiebel Salat|86|0.8|2.9|7.5|1.1||||150
Tomate-Mozzarella|Tomate Mozzarella;Tomaten Mozzarella;Tomaten mit Mozzarella;Caprese;Insalata Caprese|185|7.2|2.5|15.9|0.6||||200
Krautsalat|Krautsalat;Weißkrautsalat;Coleslaw;Cole Slaw;Farmersalat;Rohkostsalat;Möhrensalat;Karottensalat;Selleriesalat|98|1.1|3.8|8|2.5||||120
Wurstsalat|Wurstsalat;Schweizer Wurstsalat;bayrischer Wurstsalat;Fleischwurstsalat|251|7.6|1.6|23.4|0.2||||200
Fleischsalat|Fleischsalat|231|13.9|1.7|18.5|0.2||||50
Eiersalat|Eiersalat|225|10|2.3|19.5|0||||60
Geflügelsalat|Geflügelsalat;Hähnchensalat|136|8.7|6.9|8|0.7||||80
Thunfischsalat|Thunfischsalat|180|12|1.7|13.6|0.6||||200
Nizza-Salat|Nizza Salat;Nizzasalat;Salat Nizza;Salat mit Thunfisch|97|6.7|1.5|6.8|0.8||||350
Waldorfsalat|Waldorfsalat|185|2.1|4.6|16.8|2.8||||120
Obstsalat|Obstsalat;Fruchtsalat|56|0.8|10.9|0.4|2.2||||200
Ei, gekocht|Ei;Eier;Eiern;gekochtes Ei;gekochte Eier;Frühstücksei;hartgekochtes Ei|135|13.2|0.3|9|0||55|1
Spiegelei|Spiegelei;Spiegeleier|210|13.4|0.4|17.2|0||55|2
Rührei|Rührei;Rühreier|203|12.9|0.4|16.6|0.1||60|3||Ei
Rührei mit Speck|Rührei mit Speck;Eier mit Speck;Rührei mit Bacon;Rührei mit Schinken|270|12|0.3|24.6|0.1||75|3||Ei
Omelett|Omelett;Omelette;Gemüseomelett;Käseomelett|197|12.2|0.7|16.2|0||60|3||Ei
Bauernfrühstück|Bauernfrühstück;Hoppelpoppel;Bauernomelett|229|8.5|11.1|16.4|1.4||||350
Eier in Senfsoße|Eier in Senfsoße;Senfeier;Eier mit Senfsoße|103|6.7|2.3|7.3|0.2||||300
Strammer Max|Strammer Max|218|12.4|15.8|11.1|2.3||||270
Brötchen|Brötchen;Semmel;Weizenbrötchen;Schrippe;Weckle;Rundstück;Doppelbrötchen;Kaiserbrötchen;Aufbackbrötchen;!Weck|280|10.1|54|1.8|3.6||55|1
Vollkornbrötchen|Vollkornbrötchen;Körnerbrötchen;Mehrkornbrötchen;Roggenbrötchen;Dinkelbrötchen;Kürbiskernbrötchen;Mohnbrötchen;Sesambrötchen|282|9.9|48|3.2|10.7||65|1
Laugengebäck|Brezel;Breze;Brezn;Laugenbrezel;Laugenbrötchen;Laugenstange;Laugenecke;Laugengebäck;Bretzel|282|9.1|50|4.1|3.7||85|1
Butterbrezel|Butterbrezel;Butterbreze|403|7|36|24.9|2.7||110|1
Brot|Brot;Mischbrot;Graubrot;Bauernbrot;Roggenbrot;Roggenmischbrot;Schwarzbrot;Brotscheibe;Weizenmischbrot;Sauerteigbrot;Landbrot|218|7.4|42|1|6.1||50|2||Scheibe
Vollkornbrot|Vollkornbrot;Körnerbrot;Pumpernickel;Eiweißbrot;Dinkelbrot|210|7.2|38|1|10||50|2||Scheibe
Toast|Toast;Toastbrot;Buttertoast;Toastscheibe;Sandwichtoast;Vollkorntoast|261|8.3|46.8|3.6|3.9||28|2||Scheibe
Weißbrot|Weißbrot;Ciabatta;Fladenbrot;Pita;Pitabrot;Naan;Naanbrot;Focaccia|272|8.7|50.5|3|4||40|2||Scheibe
Baguette|Baguette;Stangenbrot;Baguettescheibe|253|8.3|50|1.3|3.7||20|4||Scheibe
Kräuterbaguette|Kräuterbaguette;Knoblauchbaguette;Knoblauchbrot;Kräuterbutterbaguette|344|6.6|37.7|17.8|3||25|4||Scheibe
Knäckebrot|Knäckebrot;Zwieback|334|9.4|62|1.3|18.2||10|2||Scheibe
Reiswaffel|Reiswaffel;Maiswaffel|371|8|77.5|2.4|3.6||8|3
Croissant|Croissant;Buttercroissant;Hörnchen;Buttercroissants|426|8|44|23.6|2.6||55|1
Schokobrötchen|Schokobrötchen;Schokocroissant;Schoko Croissant;Pain au Chocolat;Schokohörnchen|370|8.3|50|14.3|4.1||75|1
Rosinenbrötchen|Rosinenbrötchen;Milchbrötchen;Hefezopf;Zopf;Rosinenbrot;Hefebrötchen|338|8.3|53.8|9|3.7||60|1
Belegtes Brötchen|belegtes Brötchen;Wurstbrötchen;Salamibrötchen;Schinkenbrötchen;Wurstsemmel;Schinkensemmel;Salamisemmel;belegte Semmel|299|10.9|33.1|13.2|2.2||90|1
Käsebrötchen|Käsebrötchen;Käsesemmel|352|13.3|32|18.3|2.1||93|1
Mettbrötchen|Mettbrötchen;Hackepeterbrötchen;Mettsemmel;Hackepetersemmel;Gehacktesbrötchen|306|13.3|24.2|17|1.6||123|1
Belegtes Brot|belegtes Brot;Wurstbrot;Schinkenbrot;Salamibrot;Leberwurstbrot;Wurstbemme;Abendbrotschnitte;!Bemme;!Stulle;!Schnitte;Wurstschnitte;belegte Schnitte|263|9.3|24.8|13.3|3.6||85|2||Scheibe
Käsebrot|Käsebrot;Käsebemme;Käsestulle;Käseschnitte|321|12|23.9|18.8|3.5||88|2||Scheibe
Butterbrot|Butterbrot;Butterbemme;Brot mit Butter|306|6.3|35.1|14.5|5.1||60|2||Scheibe
Schmalzbrot|Schmalzbrot;Fettbemme;Fettbrot;Fettschnitte;Griebenschmalzbrot|375|5.7|32.3|23.8|4.7||65|2||Scheibe
Sandwich|Sandwich;Clubsandwich;Club Sandwich;Panini;belegtes Baguette;Baguettebrötchen;belegtes Ciabatta;!Sub|190|10.9|12|10.5|1.3||190|1
Toast Hawaii|Toast Hawaii;Toast Hawai;Hawaiitoast;überbackener Toast;Käsetoast;Schinken Käse Toast;Croque;Croque Monsieur|191|12.5|13.3|9.1|1.3||128|2
Käse|Käse;Gouda;Käsescheibe;Emmentaler;Edamer;Schnittkäse;Tilsiter;Bergkäse;Butterkäse;Käsewürfel;Hartkäse;Käseaufschnitt|379|22.5|0|31.6|0||30|1||Scheibe
Raclettekäse|Raclettekäse|342|22.8|0|27.5|0||30|5||Scheibe
Weichkäse|Camembert;Brie;Weichkäse|313|20.1|0.1|25.7|0||||50
Gebackener Camembert|gebackener Camembert;Backcamembert;panierter Camembert;gebackener Käse|294|18.4|5.1|22.1|0.4||75|2
Frischkäse|Frischkäse;Philadelphia;Kräuterfrischkäse|252|6.6|3.7|23.3|0||||30
Feta|Feta;Schafskäse;Hirtenkäse;Schafkäse;Fetakäse|284|15.7|0|24.1|0||||60
Mozzarella|Mozzarella|259|17.1|0|21|0||125|0.5||Kugel
Grillkäse|Halloumi;Grillkäse;Ofenkäse|332|22.6|0.1|26.4|0||||100
Parmesan|Parmesan;Reibekäse;geriebener Käse;Streukäse|391|35.6|0.1|27.4|0||||15
Marmelade|Marmelade;Konfitüre;Gelee;Fruchtaufstrich;Pflaumenmus|234|0.4|56.3|0.2|1.1|0.2|||20
Honig|Honig;Ahornsirup;Sirup|305|0.4|74.1|0|0||||15
Nuss-Nougat-Creme|Nutella;Nuss Nougat Creme;Schokocreme;Schokoaufstrich;Nusscreme;Nudossi|530|6.9|54.8|30.6|3.5||||20
Erdnussbutter|Erdnussbutter;Erdnussmus;Erdnusscreme;Mandelmus|606|24.1|16.1|47.8|7.4||||20
Müsli mit Milch|Müsli;Müsli mit Milch;Müsli mit Joghurt;Birchermüsli;Bircher Müsli;Müsli mit Obst;Schokomüsli|143|5.5|17.6|4.7|3.8||||250
Cornflakes mit Milch|Cornflakes;Cornflakes mit Milch;Frosties;Cerealien;Schokopops|148|4|29|1.5|1.1||||230
Porridge|Porridge;Haferbrei;Oatmeal;Overnight Oats;Haferflocken mit Milch;Haferflocken mit Wasser|134|6.3|15|4.9|2.2||||300
Haferflocken|Haferflocken;Hafer Flocken;kernige Haferflocken;zarte Haferflocken|348|13.2|53.3|6.7|11||||50
Granola|Granola;Knuspermüsli;Knuspermüsli trocken|416|12.3|46.6|18|8.9||||45
Joghurt|Joghurt;Naturjoghurt;griechischer Joghurt;Jogurt|67|4|4.1|3.5|0||||150
Fruchtjoghurt|Fruchtjoghurt;Erdbeerjoghurt;Joghurt mit Frucht;Vanillejoghurt|96|3|13|3|1.2||||150
Quark|Quark;Magerquark;Speisequark|84|11.6|4.1|2|0||||200
Kräuterquark|Kräuterquark;Quark mit Kräutern|80|9.5|3.8|2.7|0||||150
Früchtequark|Früchtequark;Fruchtquark;Quark mit Früchten;Quarkspeise;Quark mit Obst|94|4.8|15.6|1|0.7||||200
Skyr|Skyr|64|10.4|3.2|0.8|0.2||||150
Hüttenkäse|Hüttenkäse;körniger Frischkäse|73|11.8|3|1.2|0||||150
Käsekuchen|Käsekuchen;Quarkkuchen;Cheesecake;Käsetorte;New York Cheesecake|253|9.2|26.3|11.9|1||140|1
Apfelkuchen|Apfelkuchen;gedeckter Apfelkuchen;Apfelstreuselkuchen;Apfeltorte;Apple Pie|219|3.1|30|9.1|2.3||130|1
Obstkuchen|Obstkuchen;Pflaumenkuchen;Zwetschgenkuchen;Zwetschgendatschi;Kirschkuchen;Rhabarberkuchen;Erdbeerkuchen;Aprikosenkuchen;Beerenkuchen;Mandarinenkuchen;Kirschstreuselkuchen|180|3.4|26.4|6.4|2.1||130|1
Streuselkuchen|Streuselkuchen;Butterkuchen;Zuckerkuchen;Blechkuchen;Streuselschnecke|425|7.3|57|18|2.9||80|1
Eierschecke|Eierschecke;Dresdner Eierschecke;Freiberger Eierschecke|256|7.8|28.1|12.2|1||130|1
Bienenstich|Bienenstich|332|6.4|32|19.3|2||110|1
Mohnkuchen|Mohnkuchen;Mohnstreuselkuchen|294|9|34|12.7|3.8||110|1
Schwarzwälder Kirschtorte|Schwarzwälder Kirschtorte;!Schwarzwälder;Kirschtorte|258|4.5|22.5|15.9|1.1|0.6|140|1
Sahnetorte|Torte;Sahnetorte;Käsesahnetorte;Käsesahne;Joghurttorte;Himbeertorte;Erdbeertorte;Obsttorte;Schokosahnetorte;Hochzeitstorte;Geburtstagstorte;Eierlikörtorte|294|4.4|27.5|18.2|0.5||125|1
Buttercremetorte|Buttercremetorte;Frankfurter Kranz;Cremetorte;Marzipantorte|328|4.9|27.9|21.8|0.4||110|1
Schokoladenkuchen|Schokoladenkuchen;Schokokuchen;Schokotorte;Schokoladentorte;Sachertorte;Lava Cake;Schokoküchlein;Donauwelle|402|7.4|47.7|19.5|3.1||95|1
Brownie|Brownie;Brownies|489|7.3|38.7|32.8|4.9||60|1
Kuchen|Kuchen;Rührkuchen;Marmorkuchen;Zitronenkuchen;Sandkuchen;Gugelhupf;Nusskuchen;Möhrenkuchen;Karottenkuchen;Karottentorte;Geburtstagskuchen;Kuchenstück;Bananenbrot|393|7.4|48.4|18.4|2||95|1
Stollen|Stollen;Christstollen;Dresdner Stollen;Weihnachtsstollen;Butterstollen;Rosinenstollen;Mandelstollen;Marzipanstollen;Stolle;Mohnstollen|388|6.3|46.2|17.6|7.6|0.2|60|1||Scheibe
Plätzchen|Plätzchen;Weihnachtsplätzchen;Butterplätzchen;Kekse;Keks;Gebäck;Weihnachtsgebäck;Butterkeks;Cookie;Cookies;Spritzgebäck;Mürbeteigplätzchen;Linzer Plätzchen|456|7.5|68.9|16.1|2.4||12|4
Vanillekipferl|Vanillekipferl;Vanillehörnchen|543|8.5|51.4|33|3.4||8|5
Zimtstern|Zimtstern;Zimtsterne|473|14.3|39.9|27.1|5.8||10|4
Lebkuchen|Lebkuchen;Elisenlebkuchen;Pfefferkuchen;Pulsnitzer Pfefferkuchen;Nürnberger Lebkuchen;Lebkuchenherz;Magenbrot|435|12.9|40.8|23.2|5.2||40|1
Dominostein|Dominostein;Dominosteine|361|4|58.4|11.4|3.6|0.1|12|4
Spekulatius|Spekulatius|486|8.7|53.9|25.4|3.5||8|5
Kokosmakrone|Kokosmakrone;Makrone;Makronen|504|5.9|49.4|29.9|6.8||15|3
Gebrannte Mandeln|gebrannte Mandeln;gebrannte Nüsse|472|10.3|51.4|21.9|6.4||||100
Berliner|Berliner;Krapfen;Faschingskrapfen;Kräppel;Kreppel|333|6.5|43.5|14.2|2.5||85|1
Donut|Donut;Doughnut;Donuts|338|6|43|15.1|3.2||60|1
Hefeteilchen|Zimtschnecke;Franzbrötchen;Nussschnecke;Puddingschnecke;Rosinenschnecke;Mohnschnecke;Plunder;Plunderteilchen;Teilchen;Schnecke;Apfeltasche;Kirschtasche;Quarktasche;Puddingbrezel;Nussecke;Schweinsohr;süßes Stückchen|352|7.5|56.3|10.1|2.8||100|1
Quarkbällchen|Quarkbällchen;Mutzen;Schmalzgebäck;Schmalzkuchen|408|10.8|49.7|17.5|2.9||25|5
Quarkkeulchen|Quarkkeulchen;Quarkkäulchen|259|6.6|29.4|12.2|1.8||60|4
Muffin|Muffin;Schokomuffin;Blaubeermuffin;Heidelbeermuffin;Cupcake|361|7.4|43.5|16.5|4.4||80|1
Waffel|Waffel;Waffeln;belgische Waffel;Herzwaffel|459|8.2|49.8|24.8|1.6||80|1
Eierkuchen|Eierkuchen;Pfannkuchen;Palatschinke;Palatschinken;Pancake;Pancakes;Crêpe;Crêpes;Plinsen;Plinse|267|8.3|30.1|12.1|2||80|2
Kaiserschmarrn|Kaiserschmarrn;Kaiserschmarren|250|8.1|23.4|13.2|1.4|0.3|||300
Apfelstrudel|Apfelstrudel;Strudel;Quarkstrudel;Topfenstrudel;Kirschstrudel|265|3.7|34.5|11.6|3.5||150|1
Arme Ritter|Arme Ritter;French Toast|284|7.1|34.4|12.6|1.9||80|2||Scheibe
Bratapfel|Bratapfel|160|0.9|22.1|6.8|2.3||170|1
Milchreis|Milchreis;Milchreis mit Zimt und Zucker;Milchreis mit Zucker und Zimt|140|4.9|22.4|3.2|0.6||||200/300/400
Grießbrei|Grießbrei|100|4.3|12.9|3.4|0.4||||200/300/400
Pudding|Pudding;Vanillepudding;Schokopudding;Schokoladenpudding;Grießpudding;Götterspeise;Wackelpudding|143|4.6|19.2|5.3|0.1||||150
Rote Grütze|Rote Grütze|84|1.1|16.8|0.3|2.8||||150
Vanillesoße|Vanillesoße|118|4|15.2|4.6|0||||70
Mousse au Chocolat|Mousse au Chocolat;Schokomousse;Mousse;Schokoladenmousse|322|5.8|16.7|24.8|2.2|0.5|||100
Tiramisu|Tiramisu|313|5.4|30|18.2|1.2|0.7|||130
Panna cotta|Panna Cotta;Pannacotta|330|3.4|9.5|30.9|0||||120
Crème brûlée|Crème Brûlée|351|5.3|26.8|24.7|0||||110
Eis|Eis;Eiskugel;Vanilleeis;Schokoeis;Schokoladeneis;Erdbeereis;Eiscreme;Speiseeis;Fruchteis;Milcheis;Softeis;Sorbet;!McFlurry;!Sundae|194|2.4|22.6|10.2|0.3||60|2||Kugel
Eisbecher|Eisbecher;Spaghettieis;Bananensplit;Schwarzwaldbecher;Früchtebecher;Nussbecher;Schokobecher|194|2.4|17.8|12.4|0.4||||260
Eis am Stiel|Eis am Stiel;Magnum;Stieleis;Cornetto;Eiswaffel|292|3.7|31.8|16.3|1.2||80|1
Schlagsahne|Sahne;Schlagsahne;Schlagobers;!Schlag;Sprühsahne|308|2.3|3.3|31.7|0||||30
Apfelmus|Apfelmus;Apfelbrei;Apfelkompott;Kompott;Pflaumenkompott|59|0.3|12.5|0.4|1.8||||100
Schokolade|Schokolade;Vollmilchschokolade;Milchschokolade;Schoki;Zartbitterschokolade;Weihnachtsschokolade;Milka;Ritter Sport|555|6.3|52|35.1|2.5||5|5
Schokoweihnachtsmann|Schokoweihnachtsmann;Schokoladenweihnachtsmann;Schokonikolaus;Schokoosterhase;Schokohase;Weihnachtsmann;Osterhase;Schoko-Osterei|555|6.3|52|35.1|2.5||100|1
Schokoriegel|Schokoriegel;Snickers;!Mars;Twix;Kitkat;Kit Kat;Bounty;Hanuta;Knoppers;Kinder Bueno;Kinderbueno;Kinder Country|506|4.5|62.1|24|2||45|1
Kleiner Schokoriegel|Duplo;Kinderriegel;Kinder Riegel;Miniriegel|506|4.5|62.1|24|2||19|1
Praline|Praline;Pralinen;Konfekt;Ferrero Rocher;Rocher;Toffifee;!Merci;Raffaello;Lindor|555|6.3|52|35.1|2.5||12|3
Rumkugel|Rumkugel;Rumkugeln|394|2.9|80|6.3|1.8|1|25|1
Marzipan|Marzipan;Marzipanbrot;Marzipankartoffeln|407|4|68.6|12.4|2.5||8||40
Fruchtgummi|Gummibärchen;Fruchtgummi;Haribo;Weingummi;Lakritz;Lakritze;Süßigkeiten|312|4.8|70.7|0.3|1||2.5||50
Bonbon|Bonbon;Bonbons;Zuckerstange|421|0|92.8|0.2|0||5|2
Schokokuss|Schokokuss;Schaumkuss;Dickmanns|380|3|68.5|8.7|8.8||25|1
Müsliriegel|Müsliriegel;Haferriegel;Nussriegel;Energieriegel|428|8.4|58.5|15.4|6.1||30|1
Chips|Chips;Kartoffelchips;Stapelchips;Pringles|526|5.5|45.9|34.3|4.8||2||60
Nachos|Nachos;Tortillachips;Tortilla Chips|471|6|61.9|21.2|4.4||||60
Nachos überbacken|Nachos mit Käse;überbackene Nachos;Nachos überbacken;Nachos mit Käsesoße|284|4.8|31.5|14.9|2.3||||190
Erdnussflips|Erdnussflips;Flips|478|15.2|43.6|25|8.9||||50
Salzgebäck|Salzstangen;Salzgebäck;Salzbrezeln;Cracker;Knabbergebäck;Knabberzeug|389|11.5|73.7|4.3|4.2||2||40
Popcorn|Popcorn|406|6|64.4|12.6|5.3||||40/80/150
Nüsse|Nüsse;Erdnüsse;Nussmischung;Nussmix;gesalzene Erdnüsse;Cashews;Cashewkerne;Pistazien|614|28.7|9.9|49.2|8.3||1.5||30
Mandeln|Mandeln;Haselnüsse;Studentenfutter|544|22.3|3.9|46.6|10||1.2||30
Apfel|Apfel|58|0.4|11.7|0.5|2.3||150|1
Banane|Banane|79|1.3|15.9|0.4|2|0.2|120|1
Orange|Orange;Apfelsine|49|1|8.9|0.2|2.2||160|1
Mandarine|Mandarine;Clementine;Klementine;Satsuma|53|1|10.1|0.3|1.1||60|2
Birne|Birne|58|0.3|13.2|0.3|2.8||160|1
Weintrauben|Weintrauben;Trauben;Weintraube|72|0.7|15.5|0.2|0.6||5||125
Erdbeeren|Erdbeeren;Beeren;Erdbeere|38|0.8|5.9|0.4|2||12||150
Heidelbeeren|Heidelbeeren;Blaubeeren;Johannisbeeren;Brombeeren|61|0.5|9.7|0.6|4.9||2||100
Himbeeren|Himbeeren|43|1|5.2|0.3|4.7||4||100
Kiwi|Kiwi|61|0.9|10.1|0.5|3.9||75|1
Melone|Melone;Wassermelone;Honigmelone|35|0.6|7|0.4|0.2||||300|||200
Ananas|Ananas|46|0.5|9.4|0.1|1.4||||120|||60
Mango|Mango|60|0.7|12|0.5|1.7||200|0.5
Pfirsich|Pfirsich;Nektarine|39|0.7|8|0.1|1.7||125|1
Pflaume|Pflaume;Pflaumen;Zwetschge;Zwetschgen;Aprikose;Aprikosen|48|0.3|10.7|0.2|1.7||35|4
Kirschen|Kirschen;Süßkirschen|70|0.9|15.3|0.3|1.9||7||125
Avocado|Avocado|132|1.4|1.4|12.5|4.1||140|0.5
Obst|Obst;Früchte;Obstteller|64|0.7|12.7|0.5|2.1|0.1|||150
Datteln|Datteln;Feigen;Trockenobst;Trockenfrüchte|356|2.6|79.3|0.4|11.2||8|3
Rosinen|Rosinen|288|2.7|61.8|1|5.4||||20
Tomate|Tomate|22|1|3.3|0.1|1.3||80|1
Kirschtomaten|Kirschtomaten;Cocktailtomaten;Cherrytomaten;Kirschtomate|22|1|3.3|0.1|1.3||15|6
Gurke|Gurke;Salatgurke;Gurkenscheiben;Rohkost;Gemüsesticks;Rohkostteller|16|1.1|2|0.2|0.9||350||120
Gewürzgurke|Gewürzgurke;saure Gurke;Essiggurke;Spreewaldgurke;Cornichon|33|0.9|5.5|0|0.9||30|2
Paprika|Paprika;Paprikaschote;Paprikastreifen|28|0.8|4.4|0.2|2.2||150|1
Möhre|Möhre;Möhren;Karotte;Karotten|40|0.8|6.5|0.4|2.9||80|1
Radieschen|Radieschen|18|1.1|2.3|0.1|1.5||10|6
Oliven|Olive;Oliven|132|1.2|0|13.6|2.4||4|8
Bier|Bier;Pils;Pilsner;!Helles;!Export;!Lager;Lagerbier;Landbier;Kellerbier;Schwarzbier;Kölsch;Altbier;Zwickel;!Maß|38|0.4|2.2|0|0|3.9|||300/500/500||1
Weizenbier|Weizenbier;Hefeweizen;Weißbier;!Weizen|42|0.6|2.5|0|0|4.2|||300/500/500||1
Bier, alkoholfrei|alkoholfreies Bier;Bier alkoholfrei;alkoholfreies Weizen;Weizen alkoholfrei;alkoholfreies Weizenbier;alkoholfreies Hefeweizen;alkoholfreies Pils|18|0.4|3.7|0|0|0.2|||330/500/500||1
Radler|Radler;!Alster;Biermischgetränk;!Diesel;Alsterwasser;Berliner Weisse|38|0.2|5.7|0|0|1.9|||300/500/500||1
Bockbier|Bockbier;Weihnachtsbier;Starkbier;Doppelbock|49|0.9|2.1|0|0|5.3|||300/500/500||1
Malzbier|Malzbier;Malztrunk|43|0.4|10.3|0|0||||330||1
Rotwein|Rotwein;Wein|70|0.2|0.7|0|0|9.2|||100/200/250||1
Weißwein|Weißwein;Rosé;Roséwein;Riesling;Grauburgunder;Pinot Grigio;Chardonnay;Müller Thurgau|64|0.1|0.3|0|0|8.7|||100/200/250||1
Weinschorle|Weinschorle;Weißweinschorle|33|0.1|0.2|0|0|4.4|||200/250/400||1
Glühwein|Glühwein;Punsch;Feuerzangenbowle;Weihnachtspunsch;Kirschglühwein|96|0.2|8.2|0|0.1|8.5|||200||1
Eierpunsch|Eierpunsch|170|3.2|10.6|7.8|0|6.4|||200||1
Sekt|Sekt;Prosecco;Champagner;Crémant|75|0|2.1|0|0|9.3|||100||1
Sekt mit Orangensaft|Sekt mit Orangensaft;Sekt Orange;Mimosa|58|0.4|5.3|0|0.2|4.6|||100||1
Aperol Spritz|Aperol Spritz;Aperol;!Spritz;Lillet;Lillet Wild Berry;Campari Spritz|88|0|9.4|0|0|7.5|||200||1
Hugo|!Hugo|38|0|2.6|0|0|3.9|||200||1
Cocktail|Cocktail;Caipirinha;Pina Colada;Mai Tai;Sex on the Beach;Tequila Sunrise;Zombie;Long Island Iced Tea|92|0|6.1|0|0|9.6|||250||1
Longdrink|Longdrink;Gin Tonic;Mojito;Cuba Libre;Wodka Cola;Whisky Cola;Whiskey Cola;Cola Rum;Rum Cola;Wodka Energy;Moscow Mule;Mischgetränk|55|0|5.4|0|0|4.8|||250||1
Schnaps|Schnaps;!Korn;Doppelkorn;Wodka;!Rum;Whisky;Whiskey;Obstler;!Shot;!Gin;Tequila;Grappa;Ouzo;Raki;Weinbrand;Cognac;Goldkrone|231|0|0|0|0|33|||20/20/40||1
Kräuterlikör|Kräuterlikör;Likör;Jägermeister;Pfeffi;Pfefferminzlikör;Amaretto;Limoncello|282|0.1|28.8|0|0|23.6|||20/20/40||1
Eierlikör|Eierlikör;Baileys;Sahnelikör|294|4|27.1|7|0|15.2|||20/40/60||1
Cola|Cola;Coca Cola;Pepsi;Spezi;Mezzo Mix;Club Cola;Vita Cola;Energydrink;Energy Drink;Red Bull;!Energy;!Monster;Monster Energy|41|0|10.3|0|0||||200/330/500||1
Limonade|Limonade;Limo;Fanta;Sprite;Orangenlimonade;Zitronenlimonade;Brause;Fassbrause;Bionade;Softdrink;Erfrischungsgetränk;!Tonic;Bitter Lemon;Ginger Ale;Kinderpunsch;Vitamalz;Schorle süß|33|0|8.4|0|0||||200/330/500||1
Zuckerfreie Cola|Cola Zero;Cola Light;Zero Cola;Pepsi Max;!Zero;Coke Zero;zuckerfreie Limonade;Limo zuckerfrei;Zuckerfreie Cola|0|0|0|0|0||||200/330/500||1
Eistee|Eistee|25|0|6.2|0|0||||200/330/500||1
Orangensaft|Orangensaft;O-Saft;Saft;Apfelsaft;Multivitaminsaft;Fruchtsaft;Ananassaft;Maracujasaft;Kirschsaft;Grapefruitsaft|41|0.8|8.5|0|0.3||||200||1
Traubensaft|Traubensaft;Johannisbeersaft;Johannisbeernektar;Bananensaft;Kirschnektar|70|0.5|15.8|0.1|0.1||||200||1
Saftschorle|Apfelschorle;Apfelsaftschorle;Saftschorle;Fruchtschorle;Schorle;Johannisbeerschorle;Orangensaftschorle;Rhabarberschorle|26|0.1|6.1|0|0.2||||200/300/500||1
Smoothie|Smoothie|50|0.7|9.7|0.2|1.3||||250||1
Kaffee|Kaffee;schwarzer Kaffee;Filterkaffee;Americano;Kaffee schwarz|1|0.1|0|0|0.3||||150/200/300||1
Kaffee mit Milch|Kaffee mit Milch;Kaffee mit etwas Milch;Kaffee mit Schuss Milch|6|0.4|0.3|0.3|0.3||||150/200/300||1
Kaffee mit Milch und Zucker|Kaffee mit Milch und Zucker;Kaffee mit Zucker und Milch|10|0.2|1.9|0.1|0.3||||150/200/300||1
Zucker|Zucker;Würfelzucker;Zuckerwürfel;Zimt und Zucker;Zucker und Zimt;Zimtzucker|400|0|100|0|0||5|1||TL
Kaffee mit Zucker|Kaffee mit Zucker|9|0.1|1.9|0|0.3||||150/200/300||1
Cappuccino|Cappuccino;Milchkaffee;Café au Lait;Flat White;Cafe Creme mit Milch;Chai Latte;Matcha Latte;Café Latte|50|2.9|3.2|2.8|0.1||||180/200/300||1
Latte macchiato|Latte Macchiato;!Latte;Caffè Latte;Iced Latte|50|2.9|3.2|2.8|0.1||||200/300/400||1
Eiskaffee|Eiskaffee;Eisschokolade;Frappé;Frappuccino|116|1.9|7.5|8.6|0.2||||300||1
Espresso|Espresso;!Mokka|2|0.4|0|0|0.4||||30/40/80||1
Heiße Schokolade|Kakao;heiße Schokolade;Trinkschokolade;heißer Kakao|78|3.7|7.6|3.5|0.4||||200/250/350||1
Tee|Tee;Früchtetee;Kräutertee;Schwarztee;Pfefferminztee;Kamillentee;Grüntee;grüner Tee;schwarzer Tee|0|0|0|0|0||||200||1
Wasser|Wasser;Mineralwasser;Sprudel;Leitungswasser;Selters;Selter;Sprudelwasser|0|0|0|0|0||||200/300/500||1
Milch|Milch;Buttermilch;Kefir;Ayran|44|3.5|3.9|1.5|0||||200||1
Haferdrink|Haferdrink;Hafermilch;Sojamilch;Sojadrink;Mandelmilch;Mandeldrink|29|0.7|4|1|0.5||||200||1
Milchshake|Milchshake;!Shake;Milkshake;Bananenmilch;Erdbeermilch|78|3.7|7.6|3.5|0.4||||200/300/400||1
Kokosmilch|Kokosmilch|227|2.8|2.1|21.9|5||||100||1
Raclette|Raclette;Racletteabend;Raclette Abend|163|10.4|7.6|9.8|0.9||||600
Käsefondue mit Brot|Käsefondue|252|13.4|20.3|11.8|1.5|1|||370
Fleischfondue mit Beilagen|Fondue;Fleischfondue;Fondue Chinoise|223|15.3|10.4|13.1|1||||430
Fischfilet, gebraten|Fischfilet;Fisch;gebratener Fisch;Seelachs;Seelachsfilet;Rotbarsch;Rotbarschfilet;Kabeljau;Kabeljaufilet;Dorsch;Zander;Zanderfilet;Skrei;Steinbeißer;Pangasius;Heilbutt;Fischteller;Fischplatte|147|22|0|6.6|0||150|1
Saltimbocca|Saltimbocca;Saltimbocca alla Romana|194|21.6|0|11.9|0||||180
Ossobuco|Ossobuco;Osso Buco;Kalbshaxe;Beinscheibe|131|18.5|0.8|5.5|0.5|0.4|||280
Ragout fin|Ragout fin;Würzfleisch;Königinpastete|113|12.9|1.8|5.9|0.4|0.1|||200
Steak au four|Steak au four|175|20.8|0.7|9.8|0.2||260|1
Köfte|Köfte;Köfta;Adana Kebab;Adana Köfte;Adana;Suzukakia;Sutzukakia;Suzuki|251|19.1|1.2|18.8|0.2||60|3
Bifteki|Bifteki;gefülltes Bifteki|233|17|1|17.8|0.2||200|1
Kutteln, sauer|Kutteln;Kuttelflecke;Fleckesuppe;Kuttelsuppe;saure Kutteln;!Flecke|84|8.6|2.8|4.1|0.2||||300
Vitello Tonnato|Vitello Tonnato|237|25|1.2|14.6|0||||150
Carpaccio|Carpaccio;Rindercarpaccio;Carpaccio vom Rind|202|20.5|0|13.3|0||||120
Satay-Spieße|Satay;Saté;Satéspieße;Satay Spieße;Hähnchen Satay|214|29.7|2.4|9.2|1.1||45|4
Neinerlaa|Neinerlaa;Neunerlei;Erzgebirgisches Neunerlei;Weihnachtsneunerlei|141|7.9|8.4|7.9|1.7||||600
Labskaus|Labskaus|127|7.7|7.2|7.2|1||||350
Fleischeintopf|Pichelsteiner;Pichelsteiner Eintopf;Fleischeintopf;Irish Stew;Tajine;Tagine|94|5.2|6|5.1|1.7||||400
Minestrone|Minestrone|44|2.2|4|1.8|1.3||||250/350/450
Tom Kha Gai|Tom Kha Gai;Tom Kha;Kokossuppe;Kokos-Curry-Suppe|112|6.1|3.6|7.8|1.7||||350
Reisnudelsalat mit Rind|Bun Bo;Bun Bo Nam Bo;Reisnudelsalat|143|10.3|15.6|4.1|1||||380
Asiatische Nudelsuppe|Ramen;Pho;Udon;Udonsuppe;Udon Suppe;Bun Bo Hue;Laksa;asiatische Nudelsuppe|94|6.1|11|2.6|0.6||||550
Teigtaschen, asiatisch|Gyoza;Gyozas;Dim Sum;Wan Tan;Wantan;Jiaozi;Momos|190|10.1|7.8|12.7|2.1||25|6
Sommerrolle|Sommerrolle;Sommerrollen;Reispapierrolle|92|6|12.6|1.6|1||110|2
Samosa|Samosa;Samosas;Pakora|280|6.2|28.8|14.6|4.1||70|2
Palak Paneer|Palak Paneer;Saag Paneer|137|6.8|1|11.4|1.4||||350
Lassi|Lassi;Mango Lassi;Mangolassi;Trinkjoghurt;Joghurtdrink|96|3|13|3|1.2||||300||1
Sashimi|Sashimi|180|19.9|0|11.2|0||||120
Edamame|Edamame|161|10.8|5.1|10|3.5||||120
Kimchi|Kimchi|20|2|1.6|0.2|2||||80
Hummus|Hummus;Humus|324|5.9|8|28.5|5.9||||60
Shakshuka|Shakshuka;Schakschuka|139|5.2|2.9|11.6|0.9||||320
Kartoffel-Omelett|Tortilla;spanische Tortilla;Tortilla Española;Kartoffelomelett|160|5.3|15.5|8.1|1.8||||200
Taco|Taco;Tacos|257|15.9|12.9|15.5|0.5||112|3
Tapas, gemischt|Tapas;gemischte Tapas|161|5.9|10.8|9.9|2.1||||300
Bowl|Bowl;Buddha Bowl;Poke Bowl;Veggie Bowl;Salatbowl;Reisbowl;Lachsbowl|142|5.5|11.3|8|1.4||||400
Smoothie Bowl|Smoothie Bowl;Açai Bowl|100|1.8|16.5|2.1|2.2||||330
Eggs Benedict|Eggs Benedict;Eier Benedict|247|11.6|10.3|17.4|0.8||||270
Schnitzelbrötchen|Schnitzelbrötchen;Schnitzelsemmel;Schnitzel im Brötchen;Schnitzelweckle|232|15.6|20|9.5|1.5||200|1
Frikadellenbrötchen|Frikadellenbrötchen;Bulettenbrötchen;Fleischpflanzerlsemmel;Frikadelle im Brötchen;Bulette im Brötchen|257|14.4|21.9|12.1|1.6||170|1
Brotzeit|Brotzeit;Brotzeitplatte;Vesperplatte;Brotzeitteller|243|10.3|18.1|13.7|2.7||||260
Wurstplatte|Wurstplatte;Aufschnittplatte;Schlachteplatte;Wurstauswahl|228|19.2|0.2|16.6|0||||120
Käseplatte|Käseplatte;Käsebrett;Käseauswahl;Käseteller|379|22.5|0|31.6|0||||120
Obazda|Obazda;Obatzda;Obatzter|298|11.6|1.5|27.2|0.1||||80
Harzer Käse|Harzer Käse;Handkäse;Handkäse mit Musik;Harzer Roller;Sauermilchkäse;Stinkerkäse;!Harzer|128|30|0|0.5|0||||100
Kabanossi|Kabanos;Kabanossi;Cabanossi;Bifi;Minisalami;Pfefferbeißer;Sucuk;Chorizo|329|21.3|0|27.1|0||25|2
Landjäger|Landjäger|364|22.3|0|30.5|0||50|2
Austern|Auster;Austern|69|8|1.3|3.5|0||15|6
Hummer|Hummer;Languste|80|14.7|0|2.3|0||||150
Seitan|Seitan|199|28.4|4|7.2|2.1||||130
Brioche|Brioche;Brioches|427|10.4|38.4|25.1|2.8||50|1
Poffertjes|Poffertjes|267|8.3|30.1|12.1|2||12|12
Nougat|Nougat;Nugat|461|3.8|76.5|15.2|1.5||10||20
Kalter Hund|Kalter Hund;kalte Schnauze;Kekstorte|492|4.4|47.9|30.7|3||60|1
Zuckerwatte|Zuckerwatte|400|0|100|0|0||||30
Kandierter Apfel|kandierter Apfel;Liebesapfel;Paradiesapfel|120|0.3|27.6|0.4|1.9||180|1
Maronen|Maroni;Maronen;Marone;Esskastanien;Edelkastanien;heiße Maroni|229|3.2|44.8|2.1|9.1||10|10
Bowle|Bowle;Sangria;Kalte Ente;Erdbeerbowle|74|0.1|1.6|0|0|9.4|||200||1
Bubble Tea|Bubble Tea;Milchtee|49|0.7|10.8|0.3|0||||500||1
Isotonisches Getränk|Isotonisches Getränk;Iso-Drink;Isodrink;Isogetränk;Isostar;Gatorade;Powerade;Elektrolytgetränk;Sportgetränk|18|0.1|4.2|0|0||||500||1
Energie-Gel|Energy Gel;Energie Gel;Energiegel;Energygel;Gel|260|0|65|0|0||40|1
Proteinshake mit Milch|Proteinshake;Eiweißshake;Protein Shake;Eiweiß Shake;Proteindrink;Whey Shake;Proteinshake mit Milch;Eiweißshake mit Milch;Whey mit Milch|75|10.2|4.1|1.9|0.1||||330||1
Proteinshake mit Wasser|Proteinshake mit Wasser;Eiweißshake mit Wasser;Protein Shake mit Wasser;Whey mit Wasser|35|7|0.6|0.5|0.1||||330||1
Proteinpulver|Proteinpulver;Eiweißpulver;Whey;Whey Protein|390|78|7|6|1||||30
Proteinriegel|Proteinriegel;Eiweißriegel;Protein Riegel|415|32.8|40.5|12.1|4.3||50|1
Proteinpudding|Proteinpudding;Protein Pudding;High Protein Pudding;Eiweißpudding|85|10|7.6|1.5|0||||200
Kohlrabi|Kohlrabi|28|1.9|3.9|0.2|1.5||200||150
Chinakohl, gedünstet|Chinakohl;Pak Choi;Pak Choy;Mangold|46|1.4|1.3|3.5|1.4||||150
Buchweizen, gekocht|Buchweizen|115|4.4|21|1|1.9||||180
Zwiebeln, gebraten|Zwiebel;Zwiebeln|66|1.7|9.4|1.8|2.2||60||50
Fertigterrine|!Terrine;Minuten Terrine;Minutenterrine;Cup Noodles;Instantnudelsuppe|93|2.7|13.1|3.1|1||||300
Walnüsse|Walnuss;Walnüsse;Walnusskerne;Pekannüsse|721|16.1|3|70.6|4.6||5||30
Raclette-Pfännchen|Raclettepfännchen;Raclette Pfännchen|163|10.4|7.6|9.8|0.9||110|5
Crème fraîche|Creme fraiche;Schmand;saure Sahne;Sauerrahm|265|2.4|2.6|27|0||||30
`.trim();
