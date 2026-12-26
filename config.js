// Hier stehen alle Inhalte der Seite. Zum Anpassen nur diese Datei ändern.
const CONFIG = {
  name: "AbraJB",
  discord: "AbraJB", // wird beim Klick kopiert
  // Lange Zahl, nicht der Name: Discord > Einstellungen > Erweitert > Entwicklermodus an, dann Rechtsklick auf dich > "Benutzer-ID kopieren".
  // Dazu einmal https://discord.gg/UrXF2cfJ7F beitreten. Leer = kein Live-Status auf der Seite.
  discordId: "824036729932873748",
  twitch: "abrajb", // zeigt "Jetzt live", solange der Kanal streamt. Leer = aus
  zaehler: true, // Besucherzähler ganz unten, false = aus
  geist: true, // kleiner Geist, der über die Seite schwebt und Tipps zu den Geheimcodes gibt, false = aus
  // Deine Rekorde auf der Games-Seite, ab 1 müssen die Besucher sie schlagen. 0 = noch keiner
  rekorde: { axt: 0, skill: 0, geo: 0, aim: 12025 },
  // art: "steam", "twitch", "instagram", "youtube" oder "tiktok"
  links: [
    { art: "steam", text: "Steam", url: "https://steamcommunity.com/id/abrajb/" },
    { art: "twitch", text: "Twitch", url: "https://www.twitch.tv/abrajb" },
    { art: "instagram", text: "Instagram", url: "https://www.instagram.com/_abrajb/" },
    { art: "youtube", text: "YouTube", url: "https://www.youtube.com/@AbraTheGhost" },
  ],
  // bild = 3D-Welt: "gewehr", "ziel", "kristall", "generator", "globus", "basis", "tresor"
  // rang steht als "Höchster Rang: …", titel ohne Zusatz
  // Weitere fertige Welten: "ring" (Schwert), "block" (Insel), "ball" (Auto und Ball)
  // zeit: {n} wird durch die Stunden ersetzt und hochgezählt
  spiele: [
    { name: "Counter-Strike", bild: "gewehr", stunden: 3500, zeit: "{n}+ Std.", rang: "Global Elite bzw. 25.000", info: "" },
    { name: "Valorant", bild: "ziel", stunden: 1500, zeit: "{n}+ Std.", rang: "Platinum 1", info: "Brimstone Main" },
    { name: "League of Legends", bild: "kristall", stunden: 30, zeit: "ca. {n} Std.", rang: "Iron 2", info: "Support Main" },
    { name: "Dead by Daylight", bild: "generator", stunden: 500, zeit: "{n}+ Std.", rang: "Iridescent 1", info: "The Huntress Main" },
    { name: "GeoGuessr", bild: "globus", stunden: 700, zeit: "{n}+ Std.", rang: "Champion", info: "No Move Player" },
    { name: "Wardogs", bild: "basis", stunden: 240, zeit: "{n}+ Std.", titel: "Beta Tester", info: "Base Builder" },
    { name: "Rob Run", bild: "tresor", stunden: 200, zeit: "{n}+ Std.", titel: "700+ Years Jail Time", info: "Raider" },
  ],
  // Eigene Programme im Bereich "Developing". Nur "name" und "text" sind Pflicht:
  // {
  //   name: "Mein Programm", text: "Was es kann, in ein bis zwei Sätzen.",
  //   sprache: "Python", version: "1.0", groesse: "12 MB",
  //   download: "downloads/mein-programm.zip",  // Datei im Ordner downloads oder ein Link
  //   testen: "projekte/mein-spiel/index.html", // läuft direkt auf der Seite, Links öffnen einen neuen Tab
  //   code: "https://github.com/…", bild: "projekte/mein-spiel/bild.jpg",
  //   handy: true, bilder: ["projekte/app/1.webp", "projekte/app/2.webp"], // Handy-App: zeigt ein Handy statt des Laptops
  //   deko: "einkauf", // was um das Handy schwebt, ohne Angabe Kugeln
  //   hinweis: "Kleine Zeile unter den Knöpfen",
  //   vergleich: { laeden: ["Laden A", "Laden B"], liste: [["Milch", [1.09, 1.25]]] }, // animierter Preisvergleich mit Beispielpreisen
  // },
  projekte: [
    {
      name: "ShopSmart",
      text: "Schreib deine Einkaufsliste und ShopSmart rechnet für dich: Die App vergleicht die aktuellen Angebote und zeigt dir, wo dein ganzer Einkauf am wenigsten kostet. Mit Preisalarm, Barcode-Scanner und Sparübersicht.",
      sprache: "Android", version: "2.1 Beta", groesse: "188 MB",
      download: "https://github.com/AbraJB/dm2k.de/releases/download/shopsmart-2.1.0/ShopSmart.apk", hinweis: "Android fragt beim ersten Mal, ob du Apps aus dieser Quelle installieren möchtest.",
      handy: true, bilder: ["projekte/shopsmart/1.webp", "projekte/shopsmart/2.webp"], deko: "einkauf",
      vergleich: { laeden: ["Laden A", "Laden B", "Laden C"], liste: [["Milch", [1.09, 1.25, 1.19]], ["Butter", [2.39, 1.79, 1.99]], ["Brot", [1.49, 1.79, 1.35]], ["Tomaten", [1.99, 1.69, 2.29]]] },
    },
  ],
  // Seite von FuZzWork Studio (fws.html, erreichbar unter dm2k.de/fws)
  studio: {
    name: "FuZzWork Studio", text: "Ich entwickle hier allein: Shooter, Adventures und Incremental Games.",
    // Neues Spiel = neuer Eintrag. "kurz" ist die Sprungmarke, zum Beispiel dm2k.de/fws#lettuce
    spiele: [
      {
        name: "Lettuce Go Boom", kurz: "lettuce",
        text: "Ein ganzes Tal voller Salat, und du darfst alles ernten. Du fängst mit bloßen Händen an, später helfen Sauger, Roboter und Drohnen, und irgendwann nimmst du einfach Sprengstoff. Nur der wütende Salatkopf hat etwas dagegen.",
        bald: true, // zeigt "Erscheint bald" statt Download, Version und Hinweisen. Zum Release: Zip in den Zweig "downloads" legen und diese Zeile löschen.
        sprache: "Windows", version: "0.9.5", groesse: "62 MB",
        logo: "projekte/lettuce/schriftzug.webp", bild: "projekte/lettuce/bild2.webp",
        schleife: "projekte/lettuce/schleife2.mp4", // kurzer stummer Film auf dem Laptop (16:10)
        deko: "salat", // Salatköpfe schweben um den Laptop
        knall: [11.1, 12.6], // Sekunden der Schleife: Hier platzt der wütende Kopf, hier fliegt Salat aus dem Bildschirm
        trailer: { gross: "projekte/lettuce/trailer2.mp4", klein: "projekte/lettuce/trailer2-klein.mp4" }, // klein ist fürs Handy
        download: "https://github.com/AbraJB/dm2k.de/raw/downloads/LettuceGoBoom-0.9.5-Windows.zip", // liegt im eigenen Zweig "downloads"
        hinweis: "Für Windows 10 und 11. Zip entpacken und LettuceGoBoom.exe starten. Falls Windows warnt, klick auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.",
        // Unity verlangt diesen Hinweis samt Link, solange das Spiel zum Herunterladen angeboten wird
        datenschutz: { text: "Datenschutz: Das Spiel ist mit Unity gebaut. Beim Spielen kann Unity technische Daten erhalten, etwa Angaben zu deinem Gerät und deine IP-Adresse. Ich selbst bekomme aus dem Spiel keine Daten.", link: "Datenschutzerklärung von Unity", url: "https://unity.com/legal/game-player-and-app-user-privacy-policy" },
        bilder: [
          ["projekte/lettuce/explosion.webp", "Der Salatwerfer räumt ein halbes Feld auf einmal ab."],
          ["projekte/lettuce/wuetend.webp", "Wird er rot, solltest du laufen."],
          ["projekte/lettuce/ernte.webp", "Am Anfang erntest du Kopf für Kopf."],
          ["projekte/lettuce/roboter.webp", "Roboter sammeln ein, was herumliegt."],
          ["projekte/lettuce/drohnen.webp", "Drohnen bringen volle Kisten weg."],
        ],
      },
    ],
  },
  projekteLeer: "Hier kommen bald meine eigenen Programme zum Herunterladen und Testen.",
  setup: [
    ["Gehäuse", "NZXT H6 Flow RGB", "https://amzn.to/4vkUdIk"],
    ["Mainboard", "Gigabyte B650M Gaming Plus WiFi", "https://amzn.to/4sq2yrr"],
    ["Grafikkarte", "AMD Radeon RX 9060 XT 16 GB", "https://amzn.to/48xFaB3"],
    ["Prozessor", "AMD Ryzen 5 7500F", "https://amzn.to/41RDGhn"],
    ["CPU-Kühler", "be quiet! Pure Rock 3 LX", "https://amzn.to/3O0hPBb"],
    ["Arbeitsspeicher", "32 GB DDR5-6000 CL30 Kingston/Corsair", "https://amzn.to/4tg584J"],
    ["SSD", "2 TB NVMe WD Blue SN5000", "https://amzn.to/4cuWh91"],
    ["Netzteil", "650 W be quiet! System Power 11 B 80+ Bronze", "https://amzn.to/4vhJuhB"],
  ],
  setupHinweis: "Die Links führen zu Amazon.",
  // Bereich "Anime". Die Tierlist sortiert sich nach "wertung": 10 = S, 9 = A, 8 = B, 7 = C, darunter D.
  // status: "schaue", "fertig", "pause", "geplant" oder "abgebrochen". "folge" ist die Folge, bei der ich bin.
  // Mit automatisch: true kommt die Liste aus anime.json, das alle drei Stunden von MyAnimeList geholt wird (.github/workflows/anime.yml).
  // Einträge hier unten ergänzen sie dann über die "id" von MyAnimeList: eigener Name, eigenes Motiv oder eine höhere Folge. Einträge ohne id kommen zusätzlich dazu.
  // motiv: strohhut, karten, dolche, schatten, kugeln, schloss, visier, rose, magie, stab, sense, maul, totenkopf, maske oder wasser, ohne Angabe entsteht ein Cover aus den Anfangsbuchstaben.
  anime: {
    profil: "https://myanimelist.net/animelist/AbraJB", automatisch: true,
    liste: [
      { id: 21, name: "One Piece", status: "schaue", folge: 1180, wertung: 10, motiv: "strohhut" },
      { id: 11061, name: "Hunter x Hunter", status: "fertig", wertung: 9, motiv: "karten" },
      { id: 58567, name: "Solo Leveling 2", status: "fertig", wertung: 9, motiv: "schatten" },
      { id: 52299, name: "Solo Leveling", status: "fertig", wertung: 8, motiv: "dolche" },
      { id: 59654, name: "Jujutsu Kaisen: Hidden Inventory", status: "pause", motiv: "kugeln" },
      { id: 11757, name: "Sword Art Online", status: "fertig", wertung: 9, motiv: "schloss" },
      { id: 21881, name: "Sword Art Online II", status: "fertig", wertung: 9, motiv: "visier" },
      { id: 36474, name: "Sword Art Online: Alicization", status: "fertig", wertung: 8, motiv: "rose" },
      { id: 59062, name: "Gachiakuta", status: "fertig", wertung: 9, motiv: "maske" },
      { id: 53439, name: "Berserk of Gluttony", status: "fertig", wertung: 8, motiv: "maul" },
      { id: 36407, name: "Wise Man's Grandchild", status: "fertig", wertung: 7, motiv: "magie" },
      { id: 37744, name: "Isekai Cheat Magician", status: "fertig", wertung: 7, motiv: "stab" },
      { id: 51064, name: "Black Summoner", status: "schaue", folge: 4, wertung: 7, motiv: "sense" },
      { id: 60732, name: "The Water Magician", status: "schaue", folge: 2, wertung: 7, motiv: "wasser" },
      { id: 58172, name: "Let This Grieving Soul Retire", status: "schaue", folge: 7, wertung: 6, motiv: "totenkopf" },
    ],
  },
  // Gästebuch: Speicher ist das kostenlose Supabase-Projekt "dm2k-website". Der Schlüssel hier darf öffentlich sein.
  // Neue Grüße gibst du auf freigabe.html frei, mit deinem geheimen Link. Zeile löschen = kein Gästebuch
  gaestebuch: { url: "https://vpftqlquhvipiyykfdic.supabase.co", key: "sb_publishable_PPvJY9yuMU4pJjpVKFqX2g_jpIY8qSw" },
  // Englische Fassung: links der deutsche Text genau wie auf der Seite, rechts die Übersetzung.
  // Fehlt ein Text hier, bleibt er auch im englischen Modus deutsch.
  englisch: {
    "Gästebuch": "Guestbook", "Einträge im Gästebuch": "Guestbook entries", "Dein Name": "Your name", "Dein Gruß": "Your message", "Kartenfarbe": "Card colour", "Grün": "Green", "Violett": "Violet", "Weiß": "White", "Karte abschicken": "Send card", "Platz für deinen Gruß": "Room for your message", "Dein Gruß erscheint für alle sichtbar, sobald AbraJB ihn freigegeben hat.": "Everyone can see your message once AbraJB has approved it.", "Schreib noch einen Gruß dazu.": "Please add a message.", "Schreib noch deinen Namen dazu.": "Please add your name.", "Wird abgeschickt.": "Sending.", "Danke! AbraJB schaut kurz drüber, dann sehen ihn alle.": "Thanks! AbraJB will take a quick look, then everyone can see it.", "Links sind im Gästebuch nicht erlaubt.": "Links are not allowed in the guestbook.", "Gerade sind viele Grüße unterwegs. Versuch es in einer Stunde noch mal.": "Lots of messages are on their way right now. Please try again in an hour.", "Der Gruß ist zu lang.": "The message is too long.", "Das hat nicht geklappt. Dein Gruß steht noch da, versuch es gleich noch mal.": "That didn't work. Your message is still there, please try again in a moment.",
    "Meine Spiele": "My games", "Mein Setup": "My setup", "Lust auf eine Runde?": "Up for a game?", "Klicken zum Starten": "Click to start",
    "Höchster Rang: ": "Highest rank: ", "Global Elite bzw. 25.000": "Global Elite / 25,000",
    "{n}+ Std.": "{n}+ hrs", "ca. {n} Std.": "about {n} hrs",
    "Gehäuse": "Case", "Mainboard": "Motherboard", "Grafikkarte": "Graphics card", "Prozessor": "Processor", "CPU-Kühler": "CPU cooler", "Arbeitsspeicher": "Memory", "Netzteil": "Power supply",
    "Die Links führen zu Amazon.": "The links go to Amazon.",
    "Hier kommen bald meine eigenen Programme zum Herunterladen und Testen.": "My own programs are coming soon, ready to download and try out.",
    "Schreib deine Einkaufsliste und ShopSmart rechnet für dich: Die App vergleicht die aktuellen Angebote und zeigt dir, wo dein ganzer Einkauf am wenigsten kostet. Mit Preisalarm, Barcode-Scanner und Sparübersicht.": "Write your shopping list and ShopSmart does the maths: the app compares current offers and shows where your whole basket costs the least. With price alerts, a barcode scanner and a savings overview.",
    "Ein ganzes Tal voller Salat, und du darfst alles ernten. Du fängst mit bloßen Händen an, später helfen Sauger, Roboter und Drohnen, und irgendwann nimmst du einfach Sprengstoff. Nur der wütende Salatkopf hat etwas dagegen.": "A whole valley full of lettuce, and all of it is yours to harvest. You start with your bare hands, then a vacuum, robots and drones lend a hand, and at some point you just use explosives. Only the angry lettuce objects.",
    "Datenschutz: Das Spiel ist mit Unity gebaut. Beim Spielen kann Unity technische Daten erhalten, etwa Angaben zu deinem Gerät und deine IP-Adresse. Ich selbst bekomme aus dem Spiel keine Daten.": "Privacy: the game is built with Unity. While you play, Unity may receive technical data such as details about your device and your IP address. I receive no data from the game myself.", "Datenschutzerklärung von Unity": "Unity privacy policy",
    "Trailer ansehen": "Watch trailer", "Zum Spiel": "See the game", "Erscheint bald": "Coming soon", "Bilder aus dem Spiel": "Pictures from the game", "Intro mit Ton abspielen": "Play the intro with sound",
    "Ich entwickle hier allein: Shooter, Adventures und Incremental Games.": "A one-person studio making shooters, adventures and incremental games.",
    "Der Salatwerfer räumt ein halbes Feld auf einmal ab.": "The lettuce launcher clears half a field in one go.", "Wird er rot, solltest du laufen.": "When he turns red, run.", "Am Anfang erntest du Kopf für Kopf.": "You start by harvesting head by head.", "Roboter sammeln ein, was herumliegt.": "Robots pick up whatever is lying around.", "Drohnen bringen volle Kisten weg.": "Drones carry the full crates away.", "Für Windows 10 und 11. Zip entpacken und LettuceGoBoom.exe starten. Falls Windows warnt, klick auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.": "For Windows 10 and 11. Unzip it and start LettuceGoBoom.exe. If Windows shows a warning, click “More info”, then “Run anyway”.",
    "Der Download ist gleich da.": "The download will be here shortly.", "Android fragt beim ersten Mal, ob du Apps aus dieser Quelle installieren möchtest.": "Android will ask once whether you want to install apps from this source.",
    "Laden A": "Shop A", "Laden B": "Shop B", "Laden C": "Shop C", "Milch": "Milk", "Butter": "Butter", "Brot": "Bread", "Tomaten": "Tomatoes", "Günstigster": "Cheapest",
    "Herunterladen": "Download", "Download gestartet": "Download started", "Im Browser testen": "Try in browser", "Code ansehen": "View code", "Neuer Tab": "New tab", "Schließen": "Close", "Programm testen": "Try the program",
    "Discord-Name kopieren": "Copy Discord name", "Discord-Name kopiert.": "Discord name copied.", "Kopiert!": "Copied!",
    "Schaue ich gerade": "Watching right now", "Fertig geschaut": "Finished", "Pausiert": "On hold", "Will ich noch schauen": "Plan to watch", "Abgebrochen": "Dropped", "Folge": "Episode", "von 10": "out of 10", "Noch keine Wertung": "Not rated yet",
    "Pause": "Paused", "Gesehen": "Seen", "weitere": "more", "Geplant": "Planned", "Abbruch": "Dropped", "Meine Liste auf MyAnimeList": "My list on MyAnimeList",
    "Besuche auf dieser Seite": "Visits to this page",
    "Musik": "Music", "Lautstärke": "Volume", "Musik einschalten": "Turn music on", "Musik ausschalten": "Turn music off", "Spiel wählen": "Choose a game",
    "Spielt gerade {x}": "Playing {x} right now", "Hört gerade {x}": "Listening to {x} right now", "Gerade online": "Online right now", "Jetzt live": "Live now",
    "20 Sekunden. Triff so viele Ziele, wie du kannst.": "20 seconds. Hit as many targets as you can.", "Spiel starten": "Start game", "Nochmal": "Play again",
    "Violette Ziele sind kleiner und geben mehr Punkte.": "Violet targets are smaller and worth more points.", "Punkte": "points", "Treffer": "hits", "Genauigkeit": "accuracy", "Dein Rekord": "Your best", "Rekord von AbraJB": "AbraJB's record",
    "Alle Games": "All games", "Hauptseite": "Main page", "Dein Browser zeigt hier leider kein 3D.": "Sorry, your browser can't show 3D here.",
    "20 Sekunden Schießstand. Triff so viele Ziele, wie du kannst.": "20 seconds on the range. Hit as many targets as you can.",
    "Axtwurf": "Axe throw", "Axt aufladen, zielen, flüchtende Survivor treffen.": "Charge the axe, aim, hit fleeing survivors.", "Halten zum Aufladen, loslassen zum Werfen. Je weiter der Wurf, desto mehr Punkte.": "Hold to charge, release to throw. The longer the throw, the more points.",
    "Die Axt fliegt im Bogen: Ziel weit weg etwas höher und dorthin, wo der Survivor gleich ist.": "The axe flies in an arc: at long range aim a little higher and where the survivor is about to be.", "Halten, ziehen, loslassen. Die Axt fliegt im Bogen: Ziel weit weg etwas höher und ein Stück voraus.": "Hold, drag, release. The axe flies in an arc: at long range aim a little higher and ahead.",
    "Nachladen": "Reloading", "Weitwurf!": "Long shot!", "weitester Wurf": "longest throw",
    "Drück im richtigen Moment. Ein Fehler, und der Generator explodiert.": "Press at the right moment. One mistake and the generator explodes.", "Drück, wenn der Zeiger im markierten Feld ist. Ein Fehler, und der Generator explodiert.": "Press while the needle is in the marked zone. One mistake and the generator explodes.",
    "Leertaste oder Mausklick. Der schmale grüne Teil am Anfang zählt dreifach.": "Space bar or mouse click. The narrow green part at the start counts triple.", "Tipp irgendwo hin. Der schmale grüne Teil am Anfang zählt dreifach.": "Tap anywhere. The narrow green part at the start counts triple.",
    "Tipp": "Tap", "Leertaste": "Space", "Perfekt": "Perfect", "perfekt": "perfect", "Generator repariert": "generator repaired", "Generatoren repariert": "generators repaired",
    "Ort oder Umriss erkennen und den Pin auf den Globus setzen.": "Recognise the place or outline and drop your pin on the globe.", "Erkenne den Ort oder das Land und setz deinen Pin. Je näher, desto mehr Punkte.": "Recognise the place or country and drop your pin. The closer, the more points.",
    "5 Runden, bis zu 5.000 Punkte pro Runde. Ziehen dreht den Globus, das Mausrad zoomt.": "5 rounds, up to 5,000 points each. Drag to turn the globe, scroll to zoom.", "5 Runden, bis zu 5.000 Punkte pro Runde. Ziehen dreht den Globus, zwei Finger zoomen.": "5 rounds, up to 5,000 points each. Drag to turn the globe, pinch to zoom.",
    "Näher ran": "Zoom in", "Weiter weg": "Zoom out", "Raten": "Guess", "Weiter": "Next", "Ergebnis": "Result", "Volltreffer!": "Spot on!", "daneben.": "off.", "Kein Pin gesetzt. 0 Punkte.": "No pin placed. 0 points.",
    "Der Globus wird geladen.": "Loading the globe.", "Die Karte konnte nicht geladen werden. Bitte versuch es noch mal.": "The map could not be loaded. Please try again.", "Pin sitzt. Du kannst ihn noch versetzen.": "Pin placed. You can still move it.", "Tipp auf den Globus.": "Tap the globe.", "Klick auf den Globus, wo das ist.": "Click the globe where this is.",
    "Welches Land ist das?": "Which country is this?", "Aufnahme aus dem All: NASA": "Photo from space: NASA", "Von 25.000 möglichen. Beste Runde:": "Out of a possible 25,000. Best round:",
    "Neuer eigener Rekord!": "New personal best!", "Du hast AbraJB geschlagen!": "You beat AbraJB!", "Geheimcode {x} gefunden": "Secret code {x} found", "{n} von {m}": "{n} of {m}",
    "Auf dieser Seite sind {m} Geheimcodes versteckt. Tipp doch mal was.": "There are {m} secret codes hidden on this page. Try typing something.",
    "Auf dieser Seite sind {m} Geheimcodes versteckt. Tipp mal öfter auf den Namen unter der Tastatur.": "There are {m} secret codes hidden on this page. Try tapping the name below the keyboard a few times.",
    "OFFEN": "OPEN", "ideeHaben": "haveIdea", "programmieren": "writeCode", "testen": "test", "projekt": "project", "sprache": "language", "starten": "run",
  },
  // Audiodateien, laufen nacheinander und dann wieder von vorn
  musik: ["musik/teil1.mp3", "musik/teil2.mp3"],
};
