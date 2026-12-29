// Rebuilds lib/foods.js from the USDA National Nutrient Database, Standard Reference 28 (public domain).
// Usage: node scripts/build-foods.mjs <folder with FOOD_DES.txt, NUT_DATA.txt and WEIGHT.txt>
//
// Each row: names | USDA number | measures | variants
//   measures: cup, each, slice, can (drained grams per labeled gram). A number is grams; text picks a USDA household measure.
//             leaf and bunch are for greens, pack is a can or package with no size given. "cup" is found automatically when USDA lists one.
//   variants: text to look for in the ingredient line => a closer USDA number. First match wins.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LOW = 'no.salt|unsalted|low.sodium|less.sodium|reduced.sodium';
const COOKED = 'cooked|rotisserie|leftover|roasted';
const SPEC = `
butter | 1145 | | ^(?!.*unsalted).*\\bsalted=>1001
margarine | 4610
olive oil | 4053
vegetable oil/canola oil/oil/corn oil/sunflower oil/neutral oil | 4582
peanut oil | 4042
sesame oil | 4058
coconut oil | 4047
shortening | 4615
lard/bacon fat/bacon grease/bacon drippings | 4002
cooking spray/nonstick spray | 4679 | each=0.3
mayonnaise/mayo | 4025 | | light|reduced|low.fat=>4641
milk | 1077 | | skim|nonfat|fat.free=>1085; 1%|low.?fat=>1082; 2%|reduced.fat=>1079
buttermilk | 1088
evaporated milk | 1096 | pack=369 | skim|nonfat|fat.free=>1097
condensed milk/sweetened condensed milk | 1095 | pack=397
coconut milk | 12118
heavy cream/whipping cream/cream | 1053 | cup=1 cup, fluid
half and half | 1049
sour cream | 1056 | | light|reduced|low.?fat=>1178
cream cheese | 1017 | each=227; pack=227 | light|reduced|low.?fat|neufchatel=>43274
yogurt/whole milk yogurt | 1116 | | greek=>1256; nonfat|fat.free|skim=>1118
egg | 1123 | each=1 large
egg white | 1124 | each=1 large
egg yolk | 1125 | each=1 large
cheddar/cheddar cheese/cheese | 1009 | cup=1 cup, shredded; slice=1 slice (1 oz) | light|reduced|low.?fat=>1260
american cheese/velveeta | 1042 | slice=21
swiss cheese/swiss | 1040 | cup=1 cup, shredded; slice=1 slice (1 oz)
gruyere/gruyere cheese | 1023 | cup=1 cup, shredded; slice=1 slice (1 oz)
provolone/provolone cheese | 1035 | cup=113; slice=1 slice (1 oz)
mozzarella/mozzarella cheese/whole milk mozzarella | 1026 | cup=1 cup, shredded; slice=28 | part.skim|low.?fat=>1029
monterey jack/jack cheese/pepper jack | 1025 | cup=1 cup, shredded; slice=28
parmesan/parmesan cheese/romano/romano cheese | 1032
blue cheese/gorgonzola/roquefort | 1004
feta/feta cheese | 1019
ricotta/ricotta cheese/whole milk ricotta | 1036 | cup=1 cup | part.skim|low.?fat=>1037
cottage cheese | 1012 | cup=1 cup, small | low.?fat|2%|1%=>1015
flour/bread flour/cake flour/wheat flour/white flour | 20081 | | whole.wheat|whole.grain=>20080; self.rising=>20082
cornmeal | 20020 | | degermed=>20022
cornstarch/corn starch | 20027
rice | 20044 | | cooked=>20045; brown=>20040
quinoa | 20035
barley | 20005
oat/rolled oat/oatmeal | 8120
pasta/spaghetti/macaroni/penne/linguine/fettuccine/rigatoni/elbow macaroni/lasagna noodle | 20120 | cup=100
egg noodle/noodle | 20109
bread crumb/breadcrumb/cracker meal | 18079
panko/panko bread crumb/panko crumb/panko breadcrumb | 18079 | cup=60
bread/toast/sandwich bread | 18069 | cup=1 cup, cubes; slice=29; each=29 | whole.wheat|whole.grain=>18075; rye=>18060
baguette/french bread/italian bread/sourdough | 18029 | slice=28; cup=35
hamburger bun/bun/hot dog bun/sesame bun/burger bun | 18350 | each=1 roll | whole.wheat|whole.grain|multigrain=>28377
roll/dinner roll/hoagie roll/kaiser roll/sub roll | 18349 | each=1 roll
english muffin | 18258 | each=1 muffin
corn tortilla | 18363 | each=1 tortilla
tortilla/flour tortilla | 18364 | each=1 tortilla
saltine/saltine cracker | 18228 | each=3; cup=70
cracker/ritz cracker/butter cracker | 18229 | each=1 cracker, round; cup=1 cup crushed
graham cracker/graham cracker crumb | 18173 | each=14; cup=1 cup, crushed
pie crust/pie shell | 18948 | each=1 pie crust
baking soda | 18372
baking powder | 18369
yeast | 18375 | each=1 packet; pack=1 packet
sugar/granulated sugar/white sugar | 19335
brown sugar | 19334 | cup=1 cup packed
powdered sugar/confectioners sugar/icing sugar | 19336 | cup=1 cup unsifted
honey | 19296
molasses | 19304
maple syrup | 19353 | cup=1 cup
corn syrup | 19350 | cup=1 cup | dark=>19349
cocoa/cocoa powder/unsweetened cocoa powder | 19165
chocolate chip/semisweet chocolate/chocolate | 19080 | cup=1 cup chips
vanilla/vanilla extract | 2050
gelatin | 19177 | each=1 envelope; pack=1 envelope; cup=112
marshmallow | 19116 | each=1 regular
ice cream/vanilla ice cream | 19095 | cup=132 | light=>19088
jam/preserve/jelly | 19297 | cup=320
ground beef/hamburger/hamburger meat/ground chuck/ground round | 23572 | | 97%=>23477; 95%|96%=>23557; 93%|94%=>23472; 90%|92%=>23562; 85%=>23567; 70%|73%|75%=>13498
beef chuck/chuck roast/stew beef/stew meat/stewing beef/beef stew meat/beef | 23093
sirloin/top sirloin/sirloin steak/steak | 13931 | each=227
beef brisket/brisket | 13023
corned beef | 13346
ground pork | 10219
pork chop | 10062 | each=1 chop | bone.in=>10036
pork shoulder/pork butt/boston butt | 10070
pork tenderloin | 10060
pork loin | 10062
sparerib/pork rib/rib | 10088
bacon | 10123 | slice=1 slice raw; each=1 slice raw
turkey bacon | 7254 | slice=1 slice 12 oz; each=1 slice 12 oz
ham | 7029 | slice=1 slice; cup=140; each=
italian sausage/sausage/pork sausage | 7036 | each=1 link, 4
hot dog/frankfurter | 7022 | each=1 frank
chicken breast | 5062 | each=1 piece; cup=140 | ${COOKED}=>5064
chicken/chicken meat | 5011 | cup=140 | ${COOKED}=>5013
chicken thigh | 5091 | each=1 thigh
ground chicken | 5332
ground turkey | 5665
turkey breast/turkey | 5219 | cup=140
clam/clam strip | 15157 | cup=1 cup; each=1 medium
shrimp | 15149 | each=1 medium; cup=145 | cooked=>15271
lobster/lobster meat | 15147 | each=1 lobster; cup=145 | cooked=>15148
crab/crabmeat/crab meat/lump crab meat | 15139 | cup=135
cod | 15015 | each=1 fillet
haddock | 15033 | each=1 fillet
flounder/sole | 15028 | each=1 fillet
salmon | 15076 | each=170
catfish | 15010 | each=1 fillet
tuna | 15121 | cup=1 cup, solid; can=0.8; pack=1 can
oyster | 15167 | each=14; cup=1 cup
onion/yellow onion/white onion/red onion/sweet onion | 11282 | cup=1 cup, chopped; each=1 medium; lg=1 large; sm=70; slice=1 slice, medium
green onion/scallion/spring onion | 11291 | each=1 medium; bunch=100
shallot | 11677 | each=30
leek | 11246 | each=1 leek
garlic/garlic clove | 11215 | each=1 clove; slice=1 clove
celery/celery stalk/celery rib | 11143 | each=1 stalk, medium; bunch=400
carrot | 11124 | each=1 medium; lg=1 large; sm=1 small
bell pepper/green pepper/red pepper/green bell pepper/red bell pepper/sweet pepper | 11333 | cup=1 cup, chopped; each=1 medium; lg=1 large
jalapeno | 11979 | each=1 pepper
green chile/green chili/hatch chile | 11980 | each=45
mushroom | 11260 | each=1 medium; lg=1 large
tomato | 11529 | cup=1 cup, chopped; each=1 medium; lg=1 large; slice=1 slice, medium; pack=411 | crushed=>11693; ${LOW}=>11885; \\bcans?\\b|canned|diced tomatoes with=>11531
cherry tomato/grape tomato | 11529 | cup=1 cup cherry; each=1 cherry
tomato sauce | 11549 | | ${LOW}=>43217
tomato puree | 11547
tomato paste | 11546 | cup=1 cup
potato/russet potato/red potato/yukon gold potato | 11352 | cup=150; each=1 Potato medium; lg=1 Potato large; sm=1 Potato small
sweet potato | 11507 | each=1 sweetpotato
lettuce/iceberg lettuce/iceberg/butter lettuce/bibb lettuce | 11252 | cup=1 cup shredded; each=1 head, medium; slice=1 leaf, medium; leaf=1 leaf, medium
romaine/romaine lettuce | 11251 | each=1 head; leaf=1 leaf inner
watercress | 11591
spinach | 11457 | cup=1 cup; bunch=1 bunch; leaf=1 leaf
cabbage/green cabbage | 11109 | each=1 head, medium; leaf=1 leaf, medium
corn/corn kernel/cream style corn/creamed corn/sweet corn | 11167 | each=1 ear, medium | frozen=>11178; cream.style|creamed=>11174
pea/green pea | 11304 | | frozen=>11312
green bean | 11052
broccoli | 11090 | cup=1 cup chopped; each=1 bunch
cauliflower | 11135 | each=1 head medium
zucchini | 11477 | each=1 medium
eggplant | 11209 | each=458
cucumber | 11205 | cup=104; each=1 cucumber
okra | 11278
kale | 11233
collard green/collard | 11161
turnip | 11564 | each=1 medium
beet | 11080 | each=1 beet
pumpkin/pumpkin puree/canned pumpkin | 11424
pickle/dill pickle | 11937 | cup=1 cup, chopped; slice=1 slice; each=65
relish/pickle relish/sweet pickle relish | 11945 | cup=1 cup
olive/black olive | 9193 | each=1 large
caper | 2054
parsley | 11297 | each=1; bunch=40
cilantro | 11165 | bunch=40
chive | 11156
basil | 2044 | each=0.5; leaf=0.5; bunch=40 | dried=>2003
dill | 2045
ginger/fresh ginger/ginger root | 11216 | cup=96
ground ginger | 2021
lemon | 9150 | each=1 fruit (2-1/8; slice=1 wedge
lemon juice | 9152 | each=1 lemon
lemon zest/lemon peel/lemon rind | 9156 | each=6
lime juice | 9160 | each=1 lime
orange | 9200 | each=1 fruit
orange juice | 9206
apple | 9003 | cup=1 cup, quart; each=1 medium; lg=1 large; sm=1 small
banana | 9040 | cup=1 cup, mashed; each=1 medium
strawberry | 9316 | cup=1 cup, sliced; each=1 medium
blueberry | 9050
raspberry | 9302
cherry | 9063 | each=8
peach | 9236 | each=1 medium
pineapple | 9266
cranberry | 9078 | cup=1 cup, whole
raisin | 9298 | cup=1 cup (not
avocado | 9037 | cup=1 cup, cubes; each=1 avocado
almond | 12061 | cup=1 cup, sliced
pecan | 12142
walnut | 12155 | cup=1 cup, chopped
peanut | 16087
peanut butter | 16098 | cup=1 cup
coconut/shredded coconut | 12179 | cup=93
sesame seed | 12023
black bean | 16015 | can=0.58; pack=254 | dried|\\bdry\\b=>16014; \\bcans?\\b|canned=>16345
navy bean/white bean/cannellini bean/great northern bean | 16038 | can=0.58; pack=254 | dried|\\bdry\\b=>16037; ${LOW}=>16038; \\bcans?\\b|canned=>16345
pinto bean | 16043 | can=0.58; pack=254 | dried|\\bdry\\b=>16042; ${LOW}=>16043; \\bcans?\\b|canned=>16345
kidney bean/red bean | 16033 | can=0.58; pack=254 | dried|\\bdry\\b=>16032; ${LOW}=>16033; \\bcans?\\b|canned=>16335
chickpea/garbanzo bean | 16057 | can=0.58; pack=254 | dried|\\bdry\\b=>16056; ${LOW}=>16057; \\bcans?\\b|canned=>16359
lentil | 16069
beef broth/beef stock/beef bouillon | 6008 | | ${LOW}=>6188
chicken broth/chicken stock/broth/stock | 6194 | | ${LOW}=>6183
vegetable broth/vegetable stock | 6615
cream of mushroom soup | 6043 | cup=252; pack=305
cream of chicken soup | 6016 | cup=252; pack=305
ketchup/catsup | 11935 | cup=1 cup
mustard/yellow mustard/dijon mustard/dijon | 2046 | cup=1 cup
dry mustard/mustard powder/ground mustard | 2024
worcestershire/worcestershire sauce | 6971 | cup=1 cup
soy sauce | 16123 | | ${LOW}=>16424
hot sauce/hot pepper sauce/tabasco | 6168
barbecue sauce/bbq sauce | 6150 | cup=1 cup
salsa | 6164 | cup=1 cup
horseradish | 2055
vinegar/cider vinegar/apple cider vinegar/white vinegar/rice vinegar/malt vinegar | 2048
red wine vinegar/wine vinegar/white wine vinegar | 2068
salt/kosher salt/sea salt/table salt | 2047 | cup=1 cup
pepper/black pepper/white pepper/ground pepper | 2030
paprika | 2028
cayenne/cayenne pepper/red pepper flake | 2031
chili powder | 2009
cumin | 2014
garlic powder | 2020
onion powder | 2026
oregano | 2027 | cup=48
thyme | 2042 | cup=48 | fresh=>2049
rosemary | 2036 | cup=53
sage | 2038 | cup=34
bay leaf/bay | 2004 | each=0.2; slice=0.2
cinnamon | 2010
nutmeg | 2025
clove/ground clove | 2011 | each=0.1
allspice | 2001
celery seed | 2007
cream of tartar | 18373
white wine/wine | 14106 | cup=235
red wine | 14096 | cup=235
beer | 14003 | cup=237; each=1 can; pack=1 can
coffee | 14209 | cup=1 cup | instant|espresso powder=>14214
water/ice/ice water | 14555 | cup=1 cup
`;

const dir = process.argv[2];
const rows = (f) => readFileSync(join(dir, f), 'latin1').split(/\r?\n/).filter(Boolean).map((l) => l.split('^').map((c) => c.replace(/~/g, '')));
const desc = new Map(rows('FOOD_DES.txt').map((r) => [r[0], r[2]]));
const nut = new Map(), weights = new Map();
for (const [id, n, v] of rows('NUT_DATA.txt')) if (['208', '204', '307', '203'].includes(n)) nut.set(`${id}/${n}`, +v);
for (const [id, , amt, m, g] of rows('WEIGHT.txt')) weights.set(id, [...(weights.get(id) || []), { t: `${amt} ${m}`, amt: +amt, g: +g }]);

const pad = (n) => String(n).trim().padStart(5, '0');
const per100 = (id) => {
  if (!desc.has(id)) throw new Error('No USDA food ' + id);
  return ['208', '204', '307', '203'].map((n) => { const v = nut.get(`${id}/${n}`); if (v === undefined) throw new Error(`${desc.get(id)} has no nutrient ${n}`); return v; });
};
function grams(id, want) {
  if (/^[\d.]+$/.test(want)) return +want;
  const w = (weights.get(id) || []).find((x) => x.t.startsWith(want));
  if (!w) throw new Error(`${desc.get(id)} has no measure "${want}"`);
  return +(w.g / w.amt).toFixed(2);
}
function cup(id) {
  for (const [re, k] of [[/^1 cup/, 1], [/^[\d.]+ cup/, 1], [/^[\d.]+ (tbsp|tablespoon)/, 16], [/^[\d.]+ (tsp|teaspoon)/, 48]]) {
    const w = (weights.get(id) || []).find((x) => re.test(x.t));
    if (w) return +(w.g / w.amt * k).toFixed(1);
  }
}
const out = [];
const seen = new Set();
for (const line of SPEC.trim().split('\n')) {
  // Split on " | " only, because variants use "|" inside their patterns.
  const [names, num, measures = '', ...v] = line.split(/\s\|(?=\s|$)/).map((s) => s.trim());
  const id = pad(num), f = { n: names.split('/'), usda: desc.get(id), p: per100(id) };
  for (const n of f.n) { if (seen.has(n)) throw new Error('Listed twice: ' + n); seen.add(n); }
  f.cup = cup(id);
  for (const m of measures.split(';').filter((x) => x.trim())) { const [k, ...x] = m.trim().split('='); if (x.join('=')) f[k] = grams(id, x.join('=')); }
  if (v.length) f.v = v.join(' | ').split(';').map((x) => { const i = x.lastIndexOf('=>'), vid = pad(x.slice(i + 2)); return [x.slice(0, i).trim(), per100(vid), desc.get(vid)]; });
  out.push(f);
}
writeFileSync(new URL('../lib/foods.js', import.meta.url), `// Generated by scripts/build-foods.mjs from USDA SR28 (public domain). Don't edit by hand.
// n: names, usda: the USDA food used, p: [calories, fat g, sodium mg, protein g] per 100 g,
// cup/each/lg/sm/slice/leaf/bunch/pack: grams, can: share of a can's labeled weight left after draining, v: [pattern, p, usda] variants.
export const FOODS = [
${out.map((f) => '  ' + JSON.stringify(f)).join(',\n')},
];
`);
console.log(`${out.length} foods`);
