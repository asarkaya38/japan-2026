// Trip data. Edit freely: the app reads everything from here.
// halal: certified | muslim (Muslim-owned / fully halal) | friendly (halal menu, mixed kitchen) | verify | no
// booking: required | recommended | (omit)
// savedBy: "me" (Ahmet Şemi) | "wife" (Xiwen) | "suggested"
(function () {
  const P = (id, name, city, cat, o = {}) => Object.assign({ id, name, city, cat }, o);

  const cities = {
    kyoto: { name: "Kyoto", lat: 35.0037, lng: 135.7680 },
    uji: { name: "Uji", lat: 34.8893, lng: 135.8077 },
    nara: { name: "Nara", lat: 34.6851, lng: 135.8400 },
    osaka: { name: "Osaka", lat: 34.6937, lng: 135.5023 },
    kobe: { name: "Kobe", lat: 34.6946, lng: 135.1955 },
    tokyo: { name: "Tokyo", lat: 35.6812, lng: 139.7671 },
    narita: { name: "Narita", lat: 35.7720, lng: 140.3929 },
    travel: { name: "Travel day", lat: 35.0, lng: 137.0 },
    other: { name: "Off-route", lat: 35.5, lng: 138.0 },
  };

  const places = [
    // ---------- Hotels & hubs ----------
    P("h-kyoto", "Yukari Kyoto (guesthouse)", "kyoto", "hotel", { area: "Shimogyo · Shijō/Gojō", addr: "38 Kameyacho, Shimogyo Ward, Kyoto 600-8451", lat: 34.9988, lng: 135.7556, station: "Subway Gojō (8 min) · Hankyu Karasuma (10 min)", hours: "Check-in 16:00–22:00 (some listings say 24:00) · check-out by 10:00", notes: "Dec 10–15 (5 nights). Small guesthouse whose front desk may only be staffed 16:00–22:00. Message them your flight (UA837, lands 15:05) and ETA (~20:30) before you fly, and ask (1) what to do if you're late, (2) whether you can leave your carry-ons after check-out on Dec 15. From Kyoto Station: taxi ~10 min (~¥1,200–1,500), subway 1 stop to Gojō, or bus 50 to Nishinotōin-Matsubara.", bookUrl: "http://yukari-kyoto.jp/" }),
    P("h-osaka", "U-Heim Osaka Nishi-Umeda (apartment)", "osaka", "hotel", { area: "Edobori · Nishi Ward", addr: "1-23-24 Edobori, Nishi Ward, Osaka 550-0002 (Villa Edobori)", lat: 34.6890, lng: 135.4945, station: "Higobashi (Yotsubashi Line) ~5 min · Osaka/Umeda ~15–20 min walk", notes: "Dec 15–17 (2 nights). It's a serviced APARTMENT, not a staffed hotel: get the self check-in / key instructions in advance and ask whether you can drop bags before check-in and leave them after check-out. Taxi Osaka Station → here ~10 min." }),
    P("h-tokyo", "Tosei Hotel Cocone Kanda", "tokyo", "hotel", { area: "Kanda", addr: "3-2-10 Uchikanda, Chiyoda City, Tokyo 101-0047", lat: 35.6927, lng: 139.7693, station: "JR Kanda West Exit (3 min) · 1 stop / 2 min to Tokyo Station", hours: "Check-in 15:00 · check-out 10:00 (14:00 / 11:00 if booked direct)", notes: "Dec 17–20 (3 nights). 24-hour front desk: you can drop bags on arrival (Dec 17 ~11:00) and after check-out on Dec 20. Bag storage is easy with carry-ons.", bookUrl: "https://tosei-hotel.co.jp/kanda/" }),
    P("x-nrt", "Narita Airport Terminal 1", "narita", "transport", { area: "United uses T1 (South Wing)", lat: 35.7720, lng: 140.3929, notes: "UA837 lands 15:05 Dec 10; UA838 departs 16:55 Dec 20 (both T1 South Wing). JR/N'EX station is in B1. Prayer rooms: Central Building 3F (before security) and 2F (after security)." }),
    P("nrt-kineya", "Kineya Mugimaru (halal udon) · Narita T1", "narita", "food", { area: "T1 Central Building 5F (before security)", lat: 35.7722, lng: 140.3925, halal: "certified", price: "~¥800–1,500", hours: "Last order 20:30", notes: "The only halal-certified kitchen in Terminal 1 (Kyoto Halal Council client list). There's nothing halal after security, so eat here before you go through on Dec 20." }),
    P("x-kyotostn", "Kyoto Station", "kyoto", "transport", { area: "Kyoto Station", lat: 34.9858, lng: 135.7588, notes: "Shinkansen, JR lines to Uji/Nara/Osaka, Kintetsu to Nara, buses. Taxi rank at the Hachijō (south) and Karasuma (north) exits." }),
    P("x-shinosaka", "Shin-Osaka Station", "osaka", "transport", { area: "Shin-Osaka", lat: 34.7334, lng: 135.5001, notes: "Dec 17 departure: Nozomi 242 at 8:06. From the apartment: taxi ~15–20 min (~¥2,500–3,000), or Higobashi → Yotsubashi Line → transfer to Midōsuji Line at Umeda/Nishi-Umeda → Shin-Osaka (~30 min with a walk)." }),
    P("x-tokyostn", "Tokyo Station", "tokyo", "transport", { area: "Marunouchi", lat: 35.6812, lng: 139.7671, notes: "Shinkansen arrival Dec 17 (10:33). N'EX to Narita on Dec 20. JR Kanda (hotel) is one stop on the Yamanote/Chūō line." }),

    // ---------- KYOTO: saved ----------
    P("k-gyoen", "Kyoto Gyoen National Garden (Imperial Palace Park)", "kyoto", "garden", { area: "Imperial Palace", addr: "3 Kyotogyoen, Kamigyo Ward, Kyoto", lat: 35.02306, lng: 135.76345, savedBy: ["wife"], station: "Subway Marutamachi / Imadegawa", hours: "Park 24h · Imperial Palace grounds ~9:00–15:20 (last entry ~14:40), CLOSED MONDAYS", price: "Free", notes: "Huge, calm park around the Imperial Palace. The palace grounds are free with walk-in entry (bring passport). Do it on a non-Monday." }),
    P("k-philo", "Philosopher's Path", "kyoto", "area", { area: "Higashiyama north", addr: "Shishigatani Teranomaecho, Sakyo Ward", lat: 35.02662, lng: 135.79546, savedBy: ["wife"], mustSee: true, notes: "2 km canal-side walk between Ginkaku-ji and Nanzen-ji. Best early morning. Pairs with Ginkaku-ji, Nanzen-ji and Murin-an." }),
    P("k-nijo", "Nijō Castle", "kyoto", "sight", { area: "Central", addr: "541 Nijojocho, Nakagyo Ward", lat: 35.01404, lng: 135.74843, savedBy: ["wife"], mustSee: true, station: "Subway Nijōjō-mae", hours: "8:45–17:00 (last entry 16:00) · CLOSED TUESDAYS in Dec", price: "~¥1,300 incl. Ninomaru Palace", notes: "Shogun's palace with 'nightingale floors'. Allow 1.5 h. Closed on Tuesday Dec 15, so it's planned for Sunday Dec 13." }),
    P("k-photo", "Kyoto Museum of Photography", "kyoto", "museum", { area: "Higashiyama · Sanjō", addr: "374-2 Horiikecho, Higashiyama Ward", lat: 35.00994, lng: 135.78268, savedBy: ["wife"], notes: "Small gallery near Sanjō/Higashiyama. Check opening days before going (small galleries often close Mon/Tue)." }),
    P("k-murin", "Murin-an Garden", "kyoto", "garden", { area: "Nanzen-ji", addr: "31 Nanzenji Kusakawacho, Sakyo Ward", lat: 35.01163, lng: 135.78695, savedBy: ["wife"], hours: "~9:00–17:00 (shorter in winter)", price: "~¥600 (+ matcha set option)", notes: "Meiji-era strolling garden. Sit on the tatami veranda with matcha and a sweet. 5 min from Nanzen-ji." }),
    P("k-kinkaku", "Kinkaku-ji (Golden Pavilion)", "kyoto", "sight", { area: "Kita (northwest)", addr: "1 Kinkakujicho, Kita Ward", lat: 35.03937, lng: 135.72924, savedBy: ["wife"], mustSee: true, hours: "9:00–17:00", price: "¥500", notes: "Go at opening (9:00) to beat tour buses. ~45 min visit. Bus 205/101 or taxi from central Kyoto (~20–25 min)." }),
    P("k-ippodo", "Ippodo Tea Kyoto Main Store", "kyoto", "sweets", { area: "Teramachi · Nijō", addr: "52 Tokiwagicho, Nakagyo Ward", lat: 35.01446, lng: 135.76742, savedBy: ["wife"], hours: "~10:00–17:00", notes: "300-year-old tea shop. The Kaboku tearoom serves matcha with a wagashi; queue tickets go fast, so arrive near opening. Best place to buy matcha to take home." }),
    P("k-here", "here Kyoto", "kyoto", "coffee", { area: "Karasuma · Anenokōji", addr: "524 Anenishinotoincho, Nakagyo Ward", lat: 35.00922, lng: 135.75522, savedBy: ["wife"], notes: "Café saved by Xiwen, 10 min walk north of the hotel. Ask about ingredients for baked goods (butter/gelatin/alcohol)." }),
    P("k-agete", "agete · Daimaru Kyoto", "kyoto", "shop", { area: "Shijō Karasuma", addr: "Daimaru Kyoto 1F, 79 Tachiuri Nishimachi, Shimogyo Ward", lat: 35.00406, lng: 135.76189, savedBy: ["wife"], notes: "Jewelry brand (also at Daimaru Tokyo). Daimaru Kyoto also has HARBS on 3F and a food hall in the basement." }),
    P("k-apfr", "APFR Kyoto (Apothecary Fragrance)", "kyoto", "shop", { area: "Nijō · Gokomachi", addr: "439-1 Yamamotocho, Nakagyo Ward", lat: 35.01358, lng: 135.76660, savedBy: ["wife"], notes: "Fragrance / incense shop, 2 min from Ippodo." }),
    P("k-kurasu", "Kurasu Kyoto Stand", "kyoto", "coffee", { area: "Kyoto Station", addr: "552 Higashiaburanokojicho, Shimogyo Ward", lat: 34.98638, lng: 135.75385, savedBy: ["wife"], notes: "Specialty coffee 3 min from Kyoto Station (west side). Good stop when passing through the station." }),
    P("k-gokago", "GOKAGO", "kyoto", "coffee", { area: "Kiyomizu", addr: "2-258 Kiyomizu, Higashiyama Ward", lat: 34.99565, lng: 135.78185, savedBy: ["wife"], notes: "Café on the slope below Kiyomizu-dera, saved by Xiwen. Good break between Kiyomizu-dera and Sannenzaka." }),
    P("k-muge", "Salon de Muge", "kyoto", "sweets", { area: "Higashiyama · Kōdai-ji", addr: "524 Washiocho, Higashiyama Ward", lat: 35.00182, lng: 135.78156, savedBy: ["wife"], notes: "Tea salon near Kōdai-ji / Nene-no-michi, saved by Xiwen. Fits between Ninenzaka and Yasaka Shrine." }),
    P("k-nishiki", "Nishiki Market", "kyoto", "area", { area: "Central", addr: "Nishikikoji, Nakagyo Ward", lat: 35.00503, lng: 135.76472, savedBy: ["wife"], mustSee: true, hours: "Most stalls ~10:00–17:00 (many closed Wed/Sun)", notes: "Kyoto's 'kitchen'. Lots of pork, dashi, sake and mirin: stick to fresh fruit, tamagoyaki (ask about dashi), soy milk donuts, matcha sweets, pickles. Go before 15:00. Xiwen's umbrella shop, Hokusai Graphic, is inside the market (another branch is on Shijō in Gion)." }),
    P("k-smart", "Smart Coffee", "kyoto", "coffee", { area: "Teramachi", addr: "537 Tenshojimaecho, Nakagyo Ward", lat: 35.00945, lng: 135.76710, savedBy: ["wife"], hours: "~8:00–19:00 (lunch room upstairs)", notes: "Classic 1932 kissaten famous for hotcakes and French toast. Expect a queue. Great for coffee; save the hotcakes for an afternoon treat." }),
    P("k-harbs", "HARBS · Daimaru Kyoto", "kyoto", "sweets", { area: "Shijō Karasuma", addr: "Daimaru Kyoto 3F", lat: 35.00439, lng: 135.76137, savedBy: ["wife"], notes: "Famous fruit mille-crêpe cakes. Some cakes may contain gelatin or liqueur: ask (\"Gelatin / alcohol wa haitte imasu ka?\")." }),
    P("k-goodman", "Goodman Roaster Kyoto", "kyoto", "coffee", { area: "Kyoto Station north", addr: "115-2 Yadacho, Shimogyo Ward", lat: 35.00244, lng: 135.75567, savedBy: ["wife"], notes: "Coffee roaster ~5 min walk from your hotel. Easy morning coffee." }),

    // ---------- KYOTO: halal food ----------
    P("k-omakase", "Kyoto Omakase Sushi & Wagyu Halal Gion", "kyoto", "sushi", { area: "Gion", addr: "135 Tominagacho, Higashiyama Ward", lat: 35.00439, lng: 135.77380, savedBy: ["me", "wife"], halal: "friendly", booking: "required", price: "Entry course ¥43,780 pp incl. tax", notes: "You BOTH saved this. Omakase sushi + wagyu in Gion, planned as your special Kyoto dinner (Sun Dec 13). Pricey: the entry course is ¥43,780 pp.", halalNote: "Describes itself as Muslim-friendly / no pork, not halal-certified. Ask for no alcohol (mirin/sake) in your food." }),
    P("k-ayam", "Ayam-ya Halal Ramen & Rice Bowl Kyoto", "kyoto", "ramen", { area: "Shijō Ōmiya", addr: "470 Kannondocho, Nakagyo Ward", lat: 35.00433, lng: 135.75738, savedBy: ["me", "wife"], halal: "muslim", price: "~¥1,200–1,800", notes: "Halal chicken ramen, ~10 min walk from Yukari. Easy dinner on arrival night or any tired evening.", halalNote: "No official page found in 2026. Check recent Google reviews/hours before going. Backup: Honolu Premier Kyoto Station South." }),
    P("k-honolu", "Halal Ramen Honolu Premier · Kyoto Gion", "kyoto", "ramen", { area: "Kawaramachi · Pontochō", addr: "126 Saitocho, Shimogyo Ward", lat: 35.00305, lng: 135.77066, savedBy: ["me"], halal: "certified", price: "~¥1,300–2,000", notes: "Halal ramen near Shijō-Kawaramachi, by the Kamogawa river. Good Gion-area lunch/dinner without booking." }),

    // ---------- KYOTO: suggested sights ----------
    P("k-fushimi", "Fushimi Inari Taisha", "kyoto", "sight", { area: "Fushimi", lat: 34.9671, lng: 135.7727, savedBy: ["suggested"], mustSee: true, station: "JR Inari (2 stops from Kyoto on the Nara Line)", hours: "24h · free", notes: "Thousands of torii gates. Go by 7:30 AM; crowds thin out after Yotsutsuji viewpoint (~45 min up). It's on the JR Nara Line, so pair it with Uji." }),
    P("k-kiyomizu", "Kiyomizu-dera", "kyoto", "sight", { area: "Higashiyama", lat: 34.9949, lng: 135.7850, savedBy: ["suggested"], mustSee: true, hours: "6:00–18:00", price: "¥500", notes: "The famous wooden stage over the hillside. Walk down via Sannenzaka & Ninenzaka afterwards." }),
    P("k-sannenzaka", "Sannenzaka & Ninenzaka", "kyoto", "area", { area: "Higashiyama", lat: 34.9965, lng: 135.7810, savedBy: ["suggested"], mustSee: true, notes: "Preserved stone-paved slopes with shops, between Kiyomizu-dera and Kōdai-ji/Yasaka. Very crowded 11:00–16:00." }),
    P("k-ginkaku", "Ginkaku-ji (Silver Pavilion)", "kyoto", "sight", { area: "Higashiyama north", lat: 35.0270, lng: 135.7982, savedBy: ["suggested"], hours: "Dec–Feb 9:00–16:30", price: "¥500", notes: "Moss and sand garden at the north end of the Philosopher's Path." }),
    P("k-nanzen", "Nanzen-ji (+ aqueduct)", "kyoto", "sight", { area: "Higashiyama", lat: 35.0110, lng: 135.7932, savedBy: ["suggested"], hours: "Grounds free · Sanmon gate & Hojo ~¥600 each", notes: "Big Zen temple with a red-brick Meiji aqueduct (Suirokaku) that's free to see. South end of the Philosopher's Path." }),
    P("k-yasaka", "Yasaka Shrine", "kyoto", "sight", { area: "Gion", lat: 35.0037, lng: 135.7785, savedBy: ["suggested"], hours: "24h · free", notes: "Lanterns are lit after dark. Gateway to Gion and Maruyama Park." }),
    P("k-gion", "Gion · Hanamikōji Street", "kyoto", "area", { area: "Gion", lat: 35.0025, lng: 135.7750, savedBy: ["suggested"], mustSee: true, notes: "Historic geisha district. Best at dusk (17:00–19:00). Note: photography is banned on the private side lanes off Hanamikōji (fines). Stay on the main street and don't chase maiko." }),
    P("k-shirakawa", "Shirakawa Lane & Tatsumi Bridge", "kyoto", "area", { area: "Gion", lat: 35.0058, lng: 135.7752, savedBy: ["suggested"], notes: "The prettiest canal street in Kyoto, lantern-lit at night. 5 min from Hanamikōji." }),
    P("k-pontocho", "Pontochō Alley", "kyoto", "area", { area: "Kawaramachi", lat: 35.0050, lng: 135.7710, savedBy: ["suggested"], notes: "Narrow lantern-lit alley along the river. Most restaurants serve alcohol/pork; walk through for the atmosphere." }),
    P("k-arashiyama", "Arashiyama Bamboo Grove", "kyoto", "area", { area: "Arashiyama (west)", lat: 35.0170, lng: 135.6713, savedBy: ["suggested"], mustSee: true, notes: "Go at 7:30 or it's packed. Combine with Tenryū-ji garden (opens 8:30) and Togetsukyō Bridge. From the hotel: Hankyu from Karasuma to Arashiyama (~25 min, change at Katsura) or JR Sagano Line." }),
    P("k-tenryuji", "Tenryū-ji", "kyoto", "garden", { area: "Arashiyama", lat: 35.0157, lng: 135.6738, savedBy: ["suggested"], hours: "8:30–17:00", price: "¥500 garden", notes: "UNESCO Zen garden with its own back gate into the bamboo grove." }),
    P("k-kyotostnview", "Kyoto Station Skyway & rooftop", "kyoto", "view", { area: "Kyoto Station", lat: 34.9853, lng: 135.7585, savedBy: ["suggested"], price: "Free", notes: "Free rooftop garden and glass skywalk on top of Kyoto Station. Good 15-min stop with a view of Kyoto Tower." }),

    // ---------- UJI ----------
    P("u-byodoin", "Byōdō-in (Phoenix Hall)", "uji", "sight", { area: "Uji", lat: 34.8893, lng: 135.8077, savedBy: ["suggested"], mustSee: true, hours: "8:30–17:30", price: "¥700 (+¥300 hall interior, timed tickets)", notes: "The temple on the ¥10 coin. Interior tour tickets are timed: get one first, then explore." }),
    P("u-tokichi", "Nakamura Tokichi Honten", "uji", "sweets", { area: "JR Uji", lat: 34.8913, lng: 135.8007, savedBy: ["suggested"], hours: "~10:00–17:00", notes: "Historic matcha house: matcha parfait, matcha jelly. Long queues at weekends; take a ticket on arrival then go see Byōdō-in." }),
    P("u-omotesando", "Byōdō-in Omotesandō & Uji River", "uji", "area", { area: "Uji", lat: 34.8902, lng: 135.8060, savedBy: ["suggested"], notes: "Tea shops (matcha soft-serve, hōjicha), Uji Bridge, Tale of Genji statue, island park on the river." }),
    P("u-ujigami", "Ujigami Shrine", "uji", "sight", { area: "Uji east bank", lat: 34.8915, lng: 135.8115, savedBy: ["suggested"], notes: "Oldest surviving shrine building in Japan (UNESCO), small and quiet, 10 min walk across the river." }),
    P("u-taihoan", "Taihō-an Tea House", "uji", "sweets", { area: "Uji river", lat: 34.8900, lng: 135.8087, savedBy: ["suggested"], price: "~¥1,000", notes: "City-run tea house: simple, authentic matcha ceremony with a sweet, ~30 min. Good intro to tea ceremony." }),

    // ---------- NARA ----------
    P("n-park", "Nara Park (deer)", "nara", "garden", { area: "Nara Park", lat: 34.6851, lng: 135.8430, savedBy: ["suggested"], mustSee: true, notes: "Bowing deer everywhere. Shika senbei (deer crackers ~¥200). Hide paper maps and snacks: deer eat everything." }),
    P("n-todaiji", "Tōdai-ji (Great Buddha)", "nara", "sight", { area: "Nara Park", lat: 34.6890, lng: 135.8398, savedBy: ["suggested"], mustSee: true, hours: "Nov–Mar 8:00–17:00", price: "¥800", notes: "Giant bronze Buddha in one of the world's largest wooden halls. Try squeezing through the pillar hole." }),
    P("n-nigatsudo", "Nigatsu-dō Hall (view)", "nara", "view", { area: "Tōdai-ji hillside", lat: 34.6894, lng: 135.8443, savedBy: ["suggested"], price: "Free", notes: "Hillside hall above Tōdai-ji with a free sunset view over Nara. Quiet and beautiful." }),
    P("n-kasuga", "Kasuga Taisha", "nara", "sight", { area: "Nara Park east", lat: 34.6813, lng: 135.8484, savedBy: ["suggested"], hours: "~6:30–17:00", price: "Outer area free · inner ¥700", notes: "Shrine lined with 3,000 stone and bronze lanterns, through a forest path." }),
    P("n-kofukuji", "Kōfuku-ji (five-storey pagoda)", "nara", "sight", { area: "Near Kintetsu Nara", lat: 34.6830, lng: 135.8317, savedBy: ["suggested"], notes: "5 min from Kintetsu-Nara station. The pagoda may be under restoration scaffolding (works run to ~2031); the National Treasure museum is still open." }),
    P("n-isuien", "Isuien Garden", "nara", "garden", { area: "Nara Park", lat: 34.6858, lng: 135.8360, savedBy: ["suggested"], price: "~¥1,200", notes: "Elegant strolling garden that 'borrows' Tōdai-ji's gate as scenery. Closed Tuesdays." }),
    P("n-naramachi", "Naramachi old town", "nara", "area", { area: "Naramachi", lat: 34.6772, lng: 135.8300, savedBy: ["suggested"], notes: "Old merchant-house lanes with cafés and craft shops, 10 min south of Kōfuku-ji." }),
    P("n-nakatanidou", "Nakatanidou (mochi pounding)", "nara", "sweets", { area: "Sanjō-dōri", lat: 34.6815, lng: 135.8277, savedBy: ["suggested"], price: "~¥200", notes: "Famous high-speed mochi pounding. Yomogi mochi with red-bean filling: plant-based and a halal-safe snack." }),

    // ---------- OSAKA ----------
    P("o-sot", "SOT Coffee Roaster · Tenmabashi", "osaka", "coffee", { area: "Tenmabashi", addr: "1-3-7 Otedori, Chuo Ward", lat: 34.68582, lng: 135.51501, savedBy: ["wife"], notes: "Specialty coffee near Tenmabashi, 15 min walk from Osaka Castle. Pair with the castle." }),
    P("o-ult", "Ult Coffee Roasters", "osaka", "coffee", { area: "Kyōmachibori", addr: "1-11-6 Kyomachibori, Nishi Ward", lat: 34.68775, lng: 135.49503, savedBy: ["wife"], notes: "Around the corner from your Osaka apartment. Morning coffee on Dec 16." }),
    P("o-yodoya", "Yakiniku Yodoya Osaka (Halal Wagyu & Ramen)", "osaka", "wagyu", { area: "Dōjimahama · Kitashinchi", addr: "1-1-8 Dojimahama, Kita Ward", lat: 34.69520, lng: 135.50007, savedBy: ["wife"], halal: "certified", booking: "recommended", price: "~¥6,000–15,000", notes: "Halal wagyu yakiniku (+ ramen) 10–15 min walk from your apartment. Good dinner after the Kobe day." }),
    P("o-marhaba", "Best Halal Ramen Marhaba!", "osaka", "ramen", { area: "Namba · Sennichimae", addr: "1-5-19 Sennichimae, Chuo Ward", lat: 34.66785, lng: 135.50476, savedBy: ["me", "wife"], halal: "muslim", price: "~¥1,200–1,800", notes: "You both saved this. Halal ramen 3 min from Dōtonbori. Easy no-booking meal in Namba.", halalNote: "Only found in third-party directories in 2026: check Google Maps for recent reviews. Backups nearby: GYUMON Dōtonbori, Menya Honolu Namba." }),
    P("o-panga", "A5 Wagyu Yakiniku PANGA Osaka", "osaka", "wagyu", { area: "Shinsaibashi", addr: "2-3-31 Shinsaibashisuji, Chuo Ward", lat: 34.67029, lng: 135.50174, savedBy: ["me"], halal: "certified", booking: "required", price: "~¥8,000–20,000", notes: "Halal A5 wagyu yakiniku, steps from Dōtonbori. Planned for Osaka night 1 (Dec 15)." }),
    P("o-honolu", "Halal Honolu Grande Shinsaibashi", "osaka", "ramen", { area: "Shinsaibashi", addr: "2-1-3 Shinsaibashisuji, Chuo Ward", lat: 34.67163, lng: 135.50200, savedBy: ["me"], halal: "certified", price: "~¥1,300–2,500", notes: "Halal ramen (Honolu chain) in Shinsaibashi. Backup to Panga or Marhaba." }),
    P("o-tendon", "Tendon Matsuyama", "osaka", "food", { area: "Namba · Sennichimae", addr: "1-1-7 Sennichimae, Chuo Ward", lat: 34.66809, lng: 135.50533, savedBy: ["me"], halal: "verify", notes: "Tempura rice bowl. Not known to be halal: check frying oil (lard?) and sauce (mirin)." }),
    P("o-dotonbori", "Dōtonbori & Glico Sign", "osaka", "area", { area: "Namba", lat: 34.6687, lng: 135.5013, savedBy: ["suggested"], mustSee: true, notes: "Neon canal district, best after dark. Most street food (takoyaki etc.) isn't halal; look for halal takoyaki signs or eat at Marhaba/Panga." }),
    P("o-shinsaibashi", "Shinsaibashi-suji shopping arcade", "osaka", "shop", { area: "Shinsaibashi", lat: 34.6735, lng: 135.5013, savedBy: ["suggested"], notes: "600 m covered shopping street from Shinsaibashi to Dōtonbori. Drugstores, Uniqlo, Daimaru." }),
    P("o-castle", "Osaka Castle & Park", "osaka", "sight", { area: "Osaka Castle", lat: 34.6873, lng: 135.5262, savedBy: ["suggested"], mustSee: true, hours: "9:00–17:00", price: "¥600 (museum inside)", notes: "The exterior and park are the highlight. 1–1.5 h. Pair with SOT Coffee at Tenmabashi." }),
    P("o-umedasky", "Umeda Sky Building · Floating Garden", "osaka", "view", { area: "Umeda", lat: 34.7053, lng: 135.4906, savedBy: ["suggested"], hours: "~9:30–22:30", price: "~¥2,000", notes: "Open-air rooftop observatory. Best at sunset/night. 15 min walk from the apartment." }),
    P("o-nakanoshima", "Nakanoshima (riverside) & winter lights", "osaka", "area", { area: "Nakanoshima", lat: 34.6928, lng: 135.5030, savedBy: ["suggested"], notes: "Riverside island 10 min walk from your apartment. OSAKA HIKARI RENAISSANCE light-up runs Dec 11–25, 2026 (projection mapping on Central Public Hall), and the Midōsuji avenue illumination runs Nov 3–Dec 31, 17:00–01:00. Planned for the evening of Dec 16." }),

    // ---------- KOBE ----------
    P("kb-mosque", "Kobe Muslim Mosque", "kobe", "mosque", { area: "Kitano", addr: "2-25-14 Nakayamate-dori, Chuo Ward, Kobe", lat: 34.6962, lng: 135.1879, savedBy: ["suggested"], mustSee: true, hours: "Visitors Sat–Thu 10:00–12:00 & 13:00–18:00 (no visitors Fri)", notes: "Japan's first mosque (1935), survived WWII and the 1995 earthquake. 15 min walk north of Sannomiya. Women cover hair (upper floor is for women). Pray Dhuhr here. Official site is kobemosque.com only; the mosque warns about fake sites." }),
    P("kb-kitano", "Kitano Ijinkan (foreign residences)", "kobe", "area", { area: "Kitano", lat: 34.7010, lng: 135.1903, savedBy: ["suggested"], notes: "Hillside lanes of 19th-century Western merchant houses (Weathercock House etc.). 15 min uphill from Sannomiya." }),
    P("kb-ikuta", "Ikuta Shrine", "kobe", "sight", { area: "Sannomiya", lat: 34.6957, lng: 135.1915, savedBy: ["suggested"], notes: "Ancient shrine in the middle of downtown. Quick stop between Kitano and Sannomiya." }),
    P("kb-nankin", "Nankinmachi (Chinatown)", "kobe", "area", { area: "Motomachi", lat: 34.6880, lng: 135.1880, savedBy: ["suggested"], notes: "Colorful, compact Chinatown. Almost all food is pork-based; walk through for the atmosphere." }),
    P("kb-meriken", "Meriken Park & Kobe Port Tower", "kobe", "view", { area: "Waterfront", lat: 34.6826, lng: 135.1867, savedBy: ["suggested"], notes: "Waterfront with the red Port Tower, BE KOBE sign, earthquake memorial. Nice at sunset (~16:50)." }),
    P("kb-harborland", "Harborland & umie", "kobe", "area", { area: "Waterfront", lat: 34.6795, lng: 135.1825, savedBy: ["suggested"], notes: "Harbourside mall with Ferris wheel and sea views; usually has Christmas lights and a big tree in December." }),
    P("kb-nunobiki", "Nunobiki Herb Gardens & Ropeway", "kobe", "view", { area: "Shin-Kobe", lat: 34.7066, lng: 135.1953, savedBy: ["suggested"], price: "~¥2,000 return", notes: "Optional: cable car over Kobe with views of the city and bay." }),

    // ---------- TOKYO: saved ----------
    P("t-swamp", "coffee swamp", "tokyo", "coffee", { area: "Nishi-Shinjuku", addr: "7-21-12 Nishishinjuku, Shinjuku City", lat: 35.69493, lng: 139.69507, savedBy: ["wife"], notes: "Small coffee stand near Shinjuku Station west side." }),
    P("t-agete", "agete · Daimaru Tokyo", "tokyo", "shop", { area: "Tokyo Station", addr: "Daimaru Tokyo 3F, 1-8-1 Marunouchi", lat: 35.68171, lng: 139.76910, savedBy: ["wife"], notes: "Jewelry, inside Tokyo Station's Daimaru. Easy on Dec 17 arrival or Dec 20 departure." }),
    P("t-neel", "neel", "tokyo", "coffee", { area: "Nakameguro · Aobadai", addr: "1-25-9 Aobadai, Meguro City", lat: 35.64740, lng: 139.69548, savedBy: ["wife"], notes: "Café near Nakameguro, saved by Xiwen. Pair with a Meguro River walk and Ebisu." }),
    P("t-cityview", "Tokyo City View · Roppongi Hills", "tokyo", "view", { area: "Roppongi", addr: "Mori Tower 52F, 6-10-1 Roppongi", lat: 35.66007, lng: 139.72929, savedBy: ["wife"], price: "~¥2,000–2,500", notes: "Indoor observatory with Tokyo Tower right in front. Best at night. Keyakizaka street below has the famous blue-white illumination (Nov 5–Dec 25, 17:00–22:00)." }),
    P("t-yoyogi", "Yoyogi Park", "tokyo", "garden", { area: "Harajuku", addr: "2-1 Yoyogikamizonocho, Shibuya", lat: 35.67006, lng: 139.69497, savedBy: ["wife"], notes: "Big park next to Meiji Jingū. 15 min walk to Tokyo Camii." }),
    P("t-salam", "SALAM Omiyage Asakusa (halal souvenirs)", "tokyo", "shop", { area: "Asakusa", addr: "Hosaka Bldg 2F, 1-39-7 Asakusa, Taito City", lat: 35.71271, lng: 139.79439, savedBy: ["wife"], notes: "Halal-certified Japanese snacks and souvenirs (KitKat, mochi, senbei). Great for gifts." }),
    P("t-suzukien", "Suzukien Asakusa (matcha gelato)", "tokyo", "sweets", { area: "Asakusa", addr: "3-4-3 Asakusa, Taito City", lat: 35.71633, lng: 139.79693, savedBy: ["wife"], notes: "7 levels of matcha gelato intensity, behind Sensō-ji." }),
    P("t-cloud", "Cloud Club Matcha", "tokyo", "sweets", { area: "Ginza", addr: "3-14-6 Ginza, Chuo City", lat: 35.67031, lng: 139.76982, savedBy: ["wife"], notes: "Matcha café in Ginza." }),
    P("t-mameya", "Koffee Mameya", "tokyo", "coffee", { area: "Omotesandō", addr: "4-15-3 Jingumae, Shibuya", lat: 35.66837, lng: 139.71089, savedBy: ["wife"], notes: "Legendary beans-only coffee shop (takeaway). Their seated sibling Koffee Mameya Kakeru in Kiyosumi needs booking." }),
    P("t-kiwamiya", "Hamburg Kiwamiya · Tokyo Station", "tokyo", "food", { area: "Tokyo Station (Gransta Yaesu)", addr: "Gransta Yaesu North 1F", lat: 35.68242, lng: 139.76828, savedBy: ["wife"], halal: "friendly", hours: "Outside the ticket gates · no reservations", notes: "Famous grill-it-yourself hamburg. They offer a 100% HALAL wagyu hamburg (patty certified by Fukuoka Masjid, one halal order per person). The branch itself isn't certified, the kitchen is probably shared and alcohol is served. No pork on the menu.", halalNote: "Order the halal hamburg specifically (ハラールハンバーグ)." }),
    P("t-95yooya", "95YOOYA", "tokyo", "food", { area: "Ebisu", addr: "Ebisu East Square 1F, 4-22-7 Ebisu", lat: 35.64505, lng: 139.71477, savedBy: ["wife"], halal: "verify", notes: "Saved by Xiwen in Ebisu. Halal status unknown: check before eating." }),

    // ---------- TOKYO: halal food ----------
    P("t-ayam", "Ayam-ya Halal Ramen Tokyo", "tokyo", "ramen", { area: "Okachimachi · Motoasakusa", addr: "3-10-3 Motoasakusa, Taito City", lat: 35.70710, lng: 139.78626, savedBy: ["wife"], halal: "certified", price: "~¥1,200–1,800", notes: "Halal chicken ramen, sister shop of the Kyoto one. Between Ueno and Asakusa, 10 min by train from the hotel." }),
    P("t-ninja", "Ninja Yakiniku Halal Wagyu · Asakusa", "tokyo", "wagyu", { area: "Asakusa", addr: "The Room Asakusa 7F, 1-16-11 Asakusa", lat: 35.71170, lng: 139.79465, savedBy: ["wife"], halal: "certified", booking: "recommended", price: "~¥7,000–15,000", notes: "Halal wagyu yakiniku in Asakusa. Planned for dinner on Dec 17." }),
    P("t-wagyustall", "Halal Wagyu Stall · Shibuya", "tokyo", "wagyu", { area: "Shibuya · Udagawachō", addr: "Kitada Bldg, 29-3 Udagawacho, Shibuya", lat: 35.66050, lng: 139.69849, savedBy: ["wife"], halal: "muslim", price: "~¥2,000–5,000", notes: "Casual halal wagyu bowls/burgers in Shibuya. Quick lunch, no booking." }),
    P("t-honolu-ebisu", "Halal Ramen Honolu · Ebisu", "tokyo", "ramen", { area: "Ebisu", addr: "1-23-1 Ebisuminami, Shibuya", lat: 35.64337, lng: 139.71171, savedBy: ["wife"], halal: "certified", price: "~¥1,300–2,000", notes: "Halal ramen in Ebisu." }),
    P("t-honolu-sjk", "Honolu Shinjuku-Gyoenmae Halal Ramen", "tokyo", "ramen", { area: "Shinjuku", addr: "1-31-3 Shinjuku, Shinjuku City (B1F)", lat: 35.69024, lng: 139.71208, savedBy: ["me"], halal: "certified", price: "~¥1,300–2,000", notes: "Halal ramen near Shinjuku Gyoen." }),
    P("t-shinjukutei", "Halal Wagyu Ramen Shinjuku-tei", "tokyo", "ramen", { area: "Shinjuku", addr: "Ekure Shinjuku B103, 3-11-6 Shinjuku", lat: 35.69192, lng: 139.70646, savedBy: ["me"], halal: "certified", price: "~¥1,500–2,500", notes: "Halal wagyu ramen in central Shinjuku." }),
    P("t-gyumon", "Halal Wagyu Yakiniku Gyumon · Shibuya", "tokyo", "wagyu", { area: "Shibuya", addr: "3-14-5 Shibuya", lat: 35.65560, lng: 139.70654, savedBy: ["me"], halal: "certified", booking: "required", price: "~¥8,000–20,000", notes: "Halal wagyu yakiniku in Shibuya. Planned for dinner on Dec 18." }),
    P("t-issho", "Issho Ueno", "tokyo", "food", { area: "Ueno", addr: "FUNDES 8F, 7-2-4 Ueno, Taito City", lat: 35.71261, lng: 139.77745, savedBy: ["me", "wife"], halal: "verify", notes: "You both saved this, near Ueno Station. Halal status to confirm." }),
    P("t-aaliya", "Café Aaliya (French toast)", "tokyo", "food", { area: "Shinjuku-sanchōme", addr: "B1F, 3-1-17 Shinjuku", lat: 35.69051, lng: 139.70478, savedBy: ["wife"], halal: "verify", notes: "Retro café famous for French toast. Not a halal restaurant: eggs/bread/butter are usually fine, but ask about rum/liqueur." }),
    P("t-slice", "THE SLICE shabu-shabu wagyu", "tokyo", "wagyu", { area: "Aoyama", addr: "Green Terrace 3F, 3-8-15 Kita-Aoyama", lat: 35.66529, lng: 139.70995, savedBy: ["wife"], halal: "friendly", booking: "recommended", price: "~¥14,300–23,100", notes: "Wagyu shabu-shabu in Aoyama. Self-described Muslim-friendly: halal wagyu, seasonings and utensils, but NOT certified, pork is handled in the same kitchen, and sake/wine are served. Book on Tabelog or 03-6427-3532." }),
    P("t-ushinoya", "Ushinoya Ikebukuro", "tokyo", "wagyu", { area: "Ikebukuro", addr: "Honma Bldg 1F, 2-14-3 Ikebukuro", lat: 35.73198, lng: 139.70667, savedBy: ["wife"], halal: "no", notes: "Offers a halal-certified wagyu steak, but its own menu has a pork dish and beer, so it's not a halal restaurant. Out of the way anyway. If you're in Ikebukuro, Nonbee (2-43-7 Ikebukuro, dedicated halal kitchen, prayer space) is the better choice." }),
    P("t-ginzasteak", "Ginza Steak · Shibuya", "tokyo", "wagyu", { area: "Shibuya · Sakuragaoka", addr: "Shibuya Granbell Hotel 2F, 15-17 Sakuragaokacho", lat: 35.65626, lng: 139.70168, savedBy: ["me"], halal: "verify", booking: "recommended", notes: "Wagyu teppanyaki. Ask whether they offer a halal-certified wagyu course." }),
    P("t-tendon-itsuki", "Tendon Itsuki · Ginza", "tokyo", "food", { area: "Ginza", addr: "Ins 1 2F, Ginza Nishi 3-1", lat: 35.67401, lng: 139.76434, savedBy: ["me"], halal: "verify", notes: "Cheap, popular tempura bowls. Not known to be halal: ask about frying oil and sauce (mirin)." }),
    P("t-fujiyama", "Sushi FUJIYAMA Tokyo · Shinjuku East", "tokyo", "sushi", { area: "Shinjuku", lat: 35.69361, lng: 139.70706, savedBy: ["me"], halal: "verify", notes: "Sushi in Shinjuku. Sushi rice vinegar and soy sauce can contain alcohol: ask for a halal/Muslim-friendly set if they offer one." }),

    // ---------- TOKYO: suggested sights ----------
    P("t-sensoji", "Sensō-ji & Nakamise-dōri", "tokyo", "sight", { area: "Asakusa", lat: 35.7148, lng: 139.7967, savedBy: ["suggested"], mustSee: true, hours: "Grounds 24h · main hall 6:00–17:00", notes: "Tokyo's oldest temple and the Kaminarimon gate. Beautifully lit after dark and much quieter then." }),
    P("t-skytree", "Tokyo Skytree", "tokyo", "view", { area: "Oshiage", lat: 35.7101, lng: 139.8107, savedBy: ["suggested"], price: "~¥2,100–3,500", notes: "Optional: 20 min walk / 1 stop from Asakusa. Sunset ~16:30." }),
    P("t-ueno", "Ueno Park & Ameyoko market", "tokyo", "area", { area: "Ueno", lat: 35.7130, lng: 139.7740, savedBy: ["suggested"], notes: "Museums, temples and the bustling Ameyoko street market (several halal kebab/food stalls near Okachimachi)." }),
    P("t-meiji", "Meiji Jingū", "tokyo", "sight", { area: "Harajuku", lat: 35.6764, lng: 139.6993, savedBy: ["suggested"], mustSee: true, hours: "Sunrise–sunset", notes: "Forest shrine. Walk in from Harajuku and exit toward Yoyogi Park." }),
    P("t-harajuku", "Takeshita-dōri & Omotesandō", "tokyo", "shop", { area: "Harajuku", lat: 35.6716, lng: 139.7031, savedBy: ["suggested"], notes: "Youth fashion street and then the tree-lined Omotesandō avenue (often lit for Christmas)." }),
    P("t-camii", "Tokyo Camii (Turkish mosque)", "tokyo", "mosque", { area: "Yoyogi-Uehara", addr: "1-19 Oyamacho, Shibuya, Tokyo", lat: 35.6680, lng: 139.6770, savedBy: ["suggested"], mustSee: true, hours: "10:00–18:00 · Fridays: sightseeing visitors only after 14:30", notes: "Japan's most beautiful mosque, with a halal market in the building. Planned for Jumu'ah on Friday Dec 18 (you're coming to pray, so the 14:30 tourist rule doesn't apply). Confirm the khutbah time on tokyocamii.org. Scarves are lent." }),
    P("t-shibuyasky", "Shibuya Sky", "tokyo", "view", { area: "Shibuya", lat: 35.6585, lng: 139.7022, savedBy: ["suggested"], booking: "required", price: "~¥2,500–3,500", notes: "Open-air rooftop over Shibuya Crossing. You're booked for 21:00 (night view); last admission 21:20." }),
    P("t-crossing", "Shibuya Crossing & Hachikō", "tokyo", "area", { area: "Shibuya", lat: 35.6595, lng: 139.7005, savedBy: ["suggested"], notes: "The famous scramble. Watch it from Shibuya Sky or the Mag's Park rooftop." }),
    P("t-eastgarden", "Imperial Palace East Gardens", "tokyo", "garden", { area: "Ōtemachi", lat: 35.6852, lng: 139.7556, savedBy: ["suggested"], hours: "9:00–16:00 · CLOSED MON & FRI", price: "Free", notes: "Free gardens on the old Edo Castle grounds, 15 min walk from the hotel. Planned for Saturday Dec 19." }),
    P("t-kandamyojin", "Kanda Myōjin", "tokyo", "sight", { area: "Ochanomizu", lat: 35.7020, lng: 139.7679, savedBy: ["suggested"], notes: "Colorful shrine 10 min from the hotel, beside Akihabara. Nice early-morning walk." }),
    P("t-akiba", "Akihabara", "tokyo", "area", { area: "Akihabara", lat: 35.6984, lng: 139.7731, savedBy: ["suggested"], notes: "Electronics/anime district, one stop from Kanda. Retro game shops, Yodobashi." }),
    P("t-ginza", "Ginza", "tokyo", "shop", { area: "Ginza", lat: 35.6717, lng: 139.7650, savedBy: ["suggested"], notes: "Flagship stores (Uniqlo 12 floors, Itoya stationery, Muji Hotel store). Chūō-dōri becomes pedestrian-only Saturday/Sunday afternoons." }),
    P("t-teamlab", "teamLab Planets (Toyosu)", "tokyo", "museum", { area: "Toyosu", lat: 35.6491, lng: 139.7898, savedBy: ["suggested"], booking: "required", price: "~¥4,000+", notes: "Immersive digital art (you walk barefoot through water). Book a timed slot online. 2 h." }),
    P("t-marunouchi", "Marunouchi illuminations", "tokyo", "view", { area: "Tokyo Station", lat: 35.6800, lng: 139.7640, savedBy: ["suggested"], notes: "Champagne-gold tree lights along Naka-dōri and Tokyo Station's lit facade. Free, 10 min from the hotel." }),

    // ---------- Verified halal additions (research Dec 2, 2026) ----------
    // Kyoto
    P("k-sudaku", "Halal A5 Wagyu Yakiniku Sudaku Kyoto", "kyoto", "wagyu", { area: "Marutamachi (near Imperial Park & Kyoto Mosque)", addr: "355-4 Haruobicho, Marutamachi-dori, Kamigyo Ward", lat: 35.018, lng: 135.757, savedBy: ["suggested"], halal: "certified", booking: "recommended", price: "Set from ¥5,499 · ~¥5,000–10,000", hours: "12:00–22:30", bookingHow: "English Tabelog (online)", bookUrl: "https://tabelog.com/en/kyoto/A2601/A260202/26043771/", notes: "Kyoto Halal Council certified halal menu (beer is served). Planned for lunch after Jumu'ah on Fri Dec 11." }),
    P("k-sudaku-teppan", "Kobe Beef Gion Sudaku Teppan", "kyoto", "wagyu", { area: "Gion (near Yasaka Shrine)", addr: "Vendome Gion 1F-D, 325 Gionmachi-Kitagawa, Higashiyama Ward", lat: 35.004, lng: 135.777, savedBy: ["suggested"], halal: "certified", booking: "recommended", price: "Steaks ~¥6,000–17,000", hours: "11:00–15:00, 17:00–22:00", bookingHow: "TableCheck or 080-6339-2264", notes: "Kobe beef teppanyaki in Gion, on the Kyoto Halal Council client list (serves alcohol). Alternative to the omakase dinner, or a Gion lunch." }),
    P("k-halra", "Wagyu Sukiyaki HALRA Kyoto", "kyoto", "wagyu", { area: "Kiyamachi · Shijō", addr: "Merge Kiyamachi 1F, 218-2 Nabeyacho, Nakagyo Ward", lat: 35.005, lng: 135.770, savedBy: ["suggested"], halal: "muslim", booking: "recommended", price: "Sets ¥8,000–11,000", bookingHow: "TableCheck or 075-600-9892 (walk-ins OK)", bookUrl: "https://www.tablecheck.com/en/wagyu-kyoto/reserve/message", notes: "All-halal wagyu sukiyaki, dedicated kitchen, no alcohol (certification in progress). Planned for dinner after the Nara day (Mon Dec 14)." }),
    P("k-tankuma", "Honke Tankuma Honten (HALAL KAISEKI)", "kyoto", "food", { area: "Kiyamachi · Bukkōji", addr: "168 Izumiyacho, Kiyamachi-dori Bukkoji-sagaru, Shimogyo Ward", lat: 35.0012, lng: 135.7703, savedBy: ["suggested"], halal: "certified", booking: "required", price: "Halal courses ¥33,000 pp + 15% service", hours: "Mon–Sat 17:00–22:00 (last order 19:30) · closed Sun & Dec 14", bookingHow: "TableCheck (prepaid); choose a HALAL menu", bookUrl: "https://www.tablecheck.com/en/shops/tankuma/reserve", notes: "Michelin-listed Kyoto ryotei with a Kyoto Halal Council certified halal kaiseki menu (no pork, no alcohol; alcohol served to other guests). Your traditional kaiseki experience, planned for Sat Dec 12." }),
    P("k-honolu-stn", "Honolu Premier · Kyoto Station South", "kyoto", "ramen", { area: "Kyoto Station (Hachijō side)", addr: "18-6 Higashikujo Higashi-Iwamotocho, Minami Ward", lat: 34.982, lng: 135.762, savedBy: ["suggested"], halal: "certified", price: "~¥1,000–3,000", hours: "10:00–22:00", notes: "Halal ramen + wagyu, 8 min from Kyoto Station's south exit. Has a small prayer room with wudu (for diners). Kyoto Station itself has no official prayer room." }),
    P("k-shinjukutei", "Shinjuku-tei Gion (halal wagyu ramen)", "kyoto", "ramen", { area: "Gion · Shijō-dōri", addr: "Shijo-dori Gion Bldg B1-D, 288 Gionmachi-Kitagawa", lat: 35.0038, lng: 135.7748, savedBy: ["suggested"], halal: "muslim", price: "~¥1,650–6,600", hours: "12:00–21:00", notes: "'100% halal, no pork or alcohol', with a prayer space. Easy Gion meal without booking." }),
    P("k-yoshiya", "Yoshiya 'Oku no Niwa' (Arashiyama)", "kyoto", "wagyu", { area: "Arashiyama (by Togetsukyō)", addr: "31 Sagatenryuji-Tsukurimichicho, Ukyo Ward", lat: 35.013, lng: 135.678, savedBy: ["suggested"], halal: "certified", booking: "recommended", price: "Yakiniku ¥6,500 · sukiyaki ¥7,700", hours: "11:00–17:30", bookingHow: "TableCheck by 17:00 the day before (walk-ins OK)", bookUrl: "https://www.tablecheck.com/en/shops/yosiya-okunoniwa/reserve", notes: "Kyoto Halal Council certified since 2016, with separate prayer rooms. Planned for lunch in Arashiyama on Dec 15." }),
    P("k-mosque", "Kyoto Mosque (Kyoto Muslim Association)", "kyoto", "mosque", { area: "Kōjinguchi (east of Imperial Park)", addr: "Riverside Kojinguchi 1F, 92 Miyagakicho, Kamigyo Ward", lat: 35.022, lng: 135.769, savedBy: ["suggested"], hours: "Tue–Sat 12:00–18:00 · 3 Friday prayer sessions", notes: "Small mosque near the Imperial Park. Friday Jumu'ah in 3 sessions (limited women's space). Tel 075-291-3499. Planned for Fri Dec 11." }),
    // Uji
    P("u-yamagoya", "Yamagoya (vegan set meals)", "uji", "food", { area: "JR Uji", lat: 34.8905, lng: 135.8010, approx: true, savedBy: ["suggested"], halal: "friendly", hours: "11:30–18:00 (Sun to 16:00) · closed Thu", notes: "No confirmed halal restaurant in Uji. This fully vegan place 5 min from JR Uji is the safest sit-down option (no meat, ask about mirin/sake in sauces)." }),
    P("u-seimen", "Hanare Nakamura Seimen (matcha udon)", "uji", "food", { area: "JR Uji", lat: 34.8908, lng: 135.8015, approx: true, savedBy: ["suggested"], halal: "verify", hours: "10:30–15:00 Tue–Sun", notes: "Matcha udon in a kombu (kelp) broth, 3 min from JR Uji. They sell beer. Confirm no mirin/sake in the broth." }),
    // Nara
    P("n-halal", "Nara Halal Restaurant & RAMEN", "nara", "food", { area: "In front of Tōdai-ji (Yumekaze Hiroba)", addr: "Yumekaze Hiroba, 16 Kasuganocho, Nara", lat: 34.686, lng: 135.837, savedBy: ["suggested"], halal: "certified", price: "~¥2,500–4,500", hours: "11:00–19:00 (LO 18:30)", notes: "Fully certified, with a prayer room and wudu. Curry, biryani, Ōmi wagyu ramen. Right on your Nara walking route." }),
    P("n-gyumon", "GYUMON Nara (halal wagyu ramen & gyukatsu)", "nara", "ramen", { area: "Kintetsu-Nara", addr: "Morita Bldg B1F, 48 Takamacho, Nara", lat: 34.684, lng: 135.828, savedBy: ["suggested"], halal: "muslim", price: "~¥3,000–5,000", hours: "11:00–21:00", notes: "'No pork, no alcohol, 100% halal wagyu', with a prayer room. 1 min from Kintetsu-Nara: good for a late lunch before the train back." }),
    P("n-py", "PY Halal Kitchen (Bangladeshi/Indian)", "nara", "food", { area: "Hashimotochō", lat: 34.6815, lng: 135.8285, approx: true, savedBy: ["suggested"], halal: "muslim", price: "~¥1,500–2,500", hours: "Closes 17:00 Tue/Thu, ~20:00 other days", notes: "Fully halal food with a prayer room. CASH ONLY. Tel 080-3347-8181." }),
    // Osaka
    P("o-buyuden", "Osaka Buyu-Den (halal wagyu ramen)", "osaka", "ramen", { area: "Higashi-Umeda", addr: "SUNSUN Higashi-Umeda 2F, 5-16 Doyamacho, Kita Ward", lat: 34.704, lng: 135.503, savedBy: ["suggested"], halal: "muslim", price: "~¥2,000–4,000", hours: "12:00–21:00", notes: "'100% halal', no alcohol, prayer room. No booking needed. Close to Umeda." }),
    P("o-gyumon", "GYUMON Osaka Dōtonbori 2nd", "osaka", "ramen", { area: "Dōtonbori", addr: "Higashiyama Bldg 5F, 1-3-15 Dotonbori, Chuo Ward", lat: 34.669, lng: 135.504, savedBy: ["suggested"], halal: "muslim", price: "~¥2,000–5,000", hours: "12:00–23:00", notes: "No pork, no alcohol, 100% halal wagyu (ramen, gyukatsu). CASHLESS only." }),
    P("o-menya-honolu", "Menya Honolu Osaka Namba", "osaka", "ramen", { area: "Namba", addr: "2-5-27 Motomachi, Naniwa Ward", lat: 34.6655, lng: 135.4975, approx: true, savedBy: ["suggested"], halal: "certified", price: "~¥1,000–2,000", hours: "11:30–14:30, 17:00–21:30", notes: "Says certified since 2020; no pork, no alcohol." }),
    P("o-prayer-stn", "JR Osaka Station prayer room", "osaka", "mosque", { area: "Osaka Station South Gate Bldg 1F", lat: 34.7015, lng: 135.4965, savedBy: ["suggested"], hours: "11:00–18:00 (register by 17:30)", notes: "Register first at the information desk on North Gate Bldg 3F. Men's and women's rooms with wudu, 20 min per use. Hankyu Umeda dept store 8F also has prayer rooms during store hours." }),
    // Kobe
    P("kb-sakura", "Kobe Beef Steak SAKURA (halal Kobe beef)", "kobe", "wagyu", { area: "Sannomiya", addr: "Lion Bldg 2F, 2-17-10 Shimoyamate-dori, Chuo Ward", lat: 34.694, lng: 135.190, savedBy: ["suggested"], halal: "certified", booking: "required", price: "Halal Kobe beef ¥10,000–50,000 / 100 g · halal Kuroge wagyu ¥9,000 (+tax, 10% service)", hours: "11:30–15:30 (last entry 14:00), 17:00–23:00", bookingHow: "Website or 078-335-8885", bookUrl: "https://www.saidining.com/sakura/halal_en.html", notes: "Our TOP PICK for halal Kobe beef: certified beef and seasonings, halal-only grills and utensils, no pork anywhere in the restaurant, no alcohol in the halal menu. Planned for lunch on Dec 16." }),
    P("kb-misono", "Misono Kobe (teppanyaki, halal Kobe beef)", "kobe", "wagyu", { area: "Sannomiya", addr: "Misono Bldg 7-8F, 1-1-2 Shimoyamate-dori", lat: 34.695, lng: 135.196, savedBy: ["suggested"], halal: "friendly", booking: "required", price: "¥35,000–41,800 courses (+10% at dinner)", hours: "11:30–14:30, 17:00–22:00", bookingHow: "Email halal@misono.org at least 3 days ahead, or 078-331-2890", bookUrl: "https://misono.org/en/halal/", notes: "The birthplace of teppanyaki. Halal-certified Kobe beef with halal-only utensils and seasonings; the restaurant itself is not certified, the kitchen is shared and alcohol is served. Splurge option." }),
    P("kb-tsukiusagi", "Tsuki Usagi Kobe (halal Kobe beef course)", "kobe", "wagyu", { area: "Sannomiya", addr: "Grandcoast Bldg 8F, 2-11-5 Kitanagasa-dori", lat: 34.692, lng: 135.190, savedBy: ["suggested"], halal: "friendly", booking: "required", hours: "Dinner 17:00–24:00 · lunch only by advance booking (2+)", notes: "Halal course with 150 g Kobe beef + 7 dishes; halal applies only to that course and no certifier is named." }),
    P("kb-alis", "Ali's Halal Kitchen (Pakistani)", "kobe", "food", { area: "Near the mosque", addr: "1-20-14 Nakayamate-dori", lat: 34.6985, lng: 135.1925, savedBy: ["suggested"], halal: "certified", price: "~¥1,000–2,000", hours: "11:00–15:00, 17:30–22:00", notes: "Muslim-owned, certified, no pork or alcohol. Budget lunch if you skip the Kobe beef splurge." }),
    P("kb-naaninn", "Naan Inn (Pakistani/Indian)", "kobe", "food", { area: "Near the mosque", addr: "Taniguchi Bldg 1F, 3-1-2 Yamamoto-dori", lat: 34.6967, lng: 135.1884, savedBy: ["suggested"], halal: "certified", price: "~¥1,000–2,000", notes: "Certified, Muslim-owned, no alcohol. Hours vary by source: call 078-242-8771." }),
    // Tokyo (near the hotel / Asakusa / Ueno)
    P("t-shoutaian", "Nikunotakumi SHOUTAIAN Kanda (A5 wagyu yakiniku)", "tokyo", "wagyu", { area: "Kanda (4 min from hotel)", addr: "GEMS Shin-Nihombashi 8F, 1-9-19 Kajicho, Chiyoda", lat: 35.690, lng: 139.772, savedBy: ["suggested"], halal: "certified", booking: "required", price: "~¥5,000–15,000", hours: "11:30–14:00, 17:00–23:00", bookUrl: "https://shoutaian.co.jp/", notes: "Certified by NAHA (Nippon Asia Halal Association). A5 wagyu 4 min from your hotel: perfect last-night dinner on Dec 19." }),
    P("t-hangry", "Hangry Joe's Tokyo (Kanda)", "tokyo", "food", { area: "Kanda (3 min from hotel)", addr: "1F, 2-3-12 Kanda-Sudacho, Chiyoda", lat: 35.695, lng: 139.771, savedBy: ["wife"], halal: "certified", price: "~¥1,500–3,000", hours: "11:00–23:00 (Sun to 21:00)", notes: "Halal Korean fried chicken & hot-chicken burgers. Xiwen's pin pointed at the Nagoya branch, but this Tokyo one is 3 min from your hotel. All food certified by the Japan Halal Foundation; alcohol is served." }),
    P("t-almina", "AL MINA (Palestinian)", "tokyo", "food", { area: "Kanda-Tachō", lat: 35.6935, lng: 139.7705, approx: true, savedBy: ["suggested"], halal: "muslim", price: "~¥2,000–5,000", hours: "Dinner only · closed Sun", notes: "Muslim-owned and certified, 3–4 min from Kanda." }),
    P("t-panga-ueno", "Halal Wagyu Yakiniku PANGA Ueno", "tokyo", "wagyu", { area: "Ueno · Shin-Okachimachi", addr: "3-27-9 Taito, Taito City", lat: 35.7075, lng: 139.7815, approx: true, savedBy: ["suggested"], halal: "certified", booking: "recommended", price: "~¥5,000–9,000", hours: "Dinner 17:00–23:00 · lunch Mon–Sat", notes: "Tokyo branch of the Osaka PANGA you saved. Ask about drinks." }),
    P("t-gyumon-asakusa", "GYUMON Asakusa Kaminarimon", "tokyo", "ramen", { area: "Asakusa", addr: "1-18-11 Asakusa", lat: 35.7112, lng: 139.7955, approx: true, savedBy: ["suggested"], halal: "muslim", price: "~¥2,000–4,500", hours: "12:00–22:00", notes: "Halal wagyu ramen/gyukatsu by Kaminarimon. No booking." }),
    P("t-honolu-asakusa", "Honolu Premier Asakusa", "tokyo", "ramen", { area: "Asakusa", addr: "3-18-9 Asakusa", lat: 35.7180, lng: 139.7950, approx: true, savedBy: ["suggested"], halal: "certified", price: "~¥1,300–2,500", hours: "11:30–21:00", notes: "Halal ramen behind Sensō-ji (certified by the Japan Islamic Culture Center per Halal Navi)." }),
    P("t-nonbee", "Nonbee Ikebukuro (halal wagyu)", "tokyo", "wagyu", { area: "Ikebukuro", addr: "2-43-7 Ikebukuro", lat: 35.7335, lng: 139.7065, approx: true, savedBy: ["suggested"], halal: "muslim", notes: "Dedicated halal kitchen with a prayer space: better than Ushinoya if you go to Ikebukuro." }),
    P("t-prayer-stn", "Tokyo Station prayer room", "tokyo", "mosque", { area: "Marunouchi North exit 1F (JR EAST Travel Service Center)", lat: 35.6821, lng: 139.7662, savedBy: ["suggested"], hours: "Daily 10:00–17:00", notes: "Outside the ticket gates, room for ~2 people with wudu basin. Press the intercom to have it unlocked." }),
    P("t-assalaam", "Masjid As-Salaam (Okachimachi)", "tokyo", "mosque", { area: "Okachimachi", addr: "4-6-7 Taito", lat: 35.7065, lng: 139.7785, approx: true, savedBy: ["suggested"], notes: "Nearest mosque to the hotel (3 min from Okachimachi). Asakusa also has Masjid Dar-Al-Arqam (1-9-12 Higashi-Asakusa)." }),
    P("t-bluecave", "Shibuya 'Blue Cave' illumination", "tokyo", "view", { area: "Shibuya Kōen-dōri → Yoyogi Park", lat: 35.6640, lng: 139.6985, savedBy: ["suggested"], hours: "Dec 11–27 · 17:00–22:00", price: "Free", notes: "Tree-lined avenue lit entirely in blue. Planned right after Shibuya Sky on Dec 18." }),

    // Alternatives used by the "⇄ alternatives" option on timeline stops
    P("k-ryoanji", "Ryōan-ji (rock garden)", "kyoto", "garden", { area: "Kita (near Kinkaku-ji)", lat: 35.0345, lng: 135.7183, savedBy: ["suggested"], hours: "8:30–16:30 (Dec)", price: "¥600", notes: "Japan's most famous Zen rock garden, 20 min walk / 5 min taxi from Kinkaku-ji. Calm and contemplative." }),
    P("k-kitano", "Kitano Tenmangū", "kyoto", "sight", { area: "Kita", lat: 35.0312, lng: 135.7351, savedBy: ["suggested"], price: "Free", notes: "Large atmospheric shrine 10 min from Kinkaku-ji, beloved by students." }),
    P("k-shimogamo", "Shimogamo Shrine & Tadasu-no-Mori", "kyoto", "sight", { area: "Demachiyanagi (near Kyoto Mosque)", lat: 35.0390, lng: 135.7729, savedBy: ["suggested"], price: "Free", notes: "UNESCO shrine reached through an ancient forest, 10 min walk north of the mosque." }),
    P("k-tofukuji", "Tōfuku-ji", "kyoto", "garden", { area: "Higashiyama south (1 stop from Inari)", lat: 34.9767, lng: 135.7739, savedBy: ["suggested"], price: "~¥600", notes: "Huge Zen temple with a famous wooden bridge and checkerboard moss garden. Quieter than Fushimi Inari." }),
    P("u-genji", "Tale of Genji Museum", "uji", "museum", { area: "Uji east bank", lat: 34.8930, lng: 135.8128, savedBy: ["suggested"], price: "¥600", notes: "Small, beautifully designed museum about the world's first novel, set in Uji. Good if it's cold or rainy." }),
    P("k-honenin", "Hōnen-in", "kyoto", "sight", { area: "Philosopher's Path", lat: 35.0237, lng: 135.7963, savedBy: ["suggested"], price: "Free", notes: "Mossy thatched-gate temple just off the Philosopher's Path. Free and peaceful." }),
    P("k-heian", "Heian Shrine", "kyoto", "sight", { area: "Okazaki", lat: 35.0160, lng: 135.7824, savedBy: ["suggested"], price: "Free (garden ¥600)", notes: "Giant vermilion shrine with a huge torii gate, 10 min from Nanzen-ji." }),
    P("k-kodaiji", "Kōdai-ji", "kyoto", "garden", { area: "Higashiyama", lat: 35.0006, lng: 135.7811, savedBy: ["suggested"], price: "¥600", notes: "Elegant temple and bamboo grove between Ninenzaka and Yasaka Shrine." }),
    P("k-okochi", "Ōkōchi Sansō Villa", "kyoto", "garden", { area: "Arashiyama (end of bamboo grove)", lat: 35.0178, lng: 135.6700, savedBy: ["suggested"], price: "¥1,000 incl. matcha", notes: "Silent-film star's hillside villa and garden with views over Kyoto; matcha included." }),
    P("k-monkey", "Iwatayama Monkey Park", "kyoto", "view", { area: "Arashiyama", lat: 35.0101, lng: 135.6773, savedBy: ["suggested"], price: "¥800", notes: "20-min uphill walk to wild monkeys and a panoramic city view." }),
    P("k-oagari", "OAGARI Arashiyama (halal wagyu)", "kyoto", "wagyu", { area: "Arashiyama", lat: 35.0150, lng: 135.6780, approx: true, savedBy: ["suggested"], halal: "friendly", hours: "10:30–18:30", notes: "Halal wagyu with a free prayer room; shared kitchen." }),

    // ---------- Off-route (saved, but not on this trip) ----------
    P("x-idaten1", "Idaten Bettei Honten (Kawaguchiko)", "other", "food", { area: "Lake Kawaguchiko (Mt Fuji)", lat: 35.49861, lng: 138.76624, savedBy: ["wife"], halal: "verify", notes: "Tempura by Lake Kawaguchiko, ~2 h from Tokyo. Only if you add a Fuji day trip." }),
    P("x-idaten2", "Fuji Tempura Idaten Kawaguchiko", "other", "food", { area: "Lake Kawaguchiko (Mt Fuji)", lat: 35.49874, lng: 138.76627, savedBy: ["wife"], halal: "verify", notes: "Same area as above. Only with a Fuji day trip." }),
    P("k-daitokuji", "Daitoku-ji", "kyoto", "sight", { area: "Kita, north of Kinkaku-ji", lat: 35.0438, lng: 135.7461, price: "Grounds free · subtemples ~¥400–500", hours: "Subtemples ~9:00–16:30", notes: "Xiwen's list. A large Zen temple complex that opens early. It sits north of Kinkaku-ji and needs about 1–1.5 hours, so use it instead of something later that morning." }),
    P("k-hokusai", "Hokusai Graphic (umbrellas)", "kyoto", "shop", { area: "Nishiki Market", addr: "504 Naka-Uoyacho, Nakagyo Ward", lat: 35.0049, lng: 135.7648, hours: "10:00–19:00", notes: "Xiwen's umbrella shop. Patterned umbrellas inside Nishiki Market. A second shop is on Shijō in Gion, near Yasaka Shrine, open 11:00–18:00 weekdays and 10:00–19:00 weekends." }),
    P("o-shinsekai", "Shinsekai & Tsūtenkaku", "osaka", "area", { area: "Shinsekai", lat: 34.6524, lng: 135.5063, notes: "Xiwen's list. Retro entertainment district and the Tsūtenkaku tower, about 15 minutes south of Dōtonbori." }),
    P("t-edomuseum", "Edo-Tokyo Museum", "tokyo", "museum", { area: "Ryōgoku", addr: "1-4-1 Yokoami, Sumida City", lat: 35.6964, lng: 139.7963, hours: "9:30–17:30 · closed Mondays", notes: "Xiwen's list. Reopened March 31, 2026 after a long renovation. 400 years of Tokyo history, about 15 minutes from Asakusa. Allow 1.5–2 hours." }),
    P("t-tnm", "Tokyo National Museum", "tokyo", "museum", { area: "Ueno Park", lat: 35.7188, lng: 139.7765, hours: "9:30–17:00 · closed Mondays", price: "¥1,000", notes: "Xiwen's list. Japan's largest museum, in Ueno Park. Allow 1.5–2 hours." }),
  ];

  // Google Maps place IDs (CID) for places saved in your lists: links open the exact listing.
  const CIDS = {"k-gyoen": "2273044684804786517", "k-philo": "10482958477244399860", "k-nijo": "1183188145859604271", "k-photo": "10062212174739557910", "k-murin": "16812399602059243918", "k-kinkaku": "1073025677330113631", "k-ippodo": "15086512250717214680", "k-here": "8584906965701770503", "k-agete": "11867165036392327769", "k-apfr": "12579834765444750112", "k-kurasu": "6876186519374092049", "k-gokago": "9995371556413413334", "k-muge": "17626857240151019571", "k-nishiki": "13159134450370243740", "k-smart": "4515862979063215810", "k-harbs": "6801547235712408217", "k-goodman": "1121155605674939259", "k-omakase": "12350504204447772752", "k-ayam": "2970400995311856016", "k-honolu": "13177790697168264516", "o-sot": "15361161054551635126", "o-ult": "10228480886102879035", "o-yodoya": "4539341102348465796", "o-marhaba": "15290485215407596606", "o-panga": "10636334542487948597", "o-honolu": "1964842626759322310", "o-tendon": "16526960049136680163", "t-swamp": "12097640293349809904", "t-agete": "17320049497590822517", "t-neel": "7452659350571859612", "t-cityview": "7384412932969796183", "t-yoyogi": "3800131593595043646", "t-salam": "11339773790807901199", "t-suzukien": "1927186369537713749", "t-cloud": "8612537313712752447", "t-mameya": "5064916712424889855", "t-kiwamiya": "6626864463473105910", "t-95yooya": "13132280006257691476", "t-ayam": "3416550675007194580", "t-ninja": "730071603546219408", "t-wagyustall": "15868513865145942234", "t-honolu-ebisu": "10705399283681661235", "t-honolu-sjk": "15156083861104519766", "t-shinjukutei": "6891090823589056165", "t-gyumon": "18387714888947159872", "t-issho": "17371454252473712354", "t-aaliya": "1873801154819928080", "t-slice": "9825637031026435389", "t-ushinoya": "13950128980682172910", "t-ginzasteak": "18121907323098063121", "t-tendon-itsuki": "14057401687032445773", "t-fujiyama": "5735021048540687955", "x-idaten1": "1083152318396288007", "x-idaten2": "10945745453815353968"};
  places.forEach((p) => { if (CIDS[p.id]) p.cid = CIDS[p.id]; });

  // ---------- Itinerary ----------
  let n = 0;
  const I = (time, title, o = {}) => Object.assign({ id: "i" + ++n, time, title }, o);

  const days = [
    {
      id: "d09", date: "2026-12-09", city: "travel", chips: ["travel"], title: "Fly SFO → Tokyo Narita (UA837)",
      summary: "Long-haul day. You cross the date line and land on Dec 10 at 15:05 Japan time.",
      items: [
        I("07:45", "Arrive SFO International Terminal (United)", { kind: "flight", notes: "Check-in & bag drop. Make sure Visit Japan Web QR codes are saved offline." }),
        I("10:45", "UA837 SFO → Narita (NRT) T1", { kind: "flight", notes: "~11 h 20 min, 777-300ER. Sleep in the second half. Japan is 17 h ahead of California." }),
      ],
      alts: [{ title: "Before leaving home", items: ["Download offline Google Maps for Kyoto, Osaka, Kobe, Tokyo; install SmartEX, GO (taxi), Muslim Pro, Google Translate (download Japanese offline).", "Add Suica/PASMO to Apple Wallet or Google Wallet and top up ¥5,000 each."] }],
    },
    {
      id: "d10", date: "2026-12-10", city: "kyoto", chips: ["travel", "kyoto"], base: "kyoto", hotel: "h-kyoto", prayerCity: "kyoto",
      title: "Land 15:05 → N'EX + Nozomi to Kyoto",
      summary: "Customs, cash, then the N'EX round trip. Buy the Kyoto Shinkansen on your phone once that train is moving. After that, the evening is just the ride and a taxi.",
      alerts: [
        { type: "ok", html: "<b>Email Yukari before you fly.</b> A data-only eSIM cannot call them. Copy this into email, or into the message box of the app you booked with:<br><br>Hello, this is Ahmet Şemi. We are staying at Yukari Kyoto from December 10 to 15. Our flight is United UA837, landing at Narita at 15:05 on December 10. We expect to arrive around 20:30. What should we do if the flight is late and we arrive after 22:00? Thank you.<br><br><a href=\"mailto:yukari.kyoto.atlas@gmail.com?subject=Arrival%20December%2010%2C%20Ahmet%20Semi&body=Hello%2C%20this%20is%20Ahmet%20Semi.%20We%20are%20staying%20at%20Yukari%20Kyoto%20from%20December%2010%20to%2015.%20Our%20flight%20is%20United%20UA837%2C%20landing%20at%20Narita%20at%2015%3A05%20on%20December%2010.%20We%20expect%20to%20arrive%20around%2020%3A30.%20What%20should%20we%20do%20if%20the%20flight%20is%20late%20and%20we%20arrive%20after%2022%3A00%3F%20Thank%20you.\">Open this email</a>" },
        { type: "ok", html: "<b>Buy the N'EX at the airport. You do not need to buy it online first.</b> At Terminal 1 station, level B1, buy the N'EX TOKYO Round Trip Ticket, ¥5,200 each. Bring your passport. Choose Shinagawa. It also covers the train back to Narita on Dec 20. Buying online beforehand only turns that stop into a pickup. <a href=\"https://www.jreast.co.jp/en/multi/pass/nex.html\" target=\"_blank\" rel=\"noopener\">Official ticket page</a>" },
        { type: "info", html: "<b>On the N'EX, buy the Nozomi.</b> Shinagawa → Kyoto, leaving at least 20 minutes after you get there, about ¥13,970 each. It will be dark, so any seat is fine. <a href=\"https://smart-ex.jp/en/\" target=\"_blank\" rel=\"noopener\">Open SmartEX</a>" },
      ],
      items: [
        I("15:05", "Land at Narita T1 (South Wing)", { kind: "flight", place: "x-nrt", notes: "Immigration + customs with Visit Japan Web QR. Typically 30–60 min: no baggage carousel wait, since you have carry-ons only." }),
        I("15:40", "Cash from a 7-Bank ATM in arrivals", { kind: "note", notes: "Skip the currency-exchange counter. A 7-Bank ATM pays yen from your debit card at a better rate. ¥20,000–30,000 in cash is enough. Cards work for the trains." }),
        I("16:00", "B1: buy the N'EX round trip to Shinagawa", { kind: "train", place: "x-nrt", link: "https://www.jreast.co.jp/en/multi/pass/nex.html", linkLabel: "N'EX ticket page", notes: "This is the whole purchase. JR ticket office or a reserved-seat machine with a passport reader, Terminal 1 station B1. Passport in hand. Ask for the N'EX TOKYO Round Trip Ticket to Shinagawa, ¥5,200 each. Trains at 16:19, 16:44, 17:16, 18:15. About 65–70 min. The return half is your Dec 20 train to Narita." }),
        I("16:15", "Pray Asr (and Maghrib ~16:33) at the T1 prayer room", { kind: "prayer", optional: true, place: "x-nrt", notes: "Central Building 3F (before security). As travellers you may also combine prayers." }),
        I("16:44", "N'EX to Shinagawa. Buy the Nozomi on this train", { kind: "train", link: "https://smart-ex.jp/en/", linkLabel: "Buy Nozomi on SmartEX", notes: "Sit down, connect the eSIM, then book Shinagawa → Kyoto. Leave at least 20 minutes to change trains at Shinagawa. If the site misbehaves, buy it at the JR / SmartEX office at Shinagawa. It is a 5-minute stop. After the tickets are on your phone, you are done with decisions." }),
        I("18:00", "Nozomi Shinagawa → Kyoto (~2 h 05 min). Relax", { kind: "train", notes: "Reserved ticket is on your phone. Food for the train: onigiri (salmon 鮭 / tuna ツナ / kombu 昆布), sandwiches, fruit. Check labels for pork (豚/ポーク) and mirin (みりん)." }),
        I("20:05", "Kyoto Station → taxi to Yukari Kyoto (~10 min)", { kind: "taxi", place: "h-kyoto", notes: "Taxi rank at the Karasuma (north) exit, ~¥1,200–1,500. Show the address: 京都市下京区若宮通松原下る亀屋町38" }),
        I("20:30", "Check in at Yukari Kyoto", { kind: "hotel", place: "h-kyoto", notes: "Front desk may close at 22:00: let them know your ETA in advance." }),
        I("21:00", "Late dinner: Ayam-ya Halal Ramen (10 min walk) or konbini", { kind: "food", place: "k-ayam", optional: true, notes: "Check hours in Google Maps first. Fallback: 7-Eleven/Lawson onigiri, eggs, fruit, yogurt." }),
      ],
      food: [{ meal: "Dinner (late)", places: ["k-ayam", "k-honolu-stn"], note: "Honolu Premier near Kyoto Station is open until 22:00: eat there before the taxi if you're hungry." }],
      alts: [{ title: "If the flight is late", items: ["Last useful Nozomi from Shinagawa is about 21:01, arriving Kyoto 23:03. The last is about 21:31.", "Email yukari.kyoto.atlas@gmail.com if you will arrive after 22:00. The front desk may close then. A phone call will not work on data-only service.", "Worst case: sleep near Shinagawa and take an early Nozomi, about 6:00."] }],
    },
    {
      id: "d11", date: "2026-12-11", city: "kyoto", chips: ["kyoto"], base: "kyoto", hotel: "h-kyoto",
      title: "Golden Pavilion, Nijō Castle, Jumu'ah, Imperial Park, Nishiki",
      summary: "Friday: the Kyoto Mosque is next to the Imperial Park, so this is your central/north Kyoto day, ending with Xiwen's tea shops, Nishiki Market and Daimaru.",
      items: [
        I("08:15", "Coffee at Goodman Roaster (5 min walk), then taxi to Kinkaku-ji (~25 min)", { kind: "coffee", place: "k-goodman" }),
        I("09:00", "Kinkaku-ji (Golden Pavilion) at opening", { kind: "sight", place: "k-kinkaku" }),
        I("10:00", "Taxi to Nijō Castle (~15 min)", { kind: "taxi" }),
        I("10:15", "Nijō Castle & Ninomaru Palace", { kind: "sight", place: "k-nijo" }),
        I("11:50", "Taxi to Kyoto Mosque (~15 min)", { kind: "taxi" }),
        I("12:15", "Jumu'ah at Kyoto Mosque", { kind: "prayer", place: "k-mosque", notes: "3 sessions: confirm times by phone (075-291-3499). Limited women's space." }),
        I("13:15", "Lunch: Sudaku halal A5 wagyu yakiniku (Marutamachi)", { kind: "food", place: "k-sudaku" }),
        I("14:30", "Kyoto Gyoen: walk south through the Imperial Park", { kind: "walk", place: "k-gyoen", notes: "Palace grounds entry closes mid-afternoon: if you miss it, the park is still lovely." }),
        I("15:30", "Ippodo Tea (Kaboku tearoom) + APFR next door", { kind: "shop", place: "k-ippodo" }),
        I("16:30", "Teramachi arcade → Nishiki Market (stalls close ~17:30)", { kind: "walk", place: "k-nishiki" }),
        I("17:30", "Daimaru Kyoto: agete (1F) + HARBS (3F)", { kind: "shop", place: "k-agete" }),
        I("19:00", "Dinner (light): Shinjuku-tei Gion ramen or Ayam-ya", { kind: "food", place: "k-shinjukutei" }),
      ],
      food: [
        { meal: "Lunch (book)", places: ["k-sudaku"] },
        { meal: "Dinner", places: ["k-shinjukutei", "k-ayam", "k-honolu"] },
      ],
      alts: [{ title: "Also nearby", items: ["<i>here Kyoto</i> café and Smart Coffee (Teramachi), both from Xiwen's list, fit between Ippodo and Nishiki."] }],
    },
    {
      id: "d12", date: "2026-12-12", city: "kyoto", chips: ["kyoto", "uji"], base: "kyoto", hotel: "h-kyoto",
      title: "Fushimi Inari at dawn → Uji matcha → halal kaiseki",
      summary: "Both on the JR Nara Line. Inari at 7:30 before Saturday crowds, Uji for Byōdō-in and matcha, then a proper Kyoto kaiseki dinner (halal-certified).",
      items: [
        I("07:00", "Subway 1 stop Gojō → Kyoto, JR Nara Line to Inari (5 min)", { kind: "train" }),
        I("07:30", "Fushimi Inari Taisha: hike to Yotsutsuji viewpoint", { kind: "sight", place: "k-fushimi", notes: "Allow 1.5–2 h. Bring water." }),
        I("09:30", "JR Inari → Uji (~17 min, ¥240)", { kind: "train" }),
        I("10:00", "Nakamura Tokichi Honten: get a queue ticket", { kind: "coffee", place: "u-tokichi", notes: "Café: no reservations. (The tea-grinding experience needs online booking.)" }),
        I("10:15", "Byōdō-in (Phoenix Hall) + museum", { kind: "sight", place: "u-byodoin" }),
        I("11:30", "Uji River, Uji Bridge, Ujigami Shrine", { kind: "walk", place: "u-ujigami" }),
        I("12:15", "Break the fast: matcha parfait at Nakamura Tokichi", { kind: "coffee", place: "u-tokichi" }),
        I("13:00", "Taihō-an: simple matcha (walk-in usucha ¥1,500)", { kind: "sight", place: "u-taihoan", optional: true }),
        I("13:45", "JR back to Kyoto → lunch at Honolu Premier Kyoto Station South", { kind: "food", place: "k-honolu-stn", notes: "Certified halal, prayer room for diners. (Uji has no confirmed halal restaurant; vegan Yamagoya is the backup.)" }),
        I("15:15", "Kurasu Kyoto Stand coffee + Kyoto Station Skyway", { kind: "coffee", place: "k-kurasu" }),
        I("16:00", "Rest at the hotel", { kind: "rest", place: "h-kyoto" }),
        I("18:00", "HALAL KAISEKI at Honke Tankuma Honten (BOOK)", { kind: "food", place: "k-tankuma", notes: "Ask for the halal kaiseki course when reserving. Last order 19:30." }),
        I("20:15", "Stroll Pontochō & the Kamogawa riverbank", { kind: "walk", place: "k-pontocho", optional: true }),
      ],
      food: [
        { meal: "Snacks in Uji", places: ["u-tokichi", "u-yamagoya"], note: "Matcha sweets: ask about gelatin in jellies." },
        { meal: "Late lunch", places: ["k-honolu-stn"] },
        { meal: "Dinner (book)", places: ["k-tankuma"], note: "Too pricey? Swap for Sudaku Teppan (Gion Kobe beef) or Shinjuku-tei ramen." },
      ],
    },
    {
      id: "d13", date: "2026-12-13", city: "kyoto", chips: ["kyoto"], base: "kyoto", hotel: "h-kyoto",
      title: "Eastern Kyoto: Philosopher's Path → Kiyomizu → Gion at night",
      summary: "Walk the east side north to south, finishing in lantern-lit Gion with your shared-favorite halal omakase dinner. It's Sunday, so start early.",
      items: [
        I("08:15", "Taxi to Ginkaku-ji (~20 min, ~¥2,000)", { kind: "taxi", notes: "Or the weekend-only EX100 sightseeing bus from Kyoto Station (¥500)." }),
        I("09:00", "Ginkaku-ji (Silver Pavilion)", { kind: "sight", place: "k-ginkaku" }),
        I("09:45", "Walk the Philosopher's Path south (~40 min)", { kind: "walk", place: "k-philo" }),
        I("10:45", "Nanzen-ji & the brick aqueduct", { kind: "sight", place: "k-nanzen" }),
        I("11:30", "Murin-an Garden: matcha on the veranda", { kind: "sight", place: "k-murin" }),
        I("12:30", "Lunch: Halal Ramen Honolu Premier Gion (Kawaramachi)", { kind: "food", place: "k-honolu", notes: "Taxi ~10 min. Kyoto Museum of Photography (Xiwen's list) is on the way, near Sanjō." }),
        I("14:00", "Kiyomizu-dera", { kind: "sight", place: "k-kiyomizu", notes: "Taxi to Gojō-zaka, then walk up." }),
        I("15:00", "GOKAGO café, then down Sannenzaka & Ninenzaka", { kind: "coffee", place: "k-gokago" }),
        I("15:45", "Salon de Muge tea break / Nene-no-michi", { kind: "coffee", place: "k-muge", optional: true }),
        I("16:30", "Yasaka Shrine at dusk (sunset 16:46)", { kind: "sight", place: "k-yasaka" }),
        I("17:00", "Gion evening: Hanamikōji → Shirakawa Lane", { kind: "walk", place: "k-gion", notes: "No photos in the private lanes off Hanamikōji. Shirakawa is the prettiest spot." }),
        I("18:30", "Dinner: Kyoto Omakase Sushi & Wagyu Halal Gion (BOOK)", { kind: "food", place: "k-omakase" }),
      ],
      food: [
        { meal: "Lunch", places: ["k-honolu", "k-shinjukutei"] },
        { meal: "Dinner (book)", places: ["k-omakase", "k-sudaku-teppan"], note: "Sudaku Teppan (Gion, Kobe beef) is the backup if the omakase is full." },
      ],
      alts: [{ title: "Too tired? Shorter version", items: ["Skip Ginkaku-ji and the Philosopher's Path: start at Kiyomizu-dera at 10:00 → Sannenzaka → lunch → Yasaka → Gion at dusk."] }],
    },
    {
      id: "d14", date: "2026-12-14", city: "kyoto", chips: ["kyoto", "nara"], base: "kyoto", hotel: "h-kyoto", prayerCity: "kyoto",
      title: "Day trip to Nara: deer, Great Buddha, lanterns",
      summary: "Monday is the quietest day for Nara. Kintetsu from Kyoto Station puts you right by the park, with a certified halal lunch in front of Tōdai-ji.",
      items: [
        I("08:00", "Kyoto → Kintetsu Limited Express to Kintetsu-Nara (35 min, ¥1,280)", { kind: "train", notes: "Or Kintetsu Express (46 min, ¥760, no seat ticket)." }),
        I("09:00", "Kōfuku-ji → walk into Nara Park, meet the deer", { kind: "sight", place: "n-kofukuji" }),
        I("09:45", "Tōdai-ji Great Buddha Hall", { kind: "sight", place: "n-todaiji" }),
        I("10:45", "Nigatsu-dō hillside hall: view over Nara", { kind: "sight", place: "n-nigatsudo" }),
        I("11:30", "Forest path to Kasuga Taisha (lantern shrine)", { kind: "sight", place: "n-kasuga" }),
        I("12:30", "Lunch + Dhuhr: Nara Halal Restaurant & RAMEN (prayer room, ~15 min walk back)", { kind: "food", place: "n-halal" }),
        I("13:45", "Isuien Garden (open Mondays)", { kind: "sight", place: "n-isuien", optional: true }),
        I("14:30", "Nakatanidou mochi + Naramachi old town", { kind: "walk", place: "n-naramachi" }),
        I("16:30", "Kintetsu back to Kyoto", { kind: "train" }),
        I("19:00", "Dinner: Wagyu Sukiyaki HALRA (BOOK)", { kind: "food", place: "k-halra" }),
      ],
      food: [
        { meal: "Lunch", places: ["n-halal", "n-gyumon"] },
        { meal: "Dinner (book)", places: ["k-halra", "k-honolu"] },
      ],
      alts: [{ title: "Swap", items: ["If Monday is rainy, swap with Dec 13 (Sunday). Note: Tankuma is closed Sundays and on Dec 14."] }],
    },
    {
      id: "d15", date: "2026-12-15", city: "osaka", chips: ["kyoto", "osaka"], base: "osaka", hotel: "h-osaka", prayerCity: "osaka",
      title: "Arashiyama → move to Osaka → Dōtonbori & A5 wagyu",
      summary: "Lock the carry-ons at Kyoto Station, see the bamboo grove with a halal lunch by the river, then a 28-minute hop to Osaka for a neon night.",
      alerts: [{ type: "warn", html: "Yukari's desk may not be staffed in the morning, so put your carry-ons in <b>coin lockers at Kyoto Station</b> (medium/large ~¥500–800, pay with Suica) and grab them on the way to Osaka. Lockers fill up by ~10:00, so arrive early. Crosta Kyoto (B1) is the staffed backup." }],
      items: [
        I("08:00", "Check out; subway Gojō → Kyoto (1 stop) with carry-ons", { kind: "taxi", place: "x-kyotostn" }),
        I("08:20", "Put carry-ons in Kyoto Station coin lockers", { kind: "luggage", place: "x-kyotostn" }),
        I("08:40", "JR Sagano Line → Saga-Arashiyama (~15 min)", { kind: "train" }),
        I("09:10", "Arashiyama Bamboo Grove", { kind: "sight", place: "k-arashiyama" }),
        I("09:45", "Tenryū-ji garden", { kind: "sight", place: "k-tenryuji" }),
        I("11:00", "Togetsukyō Bridge & riverside", { kind: "walk" }),
        I("11:45", "Lunch: Yoshiya 'Oku no Niwa' halal yakiniku/sukiyaki (BOOK by 17:00 the day before)", { kind: "food", place: "k-yoshiya" }),
        I("13:15", "JR back to Kyoto Station, collect carry-ons", { kind: "train", place: "x-kyotostn" }),
        I("13:45", "JR Special Rapid Kyoto → Osaka (28 min, ¥580)", { kind: "train" }),
        I("14:30", "Osaka Station → apartment (taxi ~10 min, or walk ~20 min)", { kind: "taxi", place: "h-osaka", notes: "Check-in from 15:00. Wait at Ult Coffee around the corner if early." }),
        I("15:00", "Check in at U-Heim", { kind: "hotel", place: "h-osaka" }),
        I("15:45", "Osaka Castle park at sunset (exterior) + SOT Coffee", { kind: "sight", place: "o-castle", optional: true, notes: "Museum inside closes at 17:00. The exterior at sunset (16:48) is the highlight." }),
        I("17:30", "Shinsaibashi arcade → Dōtonbori neon", { kind: "walk", place: "o-dotonbori" }),
        I("19:00", "Dinner: A5 Wagyu Yakiniku PANGA (BOOK)", { kind: "food", place: "o-panga" }),
      ],
      food: [
        { meal: "Lunch (book)", places: ["k-yoshiya"] },
        { meal: "Dinner (book)", places: ["o-panga", "o-gyumon", "o-marhaba"] },
      ],
      alts: [{ title: "Lighter morning", items: ["Skip Arashiyama: sleep in, check out at 10:00, go straight to Osaka, and add Kuromon Market & Shinsekai in the afternoon."] }],
    },
    {
      id: "d16", date: "2026-12-16", city: "osaka", chips: ["osaka", "kobe"], base: "osaka", hotel: "h-osaka", prayerCity: "kobe",
      title: "Kobe: Kitano, Japan's first mosque, halal Kobe beef, harbour",
      summary: "20 minutes by JR. Hillside Kitano and the Kobe Mosque, a certified halal Kobe beef lunch, the waterfront at sunset, then Osaka's Nakanoshima lights next to your apartment.",
      items: [
        I("08:30", "Coffee at Ult Coffee Roasters (around the corner)", { kind: "coffee", place: "o-ult" }),
        I("09:30", "JR Special Rapid Osaka → Sannomiya (22 min, ¥420)", { kind: "train", notes: "Or Hankyu from Osaka-umeda (~28 min, ¥330)." }),
        I("10:15", "Kitano Ijinkan: old foreign-quarter lanes", { kind: "walk", place: "kb-kitano" }),
        I("11:30", "Kobe Muslim Mosque: visit & pray Dhuhr (~11:55)", { kind: "prayer", place: "kb-mosque" }),
        I("12:45", "LUNCH: halal Kobe beef at Kobe Beef Steak SAKURA (BOOK)", { kind: "food", place: "kb-sakura", notes: "Lunch last entry 14:00. Splurge alternative: Misono (email 3 days ahead)." }),
        I("14:30", "Ikuta Shrine → Motomachi → Nankinmachi (look, don't eat)", { kind: "walk", place: "kb-ikuta" }),
        I("15:45", "Meriken Park, Port Tower, BE KOBE sign", { kind: "sight", place: "kb-meriken", notes: "TOTTEI Christmas Market runs Dec 4–25 on the waterfront." }),
        I("16:30", "Harborland at sunset (16:50)", { kind: "walk", place: "kb-harborland" }),
        I("17:45", "JR back to Osaka", { kind: "train" }),
        I("18:45", "Osaka Hikari Renaissance light-up at Nakanoshima (Dec 11–25)", { kind: "sight", place: "o-nakanoshima" }),
        I("19:45", "Dinner: Yakiniku Yodoya (Dōjimahama, by Nakanoshima) or Buyu-Den ramen", { kind: "food", place: "o-yodoya", notes: "After a Kobe beef lunch, halal ramen may be plenty." }),
        I("21:00", "Pack for the early train", { kind: "luggage" }),
      ],
      food: [
        { meal: "Lunch: halal Kobe beef (book)", places: ["kb-sakura", "kb-misono", "kb-alis"], note: "Ali's Halal Kitchen (near the mosque) is the budget option." },
        { meal: "Dinner", places: ["o-yodoya", "o-buyuden"] },
      ],
    },
    {
      id: "d17", date: "2026-12-17", city: "tokyo", chips: ["osaka", "tokyo"], base: "tokyo", hotel: "h-tokyo", prayerCity: "tokyo",
      title: "Nozomi 242 to Tokyo (Fuji from seat 4E!) → Asakusa",
      summary: "Early train with Mt Fuji around 9:45 out of the E-side window, bags dropped in Kanda, an Asakusa afternoon and halal wagyu yakiniku for dinner.",
      alerts: [{ type: "ok", html: "Your seats <b>Car 14, 4D/4E</b> are on the Fuji side. Sit at <b>4E (window)</b> and look out between Shizuoka and Shin-Fuji (~9:40–9:55). Clear winter mornings give the best odds." }],
      items: [
        I("07:15", "Taxi apartment → Shin-Osaka (~15–20 min)", { kind: "taxi", place: "x-shinosaka", notes: "Book a GO-app taxi the night before. Or taxi to Osaka Station + JR 4 min to Shin-Osaka. Grab a coffee at the station." }),
        I("08:06", "Nozomi 242 Shin-Osaka → Tokyo · Car 14, 4D/4E", { kind: "train", notes: "Arrives Tokyo 10:33." }),
        I("09:45", "Look out for Mt Fuji (seat E side)", { kind: "note" }),
        I("10:33", "Arrive Tokyo Station; agete at Daimaru Tokyo if you like", { kind: "train", place: "x-tokyostn" }),
        I("11:00", "JR one stop to Kanda → drop bags at hotel", { kind: "hotel", place: "h-tokyo" }),
        I("12:00", "Lunch: Ayam-ya Halal Ramen Tokyo (Okachimachi)", { kind: "food", place: "t-ayam" }),
        I("13:15", "Sensō-ji, Kaminarimon & Nakamise-dōri", { kind: "sight", place: "t-sensoji" }),
        I("14:30", "Suzukien matcha gelato + SALAM halal souvenirs", { kind: "coffee", place: "t-suzukien" }),
        I("15:30", "Back to hotel: check in & rest", { kind: "hotel", place: "h-tokyo" }),
        I("17:30", "Optional: Tokyo Skytree at night, or Sensō-ji lit up", { kind: "sight", place: "t-skytree", optional: true }),
        I("19:00", "Dinner: Ninja Yakiniku Halal Wagyu Asakusa (BOOK)", { kind: "food", place: "t-ninja" }),
      ],
      food: [
        { meal: "Lunch", places: ["t-ayam", "t-hangry"] },
        { meal: "Dinner (book)", places: ["t-ninja", "t-gyumon-asakusa", "t-honolu-asakusa"] },
        { meal: "Gifts", places: ["t-salam"], note: "Halal-certified Japanese snacks to take home." },
      ],
    },
    {
      id: "d18", date: "2026-12-18", city: "tokyo", chips: ["tokyo"], base: "tokyo", hotel: "h-tokyo",
      title: "Meiji Jingū → Jumu'ah at Tokyo Camii → Shibuya night (Sky at 21:00)",
      summary: "Friday: forest shrine, Friday prayer at Tokyo's beautiful Turkish mosque, Omotesandō coffee, halal wagyu dinner, the blue-lit avenue, then Shibuya Sky at night (booked 21:00).",
      items: [
        I("08:30", "JR Chūō/Yamanote to Harajuku (~25 min)", { kind: "train" }),
        I("09:00", "Meiji Jingū forest shrine", { kind: "sight", place: "t-meiji" }),
        I("10:15", "Yoyogi Park walk → Tokyo Camii (~20 min)", { kind: "walk", place: "t-yoyogi" }),
        I("11:15", "Tokyo Camii: Jumu'ah prayer", { kind: "prayer", place: "t-camii", notes: "Confirm khutbah time at tokyocamii.org. Halal market downstairs." }),
        I("13:00", "Lunch: Halal Wagyu Stall (Shibuya)", { kind: "food", place: "t-wagyustall" }),
        I("14:15", "Takeshita-dōri & Omotesandō; Koffee Mameya beans", { kind: "shop", place: "t-mameya" }),
        I("15:45", "Shibuya shopping: Miyashita Park, Parco, Tower Records", { kind: "shop", optional: true, notes: "Free time before dinner." }),
        I("17:15", "Shibuya Crossing & Hachikō at dusk", { kind: "walk", place: "t-crossing" }),
        I("18:30", "Dinner: Halal Wagyu Yakiniku Gyumon Shibuya (BOOK)", { kind: "food", place: "t-gyumon" }),
        I("20:00", "Blue Cave illumination walk (Kōen-dōri)", { kind: "walk", place: "t-bluecave", notes: "Lit 17:00–22:00, 10 min from Gyumon." }),
        I("21:00", "Shibuya Sky night view (BOOKED 21:00)", { kind: "sight", place: "t-shibuyasky", notes: "Last admission 21:20. Your ticket QR is under Bookings → Shibuya Sky (attach it there)." }),
      ],
      food: [
        { meal: "Lunch", places: ["t-wagyustall"] },
        { meal: "Dinner (book)", places: ["t-gyumon", "t-honolu-ebisu"] },
      ],
      alts: [{ title: "Also in this area (Xiwen's list)", items: ["THE SLICE wagyu shabu-shabu (Aoyama): Muslim-friendly, not certified.", "Halal Ramen Honolu & 95YOOYA in Ebisu, neel near Nakameguro: easy add-ons on Saturday."] }],
    },
    {
      id: "d19", date: "2026-12-19", city: "tokyo", chips: ["tokyo"], base: "tokyo", hotel: "h-tokyo",
      title: "Imperial gardens, Ginza matcha, teamLab or Ebisu, Roppongi lights",
      summary: "Last full day. Gardens near the hotel, Tokyo Station halal hamburg (Xiwen saved Kiwamiya), Ginza on its car-free Saturday, an afternoon pick, Roppongi lights and an A5 wagyu farewell dinner by the hotel.",
      items: [
        I("09:00", "Imperial Palace East Gardens (15 min walk)", { kind: "sight", place: "t-eastgarden" }),
        I("10:30", "Marunouchi & Tokyo Station's red-brick facade", { kind: "walk", place: "t-marunouchi" }),
        I("12:00", "Lunch: Kiwamiya halal wagyu hamburg (Tokyo Station)", { kind: "food", place: "t-kiwamiya", notes: "Order the halal hamburg. Queue forms by noon." }),
        I("13:15", "Ginza: Itoya, Uniqlo flagship, Cloud Club Matcha", { kind: "shop", place: "t-ginza", notes: "Chūō-dōri is pedestrian-only on Saturday afternoons. Cloud Club Matcha is in Ginza too.", xiwen: true }),
        I("14:30", "teamLab Planets (BOOK) or Ebisu + Nakameguro (neel)", { kind: "sight", place: "t-teamlab" }),
        I("17:30", "Roppongi Hills: Tokyo City View + Keyakizaka illumination", { kind: "sight", place: "t-cityview" }),
        I("19:30", "Farewell dinner: Nikunotakumi SHOUTAIAN Kanda (BOOK)", { kind: "food", place: "t-shoutaian", notes: "4 min from the hotel: no late-night commute." }),
        I("21:00", "Pack for tomorrow", { kind: "luggage" }),
      ],
      food: [
        { meal: "Lunch", places: ["t-kiwamiya", "t-honolu-ebisu"] },
        { meal: "Dinner (book)", places: ["t-shoutaian", "t-shinjukutei", "t-panga-ueno"] },
      ],
      alts: [{ title: "Other ways to spend today", items: ["<b>Akihabara + Ueno museums</b>: close to the hotel and good on a rainy day.", "<b>Shinjuku</b>: Shinjuku Gyoen, coffee swamp, Café Aaliya French toast, Shinjuku-tei / Honolu halal ramen.", "<b>Mt Fuji day trip</b> to Kawaguchiko (Xiwen saved Idaten tempura there): ~2 h each way by bus, only on a clear day."] }],
    },
    {
      id: "d20", date: "2026-12-20", city: "tokyo", chips: ["tokyo", "travel"], base: "tokyo", hotel: "h-tokyo", prayerCity: "tokyo",
      title: "Last morning → N'EX 12:33 → UA838 at 16:55",
      summary: "Easy morning near the hotel, leave by 12:00, Narita by ~13:30, halal lunch before security.",
      items: [
        I("08:00", "Kanda Myōjin morning walk / Akihabara", { kind: "walk", place: "t-akiba", notes: "Akihabara is one stop from the hotel. Kanda Myōjin is a 10-minute walk if you'd rather have a shrine.", xiwen: true }),
        I("09:45", "Check out (10:00, or 11:00 if booked direct); leave carry-ons at the desk", { kind: "hotel", place: "h-tokyo" }),
        I("10:15", "Last shopping at Tokyo Station (Character Street, Gransta)", { kind: "shop", place: "x-tokyostn", optional: true }),
        I("12:00", "Collect carry-ons → JR 1 stop to Tokyo Station", { kind: "train", notes: "N'EX platforms are deep underground: allow 10–15 min." }),
        I("12:33", "N'EX Tokyo → Narita T1 (arr 13:26)", { kind: "train", notes: "Use the return half of your N'EX Round Trip ticket. Backup: 13:03 → 13:57." }),
        I("13:30", "Check in with United, then halal lunch at Kineya Mugimaru (5F)", { kind: "food", place: "nrt-kineya", notes: "Nothing halal after security. Pray Dhuhr/Asr at Central Bldg 3F (before) or 2F (after security)." }),
        I("16:55", "UA838 NRT → SFO (arrives 09:30 same day)", { kind: "flight" }),
      ],
      food: [{ meal: "Lunch at the airport", places: ["nrt-kineya"] }],
    },
  ];

  // ---------- Per-stop extras, keyed by "dayId HH:MM" ----------
  // cost: [estimated yen for TWO people, short explanation]
  const COSTS = {
    "d10 16:00": [10400, "N'EX Round Trip ¥5,200 × 2 (also covers Dec 20)"],
    "d10 18:00": [27940, "Nozomi ¥13,970 × 2 (SmartEX)"],
    "d10 20:05": [1500, "Taxi ~¥1,200–1,500"],
    "d10 21:00": [3000, "Ramen ~¥1,500 pp"],
    "d11 08:15": [3700, "Coffee ~¥1,200 + taxi ~¥2,500"],
    "d11 09:00": [1000, "¥500 pp"],
    "d11 10:00": [1500, "Taxi ~¥1,500"],
    "d11 10:15": [2600, "¥1,300 pp"],
    "d11 11:50": [1800, "Taxi ~¥1,800"],
    "d11 12:15": [0, "Free (donation welcome)"],
    "d11 13:15": [13000, "Halal yakiniku lunch set ~¥5,500–7,000 pp"],
    "d11 14:30": [0, "Free"],
    "d11 15:30": [3000, "Matcha + sweet ~¥1,500 pp"],
    "d11 16:30": [2000, "Snacks ~¥1,000 pp"],
    "d11 17:30": [3000, "HARBS cake ~¥1,500 pp"],
    "d11 19:00": [5000, "Ramen ~¥2,500 pp + walk/bus home"],
    "d12 07:00": [740, "Subway ¥220 + JR ¥150 pp"],
    "d12 07:30": [0, "Free"],
    "d12 09:30": [480, "JR ¥240 pp"],
    "d12 10:15": [2000, "¥700 + ¥300 hall interior pp"],
    "d12 12:15": [4000, "Matcha parfait ~¥2,000 pp"],
    "d12 13:00": [3000, "Usucha ¥1,500 pp"],
    "d12 13:45": [4480, "JR ¥240 pp + lunch ~¥2,000 pp"],
    "d12 15:15": [1400, "Coffee ~¥700 pp"],
    "d12 18:00": [77900, "Halal kaiseki ¥33,000 + 15% ≈ ¥37,950 pp + taxis ~¥2,000"],
    "d13 08:15": [2000, "Taxi ~¥2,000"],
    "d13 09:00": [1000, "¥500 pp"],
    "d13 10:45": [1200, "Grounds free; Sanmon gate ~¥600 pp"],
    "d13 11:30": [2400, "¥600 pp + matcha set ~¥600 pp"],
    "d13 12:30": [5100, "Taxi ~¥1,500 + ramen ~¥1,800 pp"],
    "d13 14:00": [2200, "Taxi ~¥1,200 + ¥500 pp"],
    "d13 15:00": [1600, "Coffee ~¥800 pp"],
    "d13 15:45": [2400, "Tea set ~¥1,200 pp"],
    "d13 17:00": [0, "Free"],
    "d13 18:30": [89100, "Omakase entry course ¥43,780 pp + taxi home ~¥1,500"],
    "d14 08:00": [3000, "Subway ¥220 + Kintetsu Ltd Exp ¥1,280 pp"],
    "d14 09:45": [1600, "¥800 pp"],
    "d14 12:30": [7000, "~¥3,500 pp"],
    "d14 10:45": [0, "Free"],
    "d14 11:30": [1400, "Outer area free; inner ¥700 pp"],
    "d14 13:45": [2400, "~¥1,200 pp"],
    "d14 14:30": [400, "Mochi ~¥200 pp"],
    "d14 16:30": [1960, "Kintetsu Express ¥760 + subway ¥220 pp"],
    "d14 19:00": [19000, "Sukiyaki set ¥8,000–9,000 pp + taxi ~¥1,000"],
    "d15 08:00": [440, "Subway ¥220 pp"],
    "d15 08:20": [1400, "2 medium lockers ~¥700 each"],
    "d15 08:40": [480, "JR ¥240 pp"],
    "d15 09:10": [0, "Free"],
    "d15 09:45": [1000, "Garden ¥500 pp"],
    "d15 11:45": [15000, "Halal yakiniku ¥6,500 / sukiyaki ¥7,700 pp"],
    "d15 13:15": [480, "JR ¥240 pp"],
    "d15 13:45": [1160, "JR ¥580 pp"],
    "d15 14:30": [1200, "Taxi ~¥1,000–1,300 (or walk 20 min, free)"],
    "d15 15:45": [1700, "Subway ¥240 pp; castle museum ¥600 pp optional"],
    "d15 17:30": [480, "Subway ¥240 pp"],
    "d15 19:00": [31500, "A5 course ~¥16,500 or platter ~¥10,000 pp + taxi home ~¥1,500"],
    "d16 08:30": [1400, "Coffee ~¥700 pp"],
    "d16 09:30": [840, "JR ¥420 pp"],
    "d16 11:30": [0, "Free (donation welcome)"],
    "d16 12:45": [40000, "Halal Kobe beef lunch ~¥15,000–25,000 pp (halal wagyu ~¥9,000)"],
    "d16 15:45": [2400, "Port Tower deck ~¥1,200 pp (optional)"],
    "d16 17:45": [840, "JR ¥420 pp"],
    "d16 18:45": [0, "Free"],
    "d16 19:45": [16000, "Halal yakiniku ~¥6,000–10,000 pp (ramen ~¥3,000 pp)"],
    "d17 07:15": [2800, "Taxi ~¥2,500–3,000"],
    "d17 08:06": [0, "Already paid (SmartEX)"],
    "d17 11:00": [300, "JR ¥150 pp"],
    "d17 12:00": [3300, "JR ¥150 pp + ramen ~¥1,500 pp"],
    "d17 13:15": [360, "Ginza Line ¥180 pp; temple free"],
    "d17 14:30": [1600, "Gelato ~¥800 pp"],
    "d17 15:30": [360, "Subway ¥180 pp"],
    "d17 17:30": [6000, "Skytree ~¥2,100–3,500 pp"],
    "d17 19:00": [23800, "Halal wagyu ~¥7,000–15,000 pp + taxi home ~¥1,800"],
    "d18 08:30": [420, "JR ¥210 pp"],
    "d18 09:00": [0, "Free"],
    "d18 11:15": [0, "Free"],
    "d18 13:00": [7000, "~¥2,000–5,000 pp"],
    "d18 14:15": [2500, "Coffee beans ~¥2,000–3,000/bag"],
    "d18 15:45": [0, "Free (shopping extra)"],
    "d18 20:00": [0, "Free"],
    "d18 21:00": [6800, "¥3,400 pp (paid online)"],
    "d18 17:15": [0, "Free"],
    "d18 18:30": [24400, "Halal wagyu ~¥8,000–15,000 pp + JR home ¥210 pp"],
    "d19 09:00": [0, "Free"],
    "d19 12:00": [6000, "Halal hamburg ~¥2,500–3,500 pp"],
    "d19 13:15": [3000, "Matcha ~¥1,500 pp"],
    "d19 14:30": [8600, "teamLab ~¥3,800–4,200 pp + subway"],
    "d19 17:30": [5400, "City View ~¥2,000–2,500 pp + subway"],
    "d19 19:30": [20000, "A5 wagyu ~¥5,000–15,000 pp"],
    "d20 12:00": [300, "JR ¥150 pp"],
    "d20 12:33": [0, "Covered by your N'EX Round Trip ticket"],
    "d20 13:30": [2400, "Udon ~¥800–1,500 pp"],
  };

  // alt: 1–2 alternatives per stop: { place, why } or { title, why }
  const ALTS = {
    "d10 21:00": [{ place: "k-honolu-stn", why: "Open till 22:00 near Kyoto Station: eat before the taxi" }, { title: "Konbini dinner", why: "7-Eleven/Lawson onigiri, eggs, fruit (~¥1,000 for two)" }],
    "d11 08:15": [{ place: "k-here", why: "Café 10 min north of the hotel" }, { place: "k-smart", why: "Classic 1932 kissaten for coffee (famous hotcakes for a non-fasting day)" }],
    "d11 09:00": [{ place: "k-daitokuji", why: "Xiwen's list. Opens early; adds about 1–1.5h north of here" }, { place: "k-ryoanji", why: "Famous Zen rock garden, 5 min away" }],
    "d11 10:15": [{ place: "k-gyoen", why: "Skip the castle; longer, free walk in the Imperial Park" }],
    "d11 13:15": [{ place: "k-honolu", why: "Cheaper halal ramen, no booking" }, { place: "k-shinjukutei", why: "Halal wagyu ramen in Gion" }],
    "d11 14:30": [{ place: "k-shimogamo", why: "Ancient forest shrine 10 min north of the mosque" }],
    "d11 15:30": [{ place: "k-smart", why: "Kissaten coffee & hotcakes on Teramachi" }, { place: "k-here", why: "Café with pastries" }],
    "d11 16:30": [{ place: "k-pontocho", why: "Lantern-lit alley stroll instead" }],
    "d11 17:30": [{ place: "k-kyotostnview", why: "Free rooftop & Skyway at Kyoto Station" }],
    "d11 19:00": [{ place: "k-ayam", why: "Halal ramen 10 min walk from the hotel" }, { place: "k-halra", why: "Wagyu sukiyaki splurge (book)" }],
    "d12 07:30": [{ place: "k-tofukuji", why: "Quieter Zen temple one stop away" }],
    "d12 10:15": [{ place: "u-genji", why: "Indoor museum if it's cold or raining" }],
    "d12 12:15": [{ place: "u-omotesando", why: "Matcha soft-serve on the temple approach street" }],
    "d12 13:00": [{ place: "u-tokichi", why: "Hands-on tea-grinding experience (book online)" }, { place: "u-genji", why: "Tale of Genji Museum" }],
    "d12 13:45": [{ place: "u-yamagoya", why: "Vegan set lunch in Uji (closed Thu)" }, { place: "k-ayam", why: "Halal ramen near the hotel" }],
    "d12 15:15": [{ place: "k-goodman", why: "Roaster 5 min from the hotel" }],
    "d12 18:00": [{ place: "k-sudaku-teppan", why: "Kobe beef teppanyaki in Gion (~¥10,000 pp)" }, { place: "k-halra", why: "Halal wagyu sukiyaki (~¥10,000 pp)" }],
    "d12 20:15": [{ place: "k-shirakawa", why: "Lantern-lit canal street in Gion" }],
    "d13 09:00": [{ place: "k-honenin", why: "Free, mossy temple just off the path" }],
    "d13 10:45": [{ place: "k-heian", why: "Giant vermilion shrine 10 min away" }],
    "d13 11:30": [{ place: "k-heian", why: "Heian Shrine garden" }, { place: "k-photo", why: "Small photography museum nearby" }],
    "d13 12:30": [{ place: "k-shinjukutei", why: "Halal wagyu ramen in Gion" }, { place: "k-sudaku-teppan", why: "Kobe beef lunch set in Gion" }],
    "d13 14:00": [{ place: "k-kodaiji", why: "Elegant temple with a bamboo grove, fewer crowds" }],
    "d13 15:00": [{ place: "k-muge", why: "Tea salon near Kōdai-ji" }],
    "d13 15:45": [{ place: "k-kodaiji", why: "Kōdai-ji & its bamboo grove" }],
    "d13 17:00": [{ place: "k-pontocho", why: "Pontochō alley by the river" }],
    "d13 18:30": [{ place: "k-sudaku-teppan", why: "Kobe beef teppanyaki in Gion (book)" }, { place: "k-shinjukutei", why: "Casual halal wagyu ramen" }],
    "d14 12:30": [{ place: "n-gyumon", why: "Halal wagyu ramen by Kintetsu-Nara" }, { place: "n-py", why: "Cheaper halal curry (cash only)" }],
    "d14 10:45": [{ place: "n-isuien", why: "Elegant strolling garden" }],
    "d14 11:30": [{ place: "n-isuien", why: "Isuien Garden instead of the forest walk" }],
    "d14 13:45": [{ place: "n-naramachi", why: "More time in the old town" }],
    "d14 19:00": [{ place: "k-honolu", why: "Casual halal ramen, no booking" }, { place: "k-ayam", why: "Halal ramen near the hotel" }],
    "d15 09:45": [{ place: "k-okochi", why: "Hillside villa garden with matcha included" }],
    "d15 11:00": [{ place: "k-monkey", why: "Wild monkeys & city panorama (20-min climb)" }],
    "d15 11:45": [{ place: "k-oagari", why: "Halal wagyu with prayer room, no booking needed" }, { place: "k-honolu-stn", why: "Eat at Kyoto Station on the way" }],
    "d15 15:45": [{ place: "o-umedasky", why: "Sunset rooftop view near the apartment" }, { place: "o-nakanoshima", why: "Riverside lights, 10 min walk" }],
    "d15 17:30": [{ place: "o-shinsekai", why: "Xiwen's list: Tsūtenkaku and the retro streets, 15 min south" }, { place: "o-shinsaibashi", why: "Covered shopping arcade" }],
    "d15 19:00": [{ place: "o-gyumon", why: "Halal wagyu ramen, no booking" }, { place: "o-marhaba", why: "Halal ramen by Dōtonbori" }],
    "d16 08:30": [{ place: "o-sot", why: "Specialty coffee at Tenmabashi" }],
    "d16 10:15": [{ place: "kb-nunobiki", why: "Ropeway & herb gardens with city views" }],
    "d16 12:45": [{ place: "kb-misono", why: "Splurge: the birthplace of teppanyaki" }, { place: "kb-alis", why: "Budget halal Pakistani near the mosque" }],
    "d16 15:45": [{ place: "kb-harborland", why: "Straight to the harbour mall & Ferris wheel" }],
    "d16 16:30": [{ place: "kb-nunobiki", why: "Night view from the ropeway" }],
    "d16 18:45": [{ place: "o-umedasky", why: "Floating Garden night view" }],
    "d16 19:45": [{ place: "o-buyuden", why: "Halal wagyu ramen, no booking" }, { place: "o-gyumon", why: "Halal wagyu ramen in Dōtonbori" }],
    "d17 12:00": [{ place: "t-hangry", why: "Halal fried chicken 3 min from the hotel" }, { place: "t-shoutaian", why: "A5 wagyu lunch set near the hotel" }],
    "d17 14:30": [{ place: "t-salam", why: "Halal snacks & souvenirs" }],
    "d17 17:30": [{ place: "t-ueno", why: "Ameyoko market evening stroll" }],
    "d17 19:00": [{ place: "t-gyumon-asakusa", why: "Halal wagyu ramen by Kaminarimon" }, { place: "t-honolu-asakusa", why: "Halal ramen behind Sensō-ji" }],
    "d18 13:00": [{ place: "t-camii", why: "Halal market & café in the mosque" }, { place: "t-honolu-ebisu", why: "Halal ramen in Ebisu" }],
    "d18 14:15": [{ place: "t-harajuku", why: "Takeshita-dōri street fashion" }],
    "d18 18:30": [{ place: "t-wagyustall", why: "Casual halal wagyu bowls" }, { place: "t-slice", why: "Wagyu shabu-shabu (Muslim-friendly, not certified)" }],
    "d19 09:00": [{ place: "t-kandamyojin", why: "Colorful shrine 10 min from the hotel" }],
    "d19 12:00": [{ place: "t-ayam", why: "Halal ramen (Okachimachi)" }, { place: "t-hangry", why: "Halal fried chicken near the hotel" }],
    "d19 13:15": [{ place: "t-akiba", why: "Electronics & anime instead of Ginza" }],
    "d17 13:15": [{ place: "t-edomuseum", why: "Xiwen's list. Reopened in 2026; about 15 min away, needs 1.5–2h" }],
    "d19 14:30": [{ place: "t-tnm", why: "Xiwen's list: Tokyo National Museum in Ueno (closed Mondays)" }, { place: "t-neel", why: "Nakameguro café + Meguro River walk" }],
    "d19 17:30": [{ place: "t-marunouchi", why: "Free illuminations 10 min from the hotel" }],
    "d19 19:30": [{ place: "t-shinjukutei", why: "Halal wagyu ramen in Shinjuku" }, { place: "t-panga-ueno", why: "Halal wagyu yakiniku in Ueno" }],
    "d20 08:00": [{ place: "t-akiba", why: "Akihabara browsing" }],
  };

  days.forEach((d) => (d.items || []).forEach((it) => {
    const key = `${d.id} ${it.time}`;
    if (COSTS[key]) { it.yen = COSTS[key][0]; it.cost = COSTS[key][1]; }
    if (ALTS[key]) it.alt = ALTS[key];
  }));

  // Bookings. how[]: kind = online | web | tel | email | wa (WhatsApp). The app builds the ready-to-send message from date/time/ask.
  const bookings = [
    { id: "b-flight", icon: "✈️", title: "Flights UA837 / UA838", status: "booked", payDate: "2026-12-09", fixed: true, when: "Dec 9 10:45 → Dec 10 15:05 · Dec 20 16:55 → 09:30", details: "Narita Terminal 1 (South Wing). Online check-in opens 24 h before." },
    { id: "b-yukari", icon: "🏨", title: "Yukari Kyoto · 5 nights", status: "booked", payDate: "2026-12-10", fixed: true, when: "Dec 10–15", details: "Front desk is about 16:00–22:00. Tell them before you fly: UA837 lands 15:05, you expect to arrive around 20:30, and ask what to do if you will be later than 22:00. Data-only service cannot place a normal call. Use this email, or the message button in the app you booked with (Booking.com, Agoda, and so on). Both work on data.", message: "Hello, this is Ahmet Şemi. We have a reservation at Yukari Kyoto from December 10 to 15. Our flight is United UA837, landing at Narita at 15:05 on December 10. We expect to reach the guesthouse around 20:30. What should we do if the flight is late and we arrive after 22:00? Thank you.", messageJP: "こんにちは。Ahmet Şemiです。12月10日から15日まで予約しています。12月10日15:05に成田へ到着予定（ユナイテッド航空 UA837）で、宿には20:30頃着く見込みです。遅れて22:00以降になる場合はどうすればよいですか。よろしくお願いいたします。", emailSubject: "Arrival December 10, Ahmet Semi", how: [{ kind: "email", label: "Email Yukari", email: "yukari.kyoto.atlas@gmail.com" }, { kind: "web", label: "Guesthouse website", url: "http://yukari-kyoto.jp/" }] },
    { id: "b-uheim", icon: "🏨", title: "U-Heim Osaka (apartment) · 2 nights", status: "booked", payDate: "2026-12-15", fixed: true, when: "Dec 15–17", details: "Ask for the self check-in instructions (check-in 15:00–23:59, check-out 10:00)." },
    { id: "b-tosei", icon: "🏨", title: "Tosei Hotel Cocone Kanda · 3 nights", status: "booked", payDate: "2026-12-17", fixed: true, when: "Dec 17–20", details: "Bags can be dropped on arrival (Dec 17 ~11:00) and stored after check-out on Dec 20." },
    { id: "b-shinkansen17", icon: "🚄", title: "Nozomi 242 Shin-Osaka → Tokyo", status: "booked", payDate: "2026-12-17", fixed: true, when: "Dec 17 · 8:06 → 10:33 · Car 14, 4D/4E", details: "Booked on SmartEX. Seat E is on the Mt Fuji side.", how: [{ kind: "web", label: "Open SmartEX", url: "https://smart-ex.jp/en/" }] },

    {
      id: "b-sudaku", icon: "🥩", title: "Sudaku Kyoto: halal A5 yakiniku lunch", place: "k-sudaku", status: "todo",
      date: "2026-12-11", time: "13:30", when: "Fri Dec 11 · 13:15–13:30 (after Jumu'ah)", deadline: "Book now",
      details: "Kyoto Halal Council certified. Sets from ~¥5,500 pp. Phone lines are often closed, so book online.",
      steps: ["Open the English Tabelog page and tap “Reserve”.", "Pick Fri Dec 11, 13:30, 2 people (seat only is fine).", "In the notes write: “Muslim guests, halal menu please”.", "You'll get a confirmation email."],
      how: [{ kind: "online", label: "Book on Tabelog (English)", url: "https://tabelog.com/en/kyoto/A2601/A260202/26043771/" }, { kind: "web", label: "Menu (official site)", url: "https://fasma.jp/rc8269/menu" }, { kind: "tel", label: "Call", tel: "+817014895774" }],
      ask: "We are Muslim, so we would like the halal menu.", askJP: "イスラム教徒なので、ハラールメニューでお願いします。",
    },
    {
      id: "b-tankuma", icon: "🍱", title: "Honke Tankuma: halal kaiseki dinner", place: "k-tankuma", status: "todo",
      date: "2026-12-12", time: "18:00", when: "Sat Dec 12 · 18:00", deadline: "By Dec 10 (needs 2 days' notice)",
      details: "Michelin-listed ryotei. Halal courses certified by the Kyoto Halal Council: ¥33,000 pp + 15% service (≈ ¥76,000 for two). Prepaid online.",
      steps: ["Open TableCheck, choose Sat Dec 12, 18:00, 2 guests.", "Select a HALAL menu, either “Halal OMAKASE Kaiseki ¥33,000” (10 dishes, needs 2 days' notice) or “Halal Wagyu & Halal chicken ¥33,000”.", "Pay in advance by card (3D Secure). The 15% service charge is paid at the restaurant.", "Backup: My Concierge Japan (English, +10% fee) or email reservation@tankuma.jp."],
      how: [{ kind: "online", label: "Book on TableCheck", url: "https://www.tablecheck.com/en/shops/tankuma/reserve" }, { kind: "web", label: "My Concierge Japan", url: "https://mycon-jp.net/reservation/honke-tankuma/en" }, { kind: "email", label: "Email", email: "reservation@tankuma.jp" }],
      ask: "We would like the Halal OMAKASE Kaiseki course for 2.", askJP: "ハラールのおまかせ懐石コースを2名分お願いします。",
    },
    {
      id: "b-omakase", icon: "🍣", title: "Kyoto Omakase Sushi & Wagyu (Gion)", place: "k-omakase", status: "todo",
      date: "2026-12-13", time: "18:30", when: "Sun Dec 13 · 18:30", deadline: "Decide & book now (2 weeks recommended)",
      details: "Heads-up: entry course “SUMI” is ¥43,780 pp incl. tax (≈ ¥87,600 for two). It describes itself as Muslim-friendly / no pork, not halal-certified. Cancellation fee ¥2,500 pp within 48 h, ¥5,000 pp within 24 h. Cheaper certified alternative: Kobe Beef Gion Sudaku Teppan.",
      steps: ["Open the official site and use the reservation calendar (or TableCheck).", "Request Sun Dec 13, 18:30, 2 people. Mention you're Muslim (no pork, no alcohol in cooking).", "The form is only a request. Wait for the confirmation email from “Official omakase sumi”."],
      how: [{ kind: "online", label: "Reserve on official site", url: "https://gionshijo.wagyu-sushi.com/" }, { kind: "web", label: "TableCheck", url: "https://www.tablecheck.com/omakase-kyoto-shijo/reserve" }, { kind: "tel", label: "Call", tel: "+817035278163" }],
      ask: "We are Muslim: no pork and no alcohol (including mirin/sake) in our food, please.", askJP: "イスラム教徒です。豚肉とアルコール（みりん・酒を含む）を使わない料理でお願いします。",
    },
    {
      id: "b-halra", icon: "🍲", title: "HALRA: halal wagyu sukiyaki", place: "k-halra", status: "todo",
      date: "2026-12-14", time: "19:00", when: "Mon Dec 14 · 19:00", deadline: "Optional (walk-ins OK)",
      details: "All-halal kitchen, no alcohol (certification in progress). Sets ¥8,000–11,000 pp. Booking is optional but guarantees a table.",
      steps: ["Open TableCheck, pick Mon Dec 14, 19:00, 2 guests.", "Choose the A5 Wagyu set (150 g ¥8,000 / 200 g ¥9,000) or decide on the day."],
      how: [{ kind: "online", label: "Book on TableCheck", url: "https://www.tablecheck.com/en/wagyu-kyoto/reserve/message" }, { kind: "tel", label: "Call", tel: "+81756009892" }],
      ask: "", askJP: "",
    },
    {
      id: "b-yoshiya", icon: "🥩", title: "Yoshiya Oku no Niwa (Arashiyama) lunch", place: "k-yoshiya", status: "todo",
      date: "2026-12-15", time: "11:45", when: "Tue Dec 15 · 11:45", deadline: "By 17:00 on Dec 14 (walk-ins OK)",
      details: "Kyoto Halal Council certified, with prayer rooms. Halal sukiyaki ¥7,700 / yakiniku ¥6,500 pp. The card is held at booking and you pay at the register.",
      steps: ["Open TableCheck, choose Tue Dec 15, 11:45, 2 guests.", "Pick one dish per person, e.g. 2× “Halal Omi Hime Wagyu Sukiyaki ¥7,700”.", "Book before 17:00 on Dec 14. Walk-ins are also accepted."],
      how: [{ kind: "online", label: "Book on TableCheck", url: "https://www.tablecheck.com/en/shops/yosiya-okunoniwa/reserve" }, { kind: "web", label: "Halal menu", url: "https://yoshiya-kyoto.jp/en/okunoniwa" }, { kind: "tel", label: "Call", tel: "+81758710448" }],
      ask: "We would like the halal menu.", askJP: "ハラールメニューでお願いします。",
    },
    {
      id: "b-panga", icon: "🥩", title: "PANGA Osaka: halal A5 wagyu yakiniku", place: "o-panga", status: "todo",
      date: "2026-12-15", time: "19:00", when: "Tue Dec 15 · 19:00", deadline: "This week",
      details: "Dinner from 17:30. A5 course ~¥16,500 pp, platters ~¥10,000. Two branches 5 min apart: the main store (the one you saved, books via AutoReserve) and the Higashi-Shinsaibashi branch (TableCheck). Either is fine.",
      steps: ["Main store: tap “Book main store” (AutoReserve, English) → Dec 15, 19:00, 2 people.", "If full, book the branch on TableCheck instead (same halal A5 wagyu)."],
      how: [{ kind: "online", label: "Book main store", url: "https://autoreserve.com/restaurants/CVHH8WzA4nDFh1i6brgB" }, { kind: "online", label: "Branch on TableCheck", url: "https://www.tablecheck.com/en/shops/osaka-panga-branch/reserve" }, { kind: "tel", label: "Call main store", tel: "+81662118929" }],
      ask: "", askJP: "",
    },
    {
      id: "b-kobe", icon: "🥩", title: "Kobe Beef Steak SAKURA: halal Kobe beef lunch", place: "kb-sakura", status: "todo",
      date: "2026-12-16", time: "12:45", when: "Wed Dec 16 · 12:30–13:00", deadline: "This week",
      details: "No pork anywhere in the restaurant, halal-only grills and utensils. The price is set by the steak you choose (course included): halal Kuroge wagyu ¥9,000, Kobe beef from ¥10,000–50,000 per 100 g, + tax & 10% service. Last lunch entry 14:00.",
      steps: ["Open the English booking form.", "Pick Wed Dec 16, lunch 12:30 or 13:00, 2 people.", "In the notes write “Halal course for 2”.", "Choose your cut on the day."],
      how: [{ kind: "online", label: "Book online (English)", url: "https://booking.resty.jp/webrsv/vacant/s014018401/18808?isfixshop=true&language=en" }, { kind: "web", label: "Halal menu & prices", url: "https://www.saidining.com/sakura/halal_en.html" }, { kind: "tel", label: "Call", tel: "+81783358885" }],
      ask: "We would like the halal course for 2 people.", askJP: "ハラールコースを2名分お願いします。",
    },
    {
      id: "b-ninja", icon: "🥩", title: "Ninja Yakiniku (Asakusa): halal wagyu", place: "t-ninja", status: "todo",
      date: "2026-12-17", time: "19:00", when: "Thu Dec 17 · 19:00", deadline: "This week",
      details: "Halal-certified A5 Iga wagyu, Skytree views (ask for a window table). Closed Tuesdays. Cancellation: ¥2,000 pp within 48 h, ¥5,000 pp within 24 h.",
      steps: ["Easiest: send the message below by WhatsApp or email.", "Ask for a table with a Skytree view.", "Wait for their confirmation reply."],
      how: [{ kind: "wa", label: "WhatsApp", wa: "817040647769" }, { kind: "email", label: "Email", email: "info@ninjayakiniku.com" }, { kind: "web", label: "Tabelog", url: "https://tabelog.com/en/tokyo/A1311/A131102/13298794/" }, { kind: "tel", label: "Call", tel: "+81362847229" }],
      ask: "A table with a Skytree view would be wonderful if possible.", askJP: "可能であればスカイツリーが見える席をお願いします。",
    },
    {
      id: "b-gyumon", icon: "🥩", title: "Gyumon Shibuya: halal wagyu yakiniku", place: "t-gyumon", status: "todo",
      date: "2026-12-18", time: "18:30", when: "Fri Dec 18 · 18:30", deadline: "This week",
      details: "Halal A5 wagyu over charcoal (~¥7,000+ pp). Serves alcohol. Seat-only booking; 100% cancellation fee within 24 h.",
      steps: ["Open TableCheck, choose Fri Dec 18, 18:30, 2 guests.", "Order on the day."],
      how: [{ kind: "online", label: "Book on TableCheck", url: "https://www.tablecheck.com/en/gyumon-yakiniku-shibuya" }, { kind: "tel", label: "Call", tel: "+81354692911" }],
      ask: "", askJP: "",
    },
    {
      id: "b-shibuyasky", icon: "🌆", title: "Shibuya Sky ticket", place: "t-shibuyasky", status: "booked",
      date: "2026-12-18", time: "21:00", when: "Fri Dec 18 · 21:00 entry (night view)",
      details: "Booked for 21:00 (last admission 21:20). ¥3,400 pp online. Free cancellation until the day before. Go to the 14th floor of Shibuya Scramble Square and show your QR code.",
      steps: ["Attach your ticket QR code / confirmation below so it works offline.", "Record what you paid under Payments.", "On the day: Shibuya Scramble Square 14F → show the QR."],
      how: [{ kind: "online", label: "Official tickets", url: "https://www.shibuya-scramble-square.com/sky/ticket/" }],
      ask: "", askJP: "",
    },
    {
      id: "b-shoutaian", icon: "🥩", title: "SHOUTAIAN Kanda: halal A5 wagyu (farewell dinner)", place: "t-shoutaian", status: "todo",
      date: "2026-12-19", time: "19:30", when: "Sat Dec 19 · 19:30", deadline: "This week",
      details: "NAHA-certified, 4 min from your hotel. Courses ¥7,590–10,450 pp or seat-only, + 10% service.",
      steps: ["Open the English Gurunavi page → “Book Now”.", "Pick Sat Dec 19, 19:30, 2 people, seat only (order on the day) or a course."],
      how: [{ kind: "online", label: "Book on Gurunavi (English)", url: "https://gurunavi.com/en/gay5804/rst/" }, { kind: "web", label: "Hot Pepper (Japanese)", url: "https://www.hotpepper.jp/strJ001147355/" }, { kind: "tel", label: "Call", tel: "+81335271629" }],
      ask: "", askJP: "",
    },
    {
      id: "b-teamlab", icon: "🎨", title: "teamLab Planets Toyosu (optional)", place: "t-teamlab", status: "optional",
      date: "2026-12-19", time: "14:30", when: "Sat Dec 19 · ~14:30", details: "Timed tickets online, ~¥3,800–4,200 pp.",
      steps: ["Buy a timed ticket on the official site for Dec 19."],
      how: [{ kind: "online", label: "Official tickets", url: "https://www.teamlab.art/e/planets/" }],
    },
    { id: "b-nex", icon: "🚆", title: "N'EX round trip, then Nozomi to Kyoto", status: "todo", payDate: "2026-12-10", fixed: true, when: "Buy the N'EX at Narita B1. Buy the Nozomi on that train", details: "You can buy the N'EX entirely at the airport. Online purchase is optional. The round trip is ¥5,200 per person, covers Shinagawa tonight and Tokyo → Narita on Dec 20, and is not locked to a clock time. The Nozomi is a specific train, so buy that on SmartEX after you are on the N'EX and know when you will reach Shinagawa. About ¥13,970 per person.", steps: ["After customs: 7-Bank ATM, then JR office or passport-reader machine in Terminal 1, level B1. Passport in hand.", "Buy the N'EX TOKYO Round Trip Ticket to Shinagawa. Take the next comfortable train (16:19, 16:44, 17:16, 18:15).", "Once seated: open SmartEX and book Shinagawa → Kyoto, leaving at least 20 minutes after you arrive.", "If SmartEX fails, buy the same ticket at the JR office in Shinagawa. Then you can stop planning."], how: [{ kind: "web", label: "N'EX ticket explained", url: "https://www.jreast.co.jp/en/multi/pass/nex.html" }, { kind: "online", label: "Optional: buy N'EX online", url: "https://www.eki-net.com/en/jreast-train-reservation/Top/Index" }, { kind: "online", label: "Buy Nozomi on SmartEX", url: "https://smart-ex.jp/en/" }] },
    { id: "b-vjw", icon: "🛂", title: "Visit Japan Web (immigration + customs QR)", status: "todo", deadline: "Before Dec 9", details: "Register both passports and the flight; screenshot the QR codes.", how: [{ kind: "online", label: "Visit Japan Web", url: "https://www.vjw.digital.go.jp/" }] },
    { id: "b-esim", icon: "📶", title: "eSIM / pocket Wi-Fi", status: "todo", deadline: "Before Dec 9", details: "Install an eSIM (e.g. Ubigi, Airalo, Mobal) before flying; activate it on landing." },
  ];

  const infoSections = [
    {
      title: "Luggage (1 carry-on + 1 backpack each)",
      html: `<p>Travelling light makes everything easier: no baggage carousel at Narita, no luggage reservation on the Shinkansen (carry-ons fit the overhead racks), and no forwarding services.</p>
      <ul>
        <li><b>Dec 10:</b> straight from the plane to the N'EX. Carry-ons go in the luggage racks or overhead.</li>
        <li><b>Dec 15:</b> coin lockers at Kyoto Station (medium/large ~¥500–800, Suica works) while you see Arashiyama. Go before ~10:00, when lockers fill up.</li>
        <li><b>Dec 17 and 20:</b> the Tokyo hotel's 24-h front desk holds bags before check-in and after check-out.</li>
        <li><b>Shopping:</b> pack a foldable bag. If you buy too much, Yamato can ship a box from any convenience store to Narita (send ≥ 2 days before the flight) or home.</li>
      </ul>`,
    },
    {
      title: "Typical prices (for budgeting)",
      html: `<ul>
        <li><b>Taxi:</b> Kyoto/Osaka ~¥500–600 to start, then roughly ¥1,000 per extra 2–3 km. Most city hops are ¥1,200–2,500. Tokyo starts at ~¥500. There's a 20% late-night surcharge 22:00–05:00. Fares are per car, so for two people a taxi often costs about the same as two bus/subway tickets plus walking.</li>
        <li><b>Subway/bus:</b> ¥180–280 per ride (Kyoto bus flat ¥230).</li>
        <li><b>Meals (per person):</b> halal ramen ¥1,500–2,500 · halal wagyu yakiniku ¥6,000–15,000 · Kobe beef lunch ¥15,000–25,000 · kaiseki ¥25,000+ · konbini meal ¥600–1,000.</li>
        <li><b>Temples & sights:</b> usually ¥500–1,000 pp; many shrines are free.</li>
        <li>Costs shown on each stop are estimates <b>for both of you</b>, excluding hotels.</li>
      </ul>`,
    },
    {
      title: "Getting around",
      html: `<ul>
        <li><b>IC card:</b> Suica/PASMO/ICOCA in Apple/Google Wallet works on trains, subways, buses, konbini and lockers in all cities. Kyoto buses take IC cards but <i>not</i> credit cards (¥230 flat fare).</li>
        <li><b>N'EX TOKYO Round Trip Ticket</b> (¥5,200, foreign passport, 14 days): Narita → Shinagawa on Dec 10 and Tokyo → Narita on Dec 20.</li>
        <li><b>JR Pass:</b> not worth it for this route. Individual tickets and SmartEX are cheaper.</li>
        <li><b>Kyoto</b> asks visitors to prefer trains over buses. For 2 people, taxis (¥1,200–2,500) often beat crowded buses. The EX100/EX101 sightseeing bus (¥500) runs weekends only.</li>
        <li><b>Day trips:</b> Kyoto → Uji JR 17–20 min ¥240 · Kyoto → Nara Kintetsu Ltd Exp 35 min ¥1,280 · Osaka → Sannomiya JR 22 min ¥420.</li>
        <li><b>Taxi apps:</b> GO or Uber. Taxi doors open automatically.</li>
        <li><b>Kyoto accommodation tax</b> (since Mar 2026): ¥400–1,000 per person per night, often collected at check-in.</li>
      </ul>`,
    },
    {
      title: "Mosques & prayer rooms on your route",
      html: `<ul>
        <li><b>Narita T1:</b> Central Building 3F (before security) and 2F (after security).</li>
        <li><b>Kyoto:</b> Kyoto Mosque, Kōjinguchi (Tue–Sat 12:00–18:00, 3 Jumu'ah sessions). Kyoto Station has <i>no</i> official prayer room. Honolu Premier Kyoto Station South, Nara Halal Restaurant, GYUMON Nara, Yoshiya Arashiyama and Shinjuku-tei Gion have prayer spaces for diners.</li>
        <li><b>Osaka:</b> JR Osaka Station South Gate Bldg 1F (register at North Gate Bldg 3F info desk, 11:00–18:00). Hankyu Umeda dept store 8F. Osaka Masjid (Nishiyodogawa) holds Jumu'ah at 13:30.</li>
        <li><b>Kobe:</b> Kobe Muslim Mosque (visitors Sat–Thu 10–12, 13–18).</li>
        <li><b>Tokyo:</b> Tokyo Station (Marunouchi North 1F, JR EAST Travel Service Center, 10:00–17:00, ring the intercom). Tokyo Camii (Yoyogi-Uehara). Masjid As-Salaam (Okachimachi), nearest the hotel. Masjid Dar-Al-Arqam (Asakusa).</li>
      </ul>`,
    },
    {
      title: "Eating halal in Japan",
      html: `<ul>
        <li><b>Your rhythm:</b> you usually fast 14–16 h (no breakfast, coffee is fine), so the plan keeps mornings to coffee and puts the first meal around noon. Be flexible when a great spot opens earlier.</li>
        <li><b>Hidden non-halal ingredients:</b> pork/lard (豚, ポーク, ラード), gelatin (ゼラチン), mirin (みりん), sake/alcohol (酒, アルコール), and pork extract in ramen broth and gyōza.</li>
        <li><b>Usually safe:</b> fresh fruit, plain rice, onigiri with salmon (鮭), tuna-mayo (ツナ) or kombu (昆布) (check the label), yakiimo, mochi and wagashi with red bean, matcha drinks.</li>
        <li><b>Labels in this app:</b> green = certified or fully halal; light green = halal menu in a mixed restaurant (may serve alcohol); yellow = unverified, ask first.</li>
        <li><b>Apps:</b> Halal Gourmet Japan and HalalNavi. Use the 🎲 Decide button for nearby saved halal places.</li>
      </ul>`,
    },
    {
      title: "What's on during your dates",
      html: `<ul>
        <li><b>Kyoto:</b> autumn leaves are mostly over by mid-December. <i>Arashiyama Hanatōro is no longer held</i> (ended after 2021).</li>
        <li><b>Osaka:</b> Hikari Renaissance, Nakanoshima, Dec 11–25 (10 min from the apartment). Midōsuji illumination to Dec 31, 17:00–01:00.</li>
        <li><b>Kobe:</b> TOTTEI Christmas Market Dec 4–25. umie Christmas Market Dec 11–13 & 18–25. <i>Kobe Luminarie is not in December</i> (Jan 29–Feb 7, 2027).</li>
        <li><b>Tokyo:</b> Shibuya Blue Cave Dec 11–27 (17:00–22:00). Roppongi Keyakizaka to Dec 25. Marunouchi to Feb 14.</li>
      </ul>`,
    },
    {
      title: "Weather & what to wear (mid-December)",
      html: `<p>Kyoto/Osaka: about 3–11 °C (37–52 °F), cold mornings, mostly dry. Tokyo: about 4–12 °C (39–54 °F), sunny and crisp. <b>Sunset ~16:30–16:50</b>, so plan outdoor sights for the morning and use evenings for lights, shopping and food. Bring layers, a warm coat, comfy walking shoes (15–25k steps a day) and slip-ons for temples.</p>`,
    },
    {
      title: "Emergency & useful numbers",
      html: `<dl class="kv"><dt>Police</dt><dd>110</dd><dt>Ambulance/Fire</dt><dd>119</dd><dt>JNTO hotline (24h, English)</dt><dd>050-3816-2787</dd><dt>US Embassy Tokyo</dt><dd>03-3224-5000</dd><dt>US Consulate Osaka</dt><dd>06-6315-5900</dd><dt>Hotels</dt><dd>See your booking confirmations</dd></dl>`,
    },
  ];

  const checklist = [
    { id: "c1", group: "Before Dec 9", text: "Book the 'Book ahead' restaurants (Info → Bookings)" },
    { id: "c2", group: "Before Dec 9", text: "Book Tankuma halal kaiseki, Kyoto Omakase, SAKURA Kobe beef (the ASAP ones)" },
    { id: "c3", group: "Before Dec 9", text: "Visit Japan Web done for both, QR codes screenshotted" },
    { id: "c4", group: "Before Dec 9", text: "eSIM purchased and installed" },
    { id: "c5", group: "Before Dec 9", text: "Suica/PASMO added to phone wallets" },
    { id: "c6", group: "Before Dec 9", text: "Email Yukari Kyoto (data-only: no phone call) with UA837 and a 20:30 arrival" },
    { id: "c6b", group: "Before Dec 9", text: "At Narita B1, buy the N'EX round trip with your passport (no need to buy it online first)" },
    { id: "c7", group: "Before Dec 9", text: "Get U-Heim Osaka check-in instructions" },
    { id: "c9", group: "Before Dec 9", text: "Offline Google Maps + Google Translate Japanese downloaded" },
    { id: "c10", group: "Before Dec 9", text: "Notify bank of travel; bring a no-foreign-fee card + ¥30–50k cash" },
    { id: "p1", group: "Packing", text: "Passports + printed hotel addresses in Japanese" },
    { id: "p3", group: "Packing", text: "Warm layers, gloves, comfortable walking shoes, slip-ons for temples" },
    { id: "p5", group: "Packing", text: "Portable prayer mat + qibla app; travel-size compass as backup" },
    { id: "p7", group: "Packing", text: "Foldable extra bag for shopping/souvenirs" },
  ];

  const phrases = [
    { jp: "ハラールのメニューはありますか？", ro: "Harāru no menyū wa arimasu ka?", en: "Do you have a halal menu?" },
    { jp: "豚肉は入っていますか？", ro: "Butaniku wa haitte imasu ka?", en: "Does this contain pork?" },
    { jp: "お酒やみりんは使っていますか？", ro: "O-sake ya mirin wa tsukatte imasu ka?", en: "Do you use alcohol or mirin?" },
    { jp: "ゼラチンは入っていますか？", ro: "Zerachin wa haitte imasu ka?", en: "Does it contain gelatin?" },
    { jp: "予約しています。名前は___です。", ro: "Yoyaku shite imasu. Namae wa ___ desu.", en: "We have a reservation under ___." },
    { jp: "この住所までお願いします。", ro: "Kono jūsho made onegai shimasu.", en: "To this address, please (show the address to the taxi driver)." },
    { jp: "荷物を預かってもらえますか？", ro: "Nimotsu o azukatte moraemasu ka?", en: "Could you keep our luggage?" },
    { jp: "お祈りできる場所はありますか？", ro: "O-inori dekiru basho wa arimasu ka?", en: "Is there a place where we can pray?" },
    { jp: "お会計お願いします。", ro: "O-kaikei onegai shimasu.", en: "The bill, please." },
    { jp: "ありがとうございます！", ro: "Arigatō gozaimasu!", en: "Thank you very much!" },
  ];

  const halalCard = {
    jp: "私たちはイスラム教徒です。<br>豚肉・豚由来の成分（ラード、ゼラチン、エキス）、<br>アルコール（お酒・みりん）を食べられません。<br>これらを使っていない料理はありますか？",
    en: "We are Muslim. We cannot eat pork or pork-derived ingredients (lard, gelatin, extracts) or alcohol (sake, mirin). Do you have dishes without these?",
  };

  // Firebase Realtime Database URL for live sync between phones (set once; see Info → Sync).
  const syncDb = "https://japan-2026-362ac-default-rtdb.firebaseio.com";
  const syncSpace = "jp26ahmetxiwen7kq";

  const people = { me: "Ahmet Şemi", wife: "Xiwen" };

  const XIWEN = ["k-shimogamo", "k-fushimi", "k-kiyomizu", "k-nishiki", "k-honenin", "k-arashiyama", "k-kinkaku", "k-nijo", "k-daitokuji", "k-hokusai", "u-byodoin", "n-park", "n-todaiji", "n-kasuga", "o-dotonbori", "o-shinsekai", "t-sensoji", "t-yoyogi", "t-eastgarden", "t-teamlab", "t-akiba", "t-ginza", "t-crossing", "t-edomuseum", "t-tnm"];
  places.forEach((p) => { if (XIWEN.includes(p.id)) p.xiwen = true; });

  window.TRIP = { people, syncDb, syncSpace, version: "2026-12-08c", cities, places, days, bookings, infoSections, checklist, phrases, halalCard };
})();
