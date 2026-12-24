/*
Lesson 08 - Parse arrays in a JSON response

1. A simple array inside an object:
   { "names": ["Americana", "Bolognese", ...] }

2. An array of objects that hold another array (nested):
   { "pizza": { "name": "...", "ingredients": [ { "name": "Basil", ... } ] } }

Why this changed (2026): the two mocky.io mocks (with made-up people and
emails) are gone. QuickPizza returns real nested JSON: /api/names, and the
pizza recommendation (POST /api/pizza) with its ingredients array.
The recommendation needs a token; we use QuickPizza's public demo token.
*/

import http from "k6/http";
import { check } from "k6";
import { DEMO_TOKEN, url } from "../env.js";

export default function () {
  // 1 - simple array
  const namesResponse = http.get(url("/api/names"));
  namesResponse.json("names").forEach((name) => console.log(`name is ${name}`));

  // 2 - nested arrays
  const pizzaResponse = http.post(
    url("/api/pizza"),
    JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false, minNumberOfToppings: 2, maxNumberOfToppings: 5 }),
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `token ${DEMO_TOKEN}`,
      },
    }
  );
  check(pizzaResponse, { "pizza status is 200": (r) => r.status === 200 });

  const pizza = pizzaResponse.json("pizza");
  console.log(`pizza is ${pizza.name}`);
  pizza.ingredients.forEach((ingredient) => {
    console.log(`ingredient ${ingredient.name} (${ingredient.caloriesPerSlice} kcal, vegetarian=${ingredient.vegetarian})`);
  });
}
