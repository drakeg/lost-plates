// Starter dishes from well-documented closed restaurants. Each key is inserted once, ever:
// if an admin deletes a seeded dish it stays deleted. Add new entries with new keys.
// `about` is a factual note, never a made-up personal memory. Original recipes are left
// empty on purpose, so nobody mistakes our version for the restaurant's.
const starter = (s) => `Lost Plates starter idea. This is our own lighter take, not the restaurant's recipe, and it hasn't been kitchen-tested yet.\n\n${s}`;

export const SEEDS = [
  { key: 'hojo-clam-strips', name: 'Fried clam strips', restaurant: "Howard Johnson's", town: 'Quincy', state: 'Massachusetts', years: '1925–2022',
    about: 'The orange-roofed roadside chain made fried clam strips famous far from the coast. It once had around 1,000 restaurants. The last one, in Lake George, New York, closed in 2022.',
    lighter: starter(`Serves 4

1 lb clam strips, drained and patted dry
1/2 cup buttermilk
1 cup panko
1/2 cup fine cornmeal
1/2 tsp paprika, 1/4 tsp black pepper
Cooking spray, lemon wedges

1. Heat the oven to 450°F with a rack set over a sheet pan inside.
2. Soak the clams in the buttermilk for 10 minutes.
3. Mix the panko, cornmeal, paprika and pepper. Drain the clams and toss in the crumbs.
4. Spread on the hot rack in one layer and coat with cooking spray.
5. Bake 8 to 10 minutes, until crisp and cooked through. Serve with lemon.`) },
  { key: 'automat-baked-beans', name: 'Baked beans', restaurant: 'Horn & Hardart Automat', town: 'New York', state: 'New York', years: '1902–1991',
    about: 'Diners put coins in a slot and opened a little glass door to collect their food. The first Automat opened in Philadelphia in 1902 and the last one, in New York, closed in April 1991. The baked beans were a regular favorite.',
    lighter: starter(`Serves 6

2 cans (15 oz each) no-salt-added navy beans, rinsed
1 small onion, finely chopped
2 slices turkey bacon, chopped
1/2 cup no-salt-added tomato sauce
1 1/2 tbsp molasses
2 tsp dry mustard
1 tbsp cider vinegar
3/4 cup water, 1/4 tsp salt

1. Heat the oven to 325°F.
2. Cook the onion and turkey bacon in an ovenproof pot over medium heat for 6 minutes.
3. Stir in everything else.
4. Cover and bake 1 hour. Uncover and bake 20 to 30 minutes more, until thick.`) },
  { key: 'haussners-strawberry-pie', name: 'Strawberry pie', restaurant: "Haussner's", town: 'Baltimore', state: 'Maryland', years: '1926–1999',
    about: "A Highlandtown landmark known for walls covered in oil paintings, a giant ball of string and this pie: glazed strawberries piled high and finished with whipped cream. It served its last meal in October 1999." },
  { key: 'blums-coffee-crunch-cake', name: 'Coffee crunch cake', restaurant: "Blum's", town: 'San Francisco', state: 'California', years: '1890s–1970s',
    about: 'Light sponge cake, coffee whipped cream and a craggy coating of crushed coffee candy. The bakery and soda fountain chain closed in the 1970s, and San Francisco bakers have been making their own versions ever since.' },
  { key: 'hot-shoppes-mighty-mo', name: 'Mighty Mo burger', restaurant: 'Hot Shoppes', town: 'Washington', state: 'DC', years: '1927–1999',
    about: "A stacked drive-in burger named after the battleship USS Missouri. Hot Shoppes started with J. Willard and Alice Marriott in 1927, before the hotels. The last one closed in December 1999.",
    lighter: starter(`Serves 4

1 lb 93% lean ground beef or turkey, shaped into 8 thin patties
4 whole wheat sesame buns
4 thin slices sharp cheddar
Shredded lettuce, sliced pickles
Sauce: 1/3 cup plain Greek yogurt, 1 tbsp ketchup, 1 tbsp chopped pickle, 1 tsp mustard

1. Stir the sauce together.
2. Cook the patties in a hot nonstick pan, 2 to 3 minutes a side, to 160°F inside for beef or 165°F for turkey.
3. Put the cheese on half the patties and stack the rest on top.
4. Build with sauce, lettuce and pickles.`) },
  { key: 'hutzlers-lady-baltimore', name: 'Lady Baltimore cake', restaurant: "Hutzler's Colonial Tea Room", town: 'Baltimore', state: 'Maryland', years: 'Opened 1917',
    about: "The tea room opened in 1917 in Hutzler's downtown department store and drew more than a thousand diners when it did. The store's own bakery turned out Lady Baltimore cake. The last Hutzler's store closed in 1990." },
  { key: 'magnolia-room-chicken-salad', name: 'Chicken salad amandine with frozen fruit salad', restaurant: "The Magnolia Room at Rich's", town: 'Atlanta', state: 'Georgia', years: 'Closed 1991',
    about: "The signature plate at the tea room in Rich's downtown department store. The Magnolia Room was segregated, and in October 1960 students and Martin Luther King Jr. were arrested at a sit-in there. The downtown store closed in 1991.",
    lighter: starter(`Serves 4

3 cups cooked chicken breast, diced
1 cup celery, finely chopped
1/2 cup plain Greek yogurt
2 tbsp light mayonnaise
1 tbsp lemon juice
1/4 cup sliced almonds, toasted
Salt and white pepper to taste
Lettuce leaves, fresh berries and orange segments

1. Mix the yogurt, mayonnaise and lemon juice.
2. Fold in the chicken and celery, then season.
3. Chill at least 1 hour.
4. Top with almonds and serve on lettuce with the fresh fruit in place of the frozen fruit salad.`) },
  { key: 'durgin-park-indian-pudding', name: 'Indian pudding', restaurant: 'Durgin-Park', town: 'Boston', state: 'Massachusetts', years: '1874–2019',
    about: 'Cornmeal and molasses, baked low and slow and served warm. Durgin-Park fed Faneuil Hall market workers and tourists for about 145 years before closing in January 2019.',
    lighter: starter(`Serves 6

4 cups 1% milk
1/3 cup yellow cornmeal
1/4 cup molasses
1 egg
1 tbsp butter
1/2 tsp cinnamon, 1/2 tsp ground ginger, 1/4 tsp salt

1. Heat the oven to 300°F. Grease a 1 1/2-quart baking dish.
2. Heat 3 cups of the milk until steaming. Whisk in the cornmeal and stir over low heat for 10 minutes, until thick.
3. Off the heat, stir in the molasses, butter, spices and salt.
4. Beat the egg with the last cup of milk, then whisk it in slowly.
5. Bake about 2 hours, until set at the edges and soft in the middle. Rest 20 minutes before serving.`) },
  { key: 'pier-4-popovers', name: 'Popovers', restaurant: "Anthony's Pier 4", town: 'Boston', state: 'Massachusetts', years: '1963–2013',
    about: "Hot popovers came to the table at Anthony Athanas's waterfront seafood restaurant, which in the 1980s was one of the highest-grossing restaurants in the country. It closed in 2013." },
  { key: 'locke-ober-lobster-savannah', name: 'Lobster Savannah', restaurant: 'Locke-Ober', town: 'Boston', state: 'Massachusetts', years: 'c. 1875–2012',
    about: 'Lobster in a rich sauce, baked and served in its shell, in one of the oldest dining rooms in Boston. For decades it was open to men only. The restaurant closed in 2012.' },
  { key: 'brown-derby-cobb-salad', name: 'Cobb salad', restaurant: 'The Brown Derby', town: 'Los Angeles', state: 'California', years: '1926–1980s',
    about: 'The best-known story says owner Bob Cobb threw it together from leftovers at the Hollywood Brown Derby around 1937. The salad went everywhere. The original restaurants were gone by the end of the 1980s.',
    lighter: starter(`Serves 4

8 cups chopped romaine and watercress
2 cups cooked chicken breast, diced
2 hard-boiled eggs, chopped
2 slices turkey bacon, cooked crisp and crumbled
2 tomatoes, diced
1/2 avocado, diced
1 oz blue cheese, crumbled
Chives
Dressing: 2 tbsp red wine vinegar, 1 1/2 tbsp olive oil, 1 tbsp water, 1 tsp Dijon, black pepper

1. Shake the dressing in a jar.
2. Toss the greens with half of it and spread on a platter.
3. Lay the toppings over the greens in rows.
4. Drizzle with the rest of the dressing and scatter with chives.`) },
  { key: 'famous-barr-onion-soup', name: 'French onion soup', restaurant: 'Famous-Barr', town: 'St. Louis', state: 'Missouri', years: 'Until 2006',
    about: 'The onion soup at the store restaurant is still talked about in St. Louis. The Famous-Barr name was retired in 2006, when the stores became Macy\'s.',
    lighter: starter(`Serves 4

2 lb yellow onions, thinly sliced
1 tbsp olive oil
1 tbsp flour
1/2 cup dry white wine
5 cups low-sodium beef broth
1 bay leaf, 1/2 tsp dried thyme
4 slices whole grain baguette, toasted
2 oz Gruyère, grated

1. Cook the onions in the oil over medium-low heat for 45 minutes, stirring often, until deep brown. Add a splash of water if they stick.
2. Stir in the flour for 1 minute, then the wine.
3. Add the broth, bay and thyme. Simmer 30 minutes, then remove the bay leaf.
4. Ladle into broiler-safe bowls, top with toast and cheese, and broil 1 to 2 minutes.`) },
  { key: 'miss-hullings-lemon-cake', name: 'Split-layer lemon cake', restaurant: "Miss Hulling's Cafeteria", town: 'St. Louis', state: 'Missouri', years: '1930s–1993',
    about: "Thin layers of yellow cake with tart lemon filling between them, from the downtown cafeteria Florence Hulling built. The cafeteria closed in 1993. Straub's, a St. Louis grocer, still bakes cakes under the Miss Hulling's name." },
  { key: 'marconis-chocolate-sundae', name: 'Chocolate sundae', restaurant: "Marconi's", town: 'Baltimore', state: 'Maryland', years: 'Closed 2005',
    about: 'The dessert people remember from this dining room on Saratoga Street, which closed in 2005. Know how they made the chocolate sauce? Add it here.' },
];
