// Speisekarte as published on don-giovanni-leipzig.de/speisekarte (Dec 2026). [name, German, English, price, tag]
const MENU=[
 {id:'antipasti',name:'Antipasti',groups:[{items:[
  ['Carpaccio Tartufato','Carpaccio vom rohen Rinderfilet, marinierte Steinpilze, schwarzer Albatrüffel, geröstetes Knoblauchbrot','Raw beef fillet carpaccio, marinated porcini, black Alba truffle, toasted garlic bread','16,90'],
  ['Bruschetta Tradizionale','Geröstetes Brot, Tomaten, Oregano, Knoblauch, Olivenöl, Basilikum','Toasted bread, tomatoes, oregano, garlic, olive oil, basil','6,90','v'],
  ['Bruschetta Caperino','Geröstetes Brot, Ricotta-Ziegenkäsecreme, sonnengetrocknete confierte Tomaten, Olivenöl Extra Vergine, Basilikum','Toasted bread, ricotta and goat cheese cream, confit sun-dried tomatoes, extra virgin olive oil, basil','7,90','v'],
  ['Scampi in Padella','½ Dutzend Garnelen in Knoblauch geschwenkt, Crème fraîche, geröstetes Ciabatta','Half a dozen prawns tossed in garlic, crème fraîche, toasted ciabatta','12,90'],
  ['Insalata Caprese','Mozzarella 125 g, Strauchtomaten, Olivenöl Extra Vergine, Basilikum','Mozzarella (125 g), vine tomatoes, extra virgin olive oil, basil','8,90','v'],
  ['Prosciutto e Melone','Duett von der Honigmelone, Parmaschinken, Oliven','Honeydew melon, Parma ham, olives','8,90'],
  ['Antipasti per Due','Zum Teilen für zwei: Parmaschinken, Honigmelone, Mozzarella, Tomaten, Artischocken, Auberginen, Zucchini, Schafskäse, Oliven, getrocknete Tomaten, Pizzabrot Rosmarin','A sharing board for two: Parma ham, honeydew melon, mozzarella, tomatoes, artichokes, aubergine, courgette, feta, olives, sun-dried tomatoes, rosemary pizza bread','25,00'],
  ['La Belle Cerignola','Zweierlei exklusive Oliven aus Cerignola in Apulien','Two exclusive olive varieties from Cerignola in Apulia','7,90','v'],
  ['Pizzabrot','Nr. 1 Knoblauch, Tomate · Nr. 2 Bianco, Olivenöl, Rosmarin · Nr. 3 Peperoni, Tomate, scharf','No. 1 garlic, tomato · No. 2 bianco, olive oil, rosemary · No. 3 hot pepper, tomato','6,90','v'],
  ['Zuppa di Pomodoro','San-Marzano-Tomatensuppe, Knoblauch, Olivenöl, Croutons, Basilikum, Parmesan','San Marzano tomato soup, garlic, olive oil, croutons, basil, parmesan','6,90','m'],
  ['Pane Extra','Extra Steinofenbrot','Extra stone-oven bread','3,00','v']]}]},
 {id:'insalate',name:'Insalate',groups:[{items:[
  ['Insalata Caesar','Römersalat, Eisbergsalat, Caesar-Dressing, Parmesan, Croutons, Gurke. Mit gegrillter Hähnchenbrust oder 6 Garnelen +6 €','Romaine and iceberg, Caesar dressing, parmesan, croutons, cucumber. With grilled chicken breast or six prawns +€6','11,90'],
  ['Insalata Contadina','Knackige Salatvariation, Schafskäse, rote Zwiebeln, Paprika, Gurke, Tomaten, Oliven','Crisp mixed leaves, feta, red onion, peppers, cucumber, tomatoes, olives','10,90','v']]}]},
 {id:'pizza',name:'Pizza',note:['Original römisch · Steinofen · 48 h Teigruhe · dünn und knusprig','Original Roman · stone oven · 48 h dough rest · thin and crisp'],groups:[
  {h:['Vegetarisch','Vegetarian'],items:[
   ['Margherita','San Marzano, Fior di Latte, Basilikum','San Marzano, fior di latte, basil','12,50'],
   ['Funghi','Champignons','Mushrooms','13,90'],
   ['Spinaci','Blattspinat, Knoblauch','Leaf spinach, garlic','14,90'],
   ['Broccoli &amp; Gorgonzola','Brokkoli, Gorgonzola','Broccoli, gorgonzola','15,90'],
   ['Crudaiola','Cherrytomaten, Parmesan, Rucola','Cherry tomatoes, parmesan, rocket','16,90'],
   ['Vegetaria','Artischockenherzen, Champignons, Brokkoli, Paprika, rote Zwiebeln, Oliven','Artichoke hearts, mushrooms, broccoli, peppers, red onion, olives','16,90']]},
  {h:['Klassiker','Classics'],items:[
   ['Salami','Mailänder Salami','Milano salami','13,90'],
   ['Siciliana','Prosciutto Cotto, Champignons','Prosciutto cotto, mushrooms','14,90'],
   ['Don Giovanni','Prosciutto Cotto, Champignons, rote Paprika, Sardellen','Prosciutto cotto, mushrooms, red peppers, anchovies','15,90','h'],
   ['Capricciosa','Prosciutto Cotto, Champignons, Artischockenherzen, Oliven','Prosciutto cotto, mushrooms, artichoke hearts, olives','15,90'],
   ['4 Stagioni','Prosciutto Cotto, Champignons, rote Paprika, schwarze Oliven','Prosciutto cotto, mushrooms, red peppers, black olives','15,90'],
   ['Inferno','Spianata Piccante, scharfe Salami, scharfe Peperoni, Knoblauch','Spianata piccante, hot salami, hot peppers, garlic','16,90','s'],
   ['Parma','Parmaschinken, Rucola, Pepe Nero','Parma ham, rocket, black pepper','17,90']]},
  {h:['Pizza Bianca · ohne Tomaten','Pizza bianca · no tomato'],items:[
   ['Burratina','Fior di Latte, halbgetrocknete Tomaten, Zucchini, Zucchini-Chips, Burratacreme, Basilikum','Fior di latte, semi-dried tomatoes, courgette, courgette chips, burrata cream, basil','18,90'],
   ['Affumicata','Fior di Latte, geräucherter Mozzarella, Hot Honey, Zucchini-Chips, kandierte Walnüsse','Fior di latte, smoked mozzarella, hot honey, courgette chips, candied walnuts','18,90'],
   ['Degli Amici','Fior di Latte, Hähnchenbrust in Spicy-Thymian-Honig-Marinade, Knoblauch, Champignons, BBQ, rote Zwiebeln','Fior di latte, chicken in a spicy thyme-honey marinade, garlic, mushrooms, BBQ, red onion','18,90']]},
  {h:['Frutti di Mare','Frutti di mare'],items:[
   ['Tonno','Thunfisch, rote Zwiebeln','Tuna, red onion','15,90'],
   ['Salmone e Burrata','Rosa Lachsfilet, Brokkoli, Burratacreme','Pink salmon fillet, broccoli, burrata cream','16,90'],
   ['Scampi e Spinaci','Garnelen, Blattspinat, Knoblauch','Prawns, leaf spinach, garlic','17,90']]},
  {h:['Calzone','Calzone'],items:[
   ['Calzone','Im Steinofen gebackene Teigtasche: Prosciutto mit Ei · Salami mit Champignons · Tonno mit Zwiebeln','Folded and baked in the stone oven: prosciutto with egg · salami with mushrooms · tuna with onion','14,90']]}],
  extras:['<b>Extras je 2 €:</b> Knoblauch, Peperoni, Kapern, Champignons, rote Zwiebeln, Salami, Schinken, Mozzarella, Oliven, Paprika, gekochtes Ei. <b>Je 4 €:</b> Artischocken, Gorgonzola, Parmesan, Rucola, Parmaschinken, Sardellen, Thunfisch, scharfe Salami, Blattspinat, Cherrytomaten. <b>Glutenfreie Pizza</b> +5 € · <b>veganer Käse</b> +2 €.','<b>Extras €2 each:</b> garlic, hot peppers, capers, mushrooms, red onion, salami, ham, mozzarella, olives, bell pepper, boiled egg. <b>€4 each:</b> artichokes, gorgonzola, parmesan, rocket, Parma ham, anchovies, tuna, hot salami, spinach, cherry tomatoes. <b>Gluten-free base</b> +€5 · <b>vegan cheese</b> +€2.']},
 {id:'pasta',name:'Pasta',groups:[
  {items:[
   ['Spaghetti Carbonara Don Gio Style','Spaghetti, Prosciutto Cotto, Zwiebeln, Sahne, Pancetta-Crumble, Parmesanflocken','Spaghetti, prosciutto cotto, onion, cream, pancetta crumble, parmesan shavings','14,90','h'],
   ['Gnocchi Gorgonzola e Spinaci','Kartoffel-Gnocchi, Gorgonzolakäserahm, Blattspinat, Parmigiano','Potato gnocchi, gorgonzola cream, leaf spinach, parmigiano','14,90'],
   ['Spaghetti Bolognese','Spaghetti, 100 % Rinderhack-Bolognese, San-Marzano-Tomatensugo, Parmigiano','Spaghetti, 100% beef bolognese, San Marzano tomato sugo, parmigiano','15,90'],
   ['Rigatoni alla Puttanesca','Rigatoni, Knoblauch, Sardellen, Peperoni, Oliven, Kapern, San-Marzano-Tomaten','Rigatoni, garlic, anchovies, chilli, olives, capers, San Marzano tomatoes','15,90'],
   ['Tagliatelle Tartufato','Bandnudeln, Steinpilze, Crème fraîche, schwarzer Albatrüffel, Parmigiano','Ribbon pasta, porcini, crème fraîche, black Alba truffle, parmigiano','19,90','m']]},
  {h:['Al Forno · aus dem Ofen','Al forno · from the oven'],items:[
   ['Rigatoni al Forno','Rigatoni, Schinken, Zwiebeln, Tomatensugo, Sahne, mit Mozzarella überbacken','Rigatoni, ham, onion, tomato sugo, cream, baked with mozzarella','15,90'],
   ['Gnocchi alla Sorrentina','Kartoffel-Gnocchi, Basilikum, Tomatensugo, mit Mozzarella überbacken','Potato gnocchi, basil, tomato sugo, baked with mozzarella','15,90'],
   ['Tortelloni al Forno','Teigtaschen mit Ricotta und Spinat, Tomatensugo, Gorgonzola, Mozzarella','Ricotta and spinach tortelloni, tomato sugo, gorgonzola, mozzarella','15,90'],
   ['Lasagne al Forno','Hausgemacht, 100 % Rinderhack-Bolognese, Tomatensugo, mit Mozzarella überbacken','Homemade, 100% beef bolognese, tomato sugo, baked with mozzarella','15,90']]}],
  extras:['<b>Parmigiano</b> +3 € · <b>glutenfreie Pasta</b> +5 €','<b>Parmigiano</b> +€3 · <b>gluten-free pasta</b> +€5']},
 {id:'carne',name:'Carne &amp; Pesce',groups:[
  {h:['Carne · Fleisch','Carne · meat'],items:[
   ['Pollo al Gorgonzola','Hähnchensteak vom Grill, Kartoffel-Gnocchi, Blattspinat, Gorgonzolakäserahm','Grilled chicken steak, potato gnocchi, leaf spinach, gorgonzola cream','17,90'],
   ['Pollo Cattivo','Hähnchen sous-vide, leicht pikant mariniert, Grillgemüse, Pommes Julienne, Spicy Mayo','Sous-vide chicken, lightly spicy marinade, grilled vegetables, julienne fries, spicy mayo','18,90'],
   ['Piccata alla Milanese','Hähnchensteak im Parmesan-Ei-Mantel, Spaghetti Napoli, Parmigiano','Chicken steak in a parmesan-egg crust, spaghetti napoli, parmigiano','18,90'],
   ['Bistecca di Manzo','Uruguayisches Rumpsteak vom Grill (ca. 200 g), Bandnudeln, Steinpilze, Crème fraîche, schwarzer Albatrüffel, Parmigiano','Grilled Uruguayan rump steak (approx. 200 g), ribbon pasta, porcini, crème fraîche, black Alba truffle, parmigiano','32,90']]},
  {h:['Pesce · Fisch','Pesce · fish'],items:[
   ['Tagliatelle al Salmone','Bandnudeln, rosa Lachsfilet, Brokkoli, Crème fraîche, rosa Pfefferbeeren','Ribbon pasta, pink salmon fillet, broccoli, crème fraîche, pink peppercorns','19,90'],
   ['Scampi con Aglio','Bandnudeln, 1 Dutzend Garnelen, Olivenöl, Knoblauch, Kirschtomaten, Vino Bianco','Ribbon pasta, a dozen prawns, olive oil, garlic, cherry tomatoes, white wine','19,90'],
   ['Scampi e Burrata','Nudelspezialität, 1 Dutzend Garnelen, Knoblauch, Pistazien, Burratacreme','Pasta speciality, a dozen prawns, garlic, pistachios, burrata cream','22,90'],
   ['Salmone al Forno','Nach dem Rezept von Michele Natale: rosa Lachsfilet, Grillgemüse, Crème fraîche, in der Folie im Ofen gebacken','Michele Natale’s recipe: pink salmon fillet, grilled vegetables, crème fraîche, baked in foil','22,90']]}]},
 {id:'dolci',name:'Dolci',groups:[{items:[
   ['Tiramisu','Nach dem Rezept von Nonna Lucia: Biskuit, Mascarponecreme, Espresso, Amaretto, Früchte','Nonna Lucia’s recipe: sponge, mascarpone cream, espresso, amaretto, fruit','8,90','h'],
   ['Don Giovanni Cheesecake','Mascarpone-Cheesecake, Keks-Crumble, Erdbeerspiegel','Mascarpone cheesecake, biscuit crumble, strawberry coulis','8,90'],
   ['Crema Catalana','Gebrannte Vanillecreme mit Zitrone','Burnt vanilla cream with lemon','8,90'],
   ['Panna Cotta','Vanillecreme mit Tonkabohne, Erdbeerspiegel, Minze','Vanilla cream with tonka bean, strawberry coulis, mint','6,90'],
   ['Sorbetto al Limone','Zitronensorbet, Prosecco, Minze · laktosefrei, glutenfrei','Lemon sorbet, prosecco, mint · lactose-free, gluten-free','6,90'],
   ['Affogato','Espresso auf Vanilleeis','Espresso over vanilla ice cream','5,90']]}]}
];
const TAG={v:['vegetarisch','vegetarian'],h:['Haus','house'],s:['scharf','spicy'],m:['Marilùs Empfehlung','Marilù’s pick']};
const PICS={antipasti:['2019/07/FraukeDirk_1601-2-1.jpg','Antipasti-Platte','Antipasti platter'],insalate:['2018/11/catering-1.jpg','Gegrilltes Gemüse und Salate','Grilled vegetables and salads'],pizza:['2019/07/Leipzig_212305843009216176474-1.jpg','Pizza aus dem Steinofen','Stone-oven pizza'],pasta:['2018/10/MG_5574-1.jpg','Spaghetti mit Tomatensugo','Spaghetti in tomato sugo'],carne:['2019/07/1808-DG-Food013-2-1.jpg','Fleischplatte','Meat platter'],dolci:['2019/06/DonGiovanni201906010008-1.jpg','Dessert','Dessert']};
const ROMAN=['I','II','III','IV','V','VI'];
const both=(de,en)=>`<span data-l="de">${de}</span><span data-l="en">${en}</span>`;
const carta=MENU.map((c,i)=>`<div class="cat" id="m-${c.id}" data-pic="${c.id}"><header><span class="num" aria-hidden="true">${ROMAN[i]}</span><h3>${c.name}</h3>${c.note?`<p class="note">${both(...c.note)}</p>`:''}</header>${
  c.groups.map(g=>`${g.h?`<h4 class="sub">${both(...g.h)}</h4>`:''}<ul class="dishes">${g.items.map(([n,de,en,p,t])=>`<li class="dish"><div class="row"><b class="dn">${n}${t?`<em>${both(...TAG[t])}</em>`:''}</b><span class="dots" aria-hidden="true"></span><span class="pr">${p}</span></div><p>${both(de,en)}</p></li>`).join('')}</ul>`).join('')
}${c.extras?`<p class="extras">${both(...c.extras)}</p>`:''}</div>`).join('');
const toc=MENU.map((c,i)=>`<a href="#m-${c.id}"><span aria-hidden="true">${ROMAN[i]}</span>${c.name}</a>`).join('');
const pics=MENU.map((c,i)=>`<img class="mpic${i?'':' on'}" data-for="m-${c.id}" loading="lazy" src="{{IMG:${PICS[c.id][0]}}}" alt="${PICS[c.id][1]}" data-alt-en="${PICS[c.id][2]}" data-sizes="(min-width: 1041px) 40vw, 1px">`).join('');
process.stdout.write(JSON.stringify({carta,toc,pics}));
