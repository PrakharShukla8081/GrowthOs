/**
 * Rebuilds prisma/data/foods.csv from the official USDA file. You only need this to
 * update or widen the catalogue: the finished CSV is already in the project.
 *
 *   node scripts/import-usda.mjs path/to/FoodData_Central_survey_food_json_2022-10-28.json
 *
 * Source: USDA FoodData Central, Survey Foods (FNDDS 2019-2020). Public domain (CC0).
 * Download: https://fdc.nal.usda.gov/download-datasets  ("Survey", JSON)
 * No number is typed by hand. Names, categories and search words below are ours.
 */
import { readFileSync, writeFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Give the path of the USDA survey food JSON file.");
  process.exit(1);
}
const foods = JSON.parse(readFileSync(file, "utf8")).SurveyFoods;
const byCode = new Map(foods.map((f) => [f.foodCode, f]));

// USDA food category -> ours. A category that isn't listed is left out.
const CATEGORY = {
  Rice: "Rice", "Rice mixed dishes": "Rice", "Fried rice and lo/chow mein": "International",
  "Beans, peas, legumes": "Dal and beans", "Bean, pea, legume dishes": "Dal and beans", "Processed soy products": "Dal and beans",
  Cheese: "Cheese", "Cottage/ricotta cheese": "Cheese", "Yeast breads": "Bread", "Rolls and buns": "Bread", "Bagels and English muffins": "Bread", Tortillas: "Bread",
  "Milk, whole": "Milk", "Milk, reduced fat": "Milk", "Milk, lowfat": "Milk", "Milk, nonfat": "Milk", "Milk substitutes": "Milk",
  "Yogurt, regular": "Curd", "Yogurt, Greek": "Curd", "Eggs and omelets": "Eggs",
  "Chicken, whole pieces": "Chicken", "Poultry mixed dishes": "Chicken", "Chicken patties, nuggets and tenders": "Chicken",
  Fish: "Fish", Shellfish: "Fish", "Seafood mixed dishes": "Fish", "Lamb, goat, game": "Meat", "Beef, excludes ground": "Meat", Pork: "Meat", "Meat mixed dishes": "Meat",
  Apples: "Fruits", Bananas: "Fruits", Grapes: "Fruits", "Citrus fruits": "Fruits", Melons: "Fruits", "Mango and papaya": "Fruits", Pears: "Fruits", Pineapple: "Fruits", Strawberries: "Fruits",
  "Blueberries and other berries": "Fruits", "Peaches and nectarines": "Fruits", "Other fruits and fruit salads": "Fruits", "Dried fruits": "Fruits",
  "Nuts and seeds": "Nuts", "Other vegetables and combinations": "Sabzi and vegetables", "Other dark green vegetables": "Sabzi and vegetables", "Other starchy vegetables": "Sabzi and vegetables",
  "Other red and orange vegetables": "Sabzi and vegetables", "Vegetable dishes": "Sabzi and vegetables", "White potatoes, baked or boiled": "Sabzi and vegetables", "Mashed potatoes and white potato mixtures": "Sabzi and vegetables",
  Carrots: "Sabzi and vegetables", Broccoli: "Sabzi and vegetables", Spinach: "Sabzi and vegetables", Cabbage: "Sabzi and vegetables", Onions: "Sabzi and vegetables", Tomatoes: "Sabzi and vegetables", Corn: "Sabzi and vegetables", "String beans": "Sabzi and vegetables",
  "Lettuce and lettuce salads": "Sabzi and vegetables", "Fried vegetables": "Snacks",
  "Potato chips": "Packaged foods", "Cookies and brownies": "Packaged foods", "Crackers, excludes saltines": "Packaged foods", "Saltine crackers": "Packaged foods", "Cereal bars": "Packaged foods", "Nutrition bars": "Packaged foods",
  "Candy containing chocolate": "Packaged foods", "Candy not containing chocolate": "Packaged foods", "Ready-to-eat cereal, higher sugar (>21.2g/100g)": "Packaged foods", "Ready-to-eat cereal, lower sugar (=<21.2g/100g)": "Packaged foods", "Protein and nutritional powders": "Packaged foods",
  Popcorn: "Snacks", "Pretzels/snack mix": "Snacks", "Tortilla, corn, other chips": "Snacks", "French fries and other fried white potatoes": "Snacks", "Turnovers and other grain-based items": "Snacks",
  Oatmeal: "Breakfast and tiffin", "Grits and other cooked cereals": "Breakfast and tiffin", "Pancakes, waffles, French toast": "Breakfast and tiffin",
  "Vegetable sandwiches/burgers": "Sandwiches", "Cheese sandwiches": "Sandwiches", "Peanut butter and jelly sandwiches": "Sandwiches", "Chicken fillet sandwiches": "Sandwiches", "Egg/breakfast sandwiches": "Sandwiches", "Seafood sandwiches": "Sandwiches", Burgers: "Sandwiches",
  Pizza: "International", "Pasta mixed dishes, excludes macaroni and cheese": "International", "Macaroni and cheese": "International", "Pasta, noodles, cooked grains": "International", "Egg rolls, dumplings, sushi": "International",
  "Burritos and tacos": "International", "Other Mexican mixed dishes": "International", Nachos: "International", "Stir-fry and soy-based sauce mixtures": "International", Soups: "International",
  "Cakes and pies": "Sweets", "Doughnuts, sweet rolls, pastries": "Sweets", "Ice cream and frozen dairy desserts": "Sweets", Pudding: "Sweets", "Biscuits, muffins, quick breads": "Sweets", "Sugars and honey": "Sweets", "Jams, syrups, toppings": "Sweets",
  "Butter and animal fats": "Oils, ghee and sauces", "Salad dressings and vegetable oils": "Oils, ghee and sauces", "Cream and cream substitutes": "Oils, ghee and sauces", Mayonnaise: "Oils, ghee and sauces", "Tomato-based condiments": "Oils, ghee and sauces",
  "Mustard and other condiments": "Oils, ghee and sauces", "Soy-based condiments": "Oils, ghee and sauces", "Olives, pickles, pickled vegetables": "Oils, ghee and sauces",
  Coffee: "Drinks", Tea: "Drinks", "Soft drinks": "Drinks", "Diet soft drinks": "Drinks", "Citrus juice": "Drinks", "Apple juice": "Drinks", "Other fruit juice": "Drinks", "Fruit drinks": "Drinks", "Vegetable juice": "Drinks",
  "Smoothies and grain drinks": "Drinks", "Milk shakes and other dairy drinks": "Drinks", "Flavored milk, whole": "Drinks", "Tap water": "Drinks", "Sport and energy drinks": "Drinks",
};

// Near-duplicates and entries that only make sense for a survey.
const SKIP = /NS as to|as ingredient|reduced sodium|lightly salted|low sodium|made with margarine|with margarine|margarine|animal fat|meat drippings|Puerto Rican|Mexican style|Cuban|Hawaiian|from school|school lunch|fast food|from restaurant|from frozen|frozen, cooked|, frozen|frozen meal|canned, cooked|from canned|ready-to-heat|pre-cooked|from pre|stewed, skin eaten|NS to|decaffeinated|light or|diet frozen|Baby|Toddler|gluten free|Gluten free|low calorie|sugar substitute|low calorie sweetener|fat free|lard|shortening|\(Zone|\(South Beach|\(Slim|\(Special K|\(Kellogg|\(General Mills|\(Quaker|\(Post|\(Malt|\(Nature|Weight Watchers|coated|drumstick|wing|giblets|with cream sauce|with cheese sauce|tomatoes and\/or|dark green vegetables, NS|ground, .*with|venison|veal|squab|opossum|raccoon|beaver|moose|bear|caribou|ostrich/i;

/** Our names, cuisine and search words for foods that are common in India. */
const INDIAN = {
  51300175: ["Roti or chapati", "Roti and chapati", "phulka chappati fulka wheat"], 51300180: ["Puri", "Roti and chapati", "poori fried bread"], 51300185: ["Paratha, plain", "Paratha", "parantha"],
  51108100: ["Naan", "Roti and chapati", "nan tandoori"], 41305050: ["Dal, cooked", "Dal and beans", "daal tadka lentil arhar toor moong masoor"], 41311020: ["Sambar", "Dal and beans", "sambhar"], 41311030: ["Lentil curry", "Dal and beans", "dal curry"], 41311040: ["Lentil curry with rice", "Dal and beans", "dal chawal rice"],
  55702000: ["Idli", "Breakfast and tiffin", "idly steamed rice cake"], 55702100: ["Dosa, plain", "Breakfast and tiffin", "sada dosai"], 58174100: ["Masala dosa (with filling)", "Breakfast and tiffin", "dosai potato aloo"], 58174000: ["Upma", "Breakfast and tiffin", "uppittu rava sooji"], 58175000: ["Vada", "Snacks", "medu vadai wada"],
  58124500: ["Samosa", "Snacks", "singara aloo"], 75440400: ["Pakora", "Snacks", "bhajiya pakoda bhaji fritter"], 72125310: ["Palak paneer", "Paneer", "spinach saag"], 14110050: ["Paneer", "Paneer", "cottage cheese chenna"],
  41106010: ["Rajma, boiled, with oil or fat", "Rajma", "kidney beans"], 41106020: ["Rajma, boiled, no fat", "Rajma", "kidney beans"], 41302010: ["Chole or chickpeas, boiled, with oil or fat", "Chole", "chana kabuli garbanzo"], 41302020: ["Chole or chickpeas, boiled, no fat", "Chole", "chana kabuli garbanzo"],
  41304990: ["Lentils (masoor), boiled, with oil or fat", "Dal and beans", "dal"], 41305000: ["Lentils (masoor), boiled, no fat", "Dal and beans", "dal"], 75440600: ["Vegetable curry", "Sabzi and vegetables", "sabji mix veg"], 75440610: ["Vegetable curry with rice", "Sabzi and vegetables", "sabji chawal"],
  27146150: ["Chicken curry", "Chicken", "murgh masala"], 27146155: ["Chicken curry with rice", "Chicken", "murgh chawal"], 27150320: ["Fish curry", "Fish", "machli macher jhol"], 27150325: ["Fish curry with rice", "Fish", "machli chawal"],
  27213010: ["Biryani with meat", "Rice", "mutton biriyani"], 27243100: ["Biryani with chicken", "Rice", "murgh biriyani"], 58160000: ["Biryani with vegetables", "Rice", "veg biriyani pulao"],
  13210450: ["Firni", "Sweets", "phirni kheer rice pudding"], 13252500: ["Barfi", "Sweets", "burfi mithai"], 81204000: ["Ghee", "Oils, ghee and sauces", "clarified butter desi"], 63409020: ["Chutney", "Oils, ghee and sauces", "chatni"],
  56205008: ["Rice, white, cooked", "Rice", "chawal bhaat plain steamed"], 56205018: ["Rice, brown, cooked", "Rice", "chawal"],
};
/** Everyday foods, listed first in search. The value is our clearer name, where one helps. */
const STAPLES = {
  51300175: "", 51300185: "", 56205008: "", 56205018: "", 41305050: "", 41311020: "", 55702000: "", 55702100: "", 58174100: "", 58174000: "", 58124500: "", 14110050: "", 72125310: "", 27146150: "", 27243100: "", 81204000: "",
  31103010: "Egg, boiled", 31105030: "Egg, fried in oil", 32130010: "Egg omelette or bhurji, made with oil", 11111000: "Milk, whole (full cream)", 11112110: "Milk, reduced fat (2%, close to toned)", 11411100: "Curd (yogurt), whole milk, plain",
  63107010: "", 63101000: "", 61119010: "", 63129010: "", 63133010: "", 63123000: "", 63125010: "", 51101000: "", 71102980: "", 24122131: "Chicken breast, roasted, no skin", 42100100: "", 42104000: "", 42111000: "", 92101000: "", 92306800: "", 91101010: "Sugar, white", 91302010: "",
  81100500: "Butter", 56202960: "Oatmeal, cooked", 14640000: "Cheese sandwich", 58200210: "", 56112000: "Noodles, plain, cooked", 53201000: "Cookie or biscuit", 57134000: "Corn flakes, plain", 92410310: "", 56130000: "", 13110000: "Ice cream", 26121140: "",
};
/** Hindi and everyday words, added when the English name matches. */
const WORDS = [
  [/^milk\b/i, "doodh"], [/yogurt/i, "dahi curd"], [/^egg/i, "anda"], [/potato/i, "aloo"], [/cauliflower/i, "gobi phool"], [/cabbage/i, "patta gobi"], [/okra/i, "bhindi"], [/eggplant/i, "baingan brinjal"], [/spinach/i, "palak"], [/peas/i, "matar"], [/onion/i, "pyaz"],
  [/tomato/i, "tamatar"], [/carrot/i, "gajar"], [/cucumber/i, "kheera"], [/banana/i, "kela"], [/^apple/i, "seb"], [/mango/i, "aam"], [/orange/i, "santra"], [/grape/i, "angoor"], [/papaya/i, "papita"], [/watermelon/i, "tarbooz"], [/pomegranate/i, "anar"], [/guava/i, "amrud"],
  [/almond/i, "badam"], [/cashew/i, "kaju"], [/peanut/i, "moongfali"], [/walnut/i, "akhrot"], [/raisin/i, "kishmish"], [/^date/i, "khajoor"], [/pistachio/i, "pista"], [/fish/i, "machli"], [/chicken/i, "murgh"], [/goat|lamb/i, "mutton gosht"], [/shrimp/i, "prawn jhinga"], [/cookie/i, "biscuit"], [/tea,/i, "chai"], [/^sugar/i, "cheeni"], [/^butter,/i, "makhan"], [/oatmeal/i, "oats daliya"], [/noodle/i, "maggi"], [/french fries/i, "chips finger"], [/radish/i, "mooli"], [/pumpkin/i, "kaddu"], [/bread/i, "pav"],
];

const nutrient = (f, number) => f.foodNutrients.find((n) => n.nutrient.number === number)?.amount;
const macros = (f) => ({ kcal: nutrient(f, "208"), protein: nutrient(f, "203"), carbs: nutrient(f, "205"), fat: nutrient(f, "204") });
const round = (n) => Math.round(n * 100) / 100;

function portionsOf(f) {
  const all = [...(f.foodPortions ?? [])].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const list = all
    .filter((p) => p.gramWeight > 2 && !/not specified|guideline|fl oz|surface inch|linear inch|cubic inch|cylindrical|\boz\b|\blb\b|dry, yield|crumb|slivered|, NFS/i.test(p.portionDescription))
    .map((p) => [p.portionDescription.replace(/ NFS/g, "").replaceAll("chappatti", "chapati"), round(p.gramWeight)]);
  const typical = all.find((p) => /not specified/i.test(p.portionDescription));
  if (typical && list.length < 2 && !list.some(([, g]) => g === typical.gramWeight)) list.push(["Typical amount", round(typical.gramWeight)]);
  const size = ([l]) => (/small|mini/i.test(l) ? 0 : /medium|regular/i.test(l) ? 1 : /large|jumbo/i.test(l) ? 2 : 3);
  return list.sort((a, b) => size(a) - size(b)).slice(0, 6);
}
const perMl = (f) => {
  const oz = f.foodPortions?.find((p) => p.portionDescription === "1 fl oz")?.gramWeight;
  return oz ? round(oz / 29.5735) : "";
};
const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v ?? ""));
const portionText = (list) => list.map(([l, g]) => `${l.replaceAll("|", "/").replaceAll("=", " ")}=${g}`).join("|");

const rows = [];
const seen = new Set();
for (const f of foods) {
  const own = INDIAN[f.foodCode];
  const category = own?.[1] ?? CATEGORY[f.wweiaFoodCategory.wweiaFoodCategoryDescription];
  const staple = STAPLES[f.foodCode];
  if (!category || (!own && staple === undefined && SKIP.test(f.description))) continue;
  if (!own && f.description.length > 70) continue;
  const m = macros(f);
  if (Object.values(m).some((v) => v === undefined)) continue;
  const name = own?.[0] ?? (staple || f.description.replace(/, NFS$/, "").replace(/ NFS/g, "").replace(/^Yogurt/, "Curd (yogurt)"));
  if (seen.has(name.toLowerCase())) continue;
  seen.add(name.toLowerCase());
  const words = [own?.[2], ...WORDS.filter(([re]) => re.test(f.description)).map(([, w]) => w)].filter(Boolean).join(" ");
  rows.push([f.foodCode, name, `USDA FNDDS 2019-2020: ${f.description}`, category, own ? "Indian" : "", words, round(m.kcal), round(m.protein), round(m.carbs), round(m.fat), perMl(f), portionText(portionsOf(f)), "no", staple === undefined ? (own ? 1 : 0) : 2]);
}

const { recipes } = JSON.parse(readFileSync(new URL("../prisma/data/recipes.json", import.meta.url), "utf8"));
for (const r of recipes) {
  const total = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const parts = r.ingredients.map(([code, grams]) => {
    const f = byCode.get(code);
    if (!f) throw new Error(`${r.key}: no USDA food with code ${code}`);
    const m = macros(f);
    for (const k of Object.keys(total)) total[k] += (m[k] * grams) / 100;
    return `${grams} g ${f.description}`;
  });
  const per100 = (n) => round((n / r.cookedGrams) * 100);
  const source = `Calculated from USDA ingredients: ${parts.join("; ")}. Finished weight ${r.cookedGrams} g.${r.note ? ` ${r.note}` : ""}`;
  rows.push([`recipe:${r.key}`, r.name, source, r.category, "Indian", r.keywords, per100(total.kcal), per100(total.protein), per100(total.carbs), per100(total.fat), r.gramsPerMl ?? "", portionText(r.portions), "yes", 1]);
}

rows.sort((a, b) => a[3].localeCompare(b[3]) || a[1].localeCompare(b[1]));
const header = "ref,name,source,category,cuisine,keywords,kcal,protein_g,carbs_g,fat_g,grams_per_ml,portions,is_estimate,rank";
writeFileSync(new URL("../prisma/data/foods.csv", import.meta.url), [header, ...rows.map((r) => r.map(cell).join(","))].join("\n") + "\n");
const counts = Object.entries(Object.groupBy(rows, (r) => r[3])).map(([k, v]) => `${k} ${v.length}`);
console.info(`Wrote ${rows.length} foods. ${counts.join(", ")}`);
