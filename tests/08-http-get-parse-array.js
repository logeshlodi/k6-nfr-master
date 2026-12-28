/*
Lesson 08 - Parse arrays in a JSON response

1. A simple array inside an object:
   { "names": ["Americana", "Bolognese", ...] }

2. An array of objects that hold another array (nested):
   { "pizza": { "name": "...", "ingredients": [ { "name": "Basil", ... } ] } }

3. Restored from the old version: a response that IS an array (the JSON
   starts with "[") and a "data" array whose objects hold a number array,
   read the classic way with JSON.parse(response.body):
   [ { "name": "...", "job": "...", "location": "..." }, ... ]
   { "data": [ { "name": "...", "array": [1, 2, 3] }, ... ] }

Why this changed (2026): the two mocky.io mocks (with made-up people and
emails) are gone. QuickPizza returns real nested JSON: /api/names, and the
pizza recommendation (POST /api/pizza) with its ingredients array.
The recommendation needs a token; we use QuickPizza's public demo token.
Part 3 keeps the two shapes of the old mocks: QuickPizza's /api/post sends
back exactly the body it receives, so we POST the JSON and parse the echo
(made-up names, no e-mail addresses).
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

  // 3a - the whole response is an array: JSON.parse gives an array, loop over it
  const people = [
    { name: "asha", job: "web developer", location: "london" },
    { name: "ravi", job: "tech lead", location: "london" },
    { name: "meera", job: "pen tester", location: "manchester" },
  ];
  const arrayResponse = http.post(url("/api/post"), JSON.stringify(people), {
    headers: { "Content-Type": "application/json" },
  });
  const body = JSON.parse(arrayResponse.body); // same as arrayResponse.json()
  body.forEach((element) => {
    console.log(`name is ${element.name}`);
  });

  // 3b - an object with a "data" array; every element holds another array
  const nested = {
    data: [
      { name: "asha", array: [1, 2, 3] },
      { name: "ravi", array: [4, 5, 6] },
    ],
  };
  const nestedResponse = http.post(url("/api/post"), JSON.stringify(nested), {
    headers: { "Content-Type": "application/json" },
  });
  const body1 = JSON.parse(nestedResponse.body);
  body1.data.forEach((element) => {
    console.log(`name from data is ${element.name}`);
    element.array.forEach((number) => {
      console.log(`number from ${element.name}'s array is ${number}`);
    });
  });

  check(arrayResponse, {
    "root array has 3 people": () => Array.isArray(body) && body.length === 3,
    "first person is asha": () => body[0].name === "asha",
  });
  check(nestedResponse, {
    "data array has 2 elements": () => body1.data.length === 2,
    "second inner array sums to 15": () => body1.data[1].array.reduce((sum, n) => sum + n, 0) === 15,
  });
}
