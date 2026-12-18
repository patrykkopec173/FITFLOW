/** Starter recipes for UI review. All ingredient figures are illustrative averages, not verified branded-food labels. */
export type MealType = 'Breakfast' | 'Lunch' | 'Dinner';
export type DietPreference = 'All diets' | 'Vegetarian' | 'No dairy ingredients' | 'No gluten ingredients';
export type RecipeIngredient = {
  name: string;
  grams: number;
  per100: { kcal: number; protein: number; carbs: number; fat: number };
};
export type Recipe = {
  id: string;
  title: string;
  description: string;
  meal: MealType;
  minutes: number;
  tags: DietPreference[];
  ingredients: RecipeIngredient[];
  steps: string[];
};

const ingredient = (name: string, grams: number, kcal: number, protein: number, carbs: number, fat: number): RecipeIngredient => ({
  name, grams, per100: { kcal, protein, carbs, fat },
});

export const recipes: Recipe[] = [
  {
    id: 'chicken-rice', title: 'Smoky chicken rice bowl', description: 'Warm rice, seasoned chicken, peppers and a cool yoghurt finish.', meal: 'Lunch', minutes: 25,
    tags: ['No gluten ingredients'],
    ingredients: [ingredient('Cooked chicken breast', 160, 165, 31, 0, 3.6), ingredient('Cooked rice', 160, 130, 2.7, 28.2, 0.3), ingredient('Red pepper', 100, 31, 1, 6, 0.3), ingredient('0% Greek yoghurt', 80, 59, 10, 3.6, 0.4), ingredient('Olive oil', 8, 884, 0, 0, 100)],
    steps: ['Warm the cooked rice and chicken; add smoked paprika and chilli to taste.', 'Soften sliced peppers in olive oil.', 'Combine everything and finish with the yoghurt.'],
  },
  {
    id: 'turkey-potato', title: 'Turkey chilli jacket potato', description: 'Lean turkey, kidney beans and tomatoes over a baked potato.', meal: 'Dinner', minutes: 35,
    tags: ['No dairy ingredients', 'No gluten ingredients'],
    ingredients: [ingredient('Cooked lean turkey mince', 150, 170, 27, 0, 7), ingredient('Kidney beans, drained', 100, 110, 7, 20, 0.5), ingredient('Baked potato', 240, 93, 2.5, 21, 0.1), ingredient('Tinned tomato', 140, 18, 1, 3.5, 0.2), ingredient('Olive oil', 5, 884, 0, 0, 100)],
    steps: ['Bake the potato until the centre is tender.', 'Brown the turkey in olive oil, then simmer with tomato, beans and chilli.', 'Split the potato and spoon the chilli over it.'],
  },
  {
    id: 'eggs-wrap', title: 'Chilli egg breakfast wrap', description: 'Eggs, extra whites, spinach and salsa in a warm tortilla.', meal: 'Breakfast', minutes: 12,
    tags: ['Vegetarian'],
    ingredients: [ingredient('Whole egg', 100, 143, 13, 1, 10), ingredient('Egg whites', 120, 52, 11, 1, 0.2), ingredient('Wheat tortilla', 60, 312, 8, 52, 8), ingredient('Spinach', 40, 23, 2.9, 3.6, 0.4), ingredient('Tomato salsa', 60, 32, 1, 6, 0.2)],
    steps: ['Softly scramble the egg and whites with spinach.', 'Warm the tortilla and add the eggs.', 'Spoon in salsa, fold and serve.'],
  },
  {
    id: 'tofu-rice', title: 'Sesame tofu rice bowl', description: 'Golden tofu, broccoli and brown rice with a savoury finish.', meal: 'Dinner', minutes: 22,
    tags: ['Vegetarian', 'No dairy ingredients'],
    ingredients: [ingredient('Firm tofu', 200, 130, 14, 2, 8), ingredient('Cooked brown rice', 150, 111, 2.6, 23, 0.9), ingredient('Broccoli', 140, 34, 2.8, 7, 0.4), ingredient('Soy sauce', 15, 53, 8, 4.9, 0.6), ingredient('Sesame oil', 8, 884, 0, 0, 100)],
    steps: ['Pat the tofu dry, cube and brown it in the sesame oil.', 'Steam the broccoli until tender.', 'Serve over rice and finish with soy sauce.'],
  },
  {
    id: 'cottage-fruit', title: 'Cottage cheese & berry bowl', description: 'Cold cottage cheese, berries, banana and crunchy almonds.', meal: 'Breakfast', minutes: 5,
    tags: ['Vegetarian', 'No gluten ingredients'],
    ingredients: [ingredient('Low-fat cottage cheese', 250, 82, 11, 3.4, 1.5), ingredient('Mixed berries', 120, 50, 0.8, 11, 0.3), ingredient('Banana', 100, 89, 1.1, 23, 0.3), ingredient('Almonds', 25, 579, 21, 22, 50)],
    steps: ['Spoon the cottage cheese into a bowl.', 'Add berries and sliced banana.', 'Scatter the almonds over the top.'],
  },
  {
    id: 'salmon-tray', title: 'Salmon & potato tray', description: 'Oven-roasted salmon, potatoes and crisp green beans.', meal: 'Dinner', minutes: 30,
    tags: ['No dairy ingredients', 'No gluten ingredients'],
    ingredients: [ingredient('Salmon fillet', 150, 208, 20, 0, 13), ingredient('Potato', 230, 93, 2.5, 21, 0.1), ingredient('Green beans', 150, 31, 1.8, 7, 0.1), ingredient('Olive oil', 6, 884, 0, 0, 100)],
    steps: ['Cut potatoes into small chunks, coat with oil and roast until nearly tender.', 'Add the salmon and green beans to the tray.', 'Roast until the fish is cooked through.'],
  },
  {
    id: 'beef-noodles', title: 'Ginger beef noodles', description: 'Lean beef, broccoli and soft noodles with a soy-ginger finish.', meal: 'Lunch', minutes: 20,
    tags: ['No dairy ingredients'],
    ingredients: [ingredient('Cooked lean beef', 150, 217, 28, 0, 11), ingredient('Cooked wheat noodles', 160, 138, 4.5, 25, 2.1), ingredient('Broccoli', 120, 34, 2.8, 7, 0.4), ingredient('Soy sauce', 15, 53, 8, 4.9, 0.6)],
    steps: ['Cook the noodles according to the packet.', 'Stir-fry sliced beef and broccoli, adding grated ginger.', 'Toss with cooked noodles and soy sauce.'],
  },
  {
    id: 'yoghurt-oats', title: 'Greek yoghurt oat jar', description: 'Overnight oats with thick yoghurt and raspberries.', meal: 'Breakfast', minutes: 5,
    tags: ['Vegetarian'],
    ingredients: [ingredient('0% Greek yoghurt', 300, 59, 10, 3.6, 0.4), ingredient('Rolled oats', 60, 389, 16.9, 66, 6.9), ingredient('Raspberries', 100, 52, 1.2, 12, 0.7)],
    steps: ['Mix the yoghurt and oats in a lidded container.', 'Refrigerate overnight.', 'Top with raspberries when ready to eat.'],
  },
];
